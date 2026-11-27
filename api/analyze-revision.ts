import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_BODY_BYTES = 1024 * 1024;

interface ApiRequest {
  method?: string;
  body?: unknown;
  on?: (event: string, cb: (arg?: unknown) => void) => void;
}

interface ApiResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

const NON_SCHOOL_PREFIXES = new Set([
  'my', 'our', 'your', 'their', 'his', 'her', 'the', 'a', 'an', 'this', 'that',
  'in', 'at', 'on', 'to', 'from', 'for', 'of', 'by', 'with', 'during', 'after',
  'before', 'since', 'into', 'about', 'korean', 'american', 'local', 'modern',
  'public', 'private', 'online', 'graduate', 'undergraduate', 'medical', 'law',
  'art', 'business', 'engineering',
]);

function serverPrivacyCheck(text: string): boolean {
  const phoneRegex =
    /(?:\+?82[-\s.]?)?01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}|\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b/;
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
  const addressRegex =
    /\b\d{1,5}\s+[A-Z][a-zA-Z0-9\s]{1,30}\s+(?:Street|St|Road|Rd|Avenue|Ave|Boulevard|Blvd)\b/;
  const nameIntroRegex = /\b(?:my name is|i am called|call me)\s+[A-Z][a-z]+/i;

  const schoolEnRegex =
    /\b(?:[A-Z][a-zA-Z'&-]+\s+){1,3}(?:University|College|High School|Middle School|Elementary School)\b/g;
  const schoolKoRegex = /[가-힣]{2,12}(?:대학교|고등학교|중학교|초등학교)/g;

  let hasSchool = false;
  let m: RegExpExecArray | null;
  while ((m = schoolEnRegex.exec(text)) !== null) {
    const firstWord = m[0].trim().split(/\s+/)[0].toLowerCase();
    if (!NON_SCHOOL_PREFIXES.has(firstWord)) {
      hasSchool = true;
      break;
    }
  }
  while (!hasSchool && (m = schoolKoRegex.exec(text)) !== null) {
    if (!/^(?:우리|내|이|그|저)(?:대학교|고등학교|중학교|초등학교)$/.test(m[0])) {
      hasSchool = true;
      break;
    }
  }

  return (
    phoneRegex.test(text) ||
    emailRegex.test(text) ||
    hasSchool ||
    addressRegex.test(text) ||
    nameIntroRegex.test(text)
  );
}

function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? (JSON.parse(req.body) as Record<string, unknown>) : {};
    }
    if (req.body instanceof Uint8Array) {
      const text = new TextDecoder().decode(req.body).trim();
      return text ? (JSON.parse(text) as Record<string, unknown>) : {};
    }
    if (typeof req.body === 'object') {
      return req.body as Record<string, unknown>;
    }
  }

  return new Promise((resolve, reject) => {
    if (typeof req.on !== 'function') {
      resolve({});
      return;
    }
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: unknown) => {
      const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(0);
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      chunks.push(bytes);
    });

    req.on('end', () => {
      try {
        const merged = new Uint8Array(totalBytes);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.byteLength;
        }
        const raw = new TextDecoder().decode(merged).trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', (err: unknown) => reject(err));
  });
}

function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as T;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return {
      status: 401,
      message:
        'Gemini API key is invalid or unauthorized. Please check GEMINI_API_KEY in Vercel Environment Variables.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'Gemini API access was denied for this key. Please verify GEMINI_API_KEY permissions in Google AI Studio.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'AI coaching rate limit reached. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Configured Gemini model was unavailable. Please try again in a moment.',
    };
  }
  return {
    status: 502,
    message: 'Coach Flow could not complete the AI request right now. Please try again.',
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
      return;
    }

    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      sendJson(res, code === 'PAYLOAD_TOO_LARGE' ? 413 : 400, {
        error: code === 'PAYLOAD_TOO_LARGE' ? 'Request payload is too large.' : 'Invalid JSON request body.',
      });
      return;
    }

    const firstDraft = typeof body.firstDraft === 'string' ? body.firstDraft.slice(0, 6000) : '';
    const finalText = typeof body.finalText === 'string' ? body.finalText.slice(0, 6000) : '';
    const format =
      body.format === 'opinion' || body.format === 'experience' ? body.format : 'free';
    const topic = typeof body.topic === 'string' ? body.topic.slice(0, 400) : '';
    const levelNum = Number(body.currentLevel);
    const currentLevel = levelNum === 1 || levelNum === 3 ? levelNum : 2;
    const hintsUsedCount = Math.min(3, Math.max(0, Number(body.hintsUsedCount) || 0));

    if (!firstDraft.trim() || !finalText.trim()) {
      sendJson(res, 400, { error: 'Both original and revised texts are required.' });
      return;
    }

    if (serverPrivacyCheck(finalText)) {
      sendJson(res, 400, {
        error:
          'Potential personal information detected in your revised diary. Please remove it first.',
      });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      sendJson(res, 503, {
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Vercel Environment Variables and redeploy.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const parsed = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Analyze a Korean university student's (CEFR B2) revision of their five-sentence English diary.

Format: ${format}
Topic: ${topic || 'Daily Diary'}
Current Level: Level ${currentLevel} (1 = detailed support, 2 = balanced scaffolding, 3 = minimal advanced polish)
Hints Used: ${hintsUsedCount} out of 3

Original First Draft:
"""
${firstDraft.trim()}
"""

Student's Revised Final Text:
"""
${finalText.trim()}
"""

Tasks:
1. Provide a sentence-by-sentence Before/After comparison ("sentenceComparisons") pairing each original sentence with its corresponding revised sentence and a concise, specific note on what improved (grammar, collocation, vocabulary, or flow).
2. Evaluate improvements across grammar, vocabulary, naturalExpressions, sentenceStructure, and overallQuality, plus strengths and areasForImprovement.
3. Decide "nextLevel" (integer 1, 2, or 3):
   - Level up (e.g., 1->2 or 2->3) if the student consistently uses natural expressions, appropriate vocabulary, and accurate varied structures.
   - Level down (e.g., 3->2 or 2->1) if the writing still contains major grammatical patterns or unnatural translations needing stronger scaffolding.
   - Otherwise keep the current level and explain clearly in "levelDecisionReason".
4. Write "modelSample": a natural, authentic CEFR B2 5-sentence model paragraph on the same topic and emotional intention (shown ONLY at Step 5).`,
        config: {
          systemInstruction:
            'You are Coach Flow evaluating a university student’s final revision at Step 5. Be encouraging, specific, authentic, and never dismissive of the student’s personal voice.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sentenceComparisons: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    revised: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['original', 'revised', 'note'],
                },
              },
              improvementAnalysis: {
                type: Type.OBJECT,
                properties: {
                  grammar: { type: Type.STRING },
                  vocabulary: { type: Type.STRING },
                  naturalExpressions: { type: Type.STRING },
                  sentenceStructure: { type: Type.STRING },
                  overallQuality: { type: Type.STRING },
                  strengths: { type: Type.STRING },
                  areasForImprovement: { type: Type.STRING },
                  levelDecisionReason: { type: Type.STRING },
                },
                required: [
                  'grammar',
                  'vocabulary',
                  'naturalExpressions',
                  'sentenceStructure',
                  'overallQuality',
                  'strengths',
                  'areasForImprovement',
                  'levelDecisionReason',
                ],
              },
              nextLevel: { type: Type.INTEGER },
              modelSample: { type: Type.STRING },
            },
            required: ['sentenceComparisons', 'improvementAnalysis', 'nextLevel', 'modelSample'],
          },
        },
      });
      return parseModelJson<{
        sentenceComparisons?: Array<{ original: string; revised: string; note: string }>;
        improvementAnalysis?: Record<string, string>;
        nextLevel?: number;
        modelSample?: string;
      }>(response.text);
    });

    if (!Array.isArray(parsed.sentenceComparisons) || !parsed.improvementAnalysis) {
      sendJson(res, 502, { error: 'Coach Flow returned an incomplete analysis. Please retry.' });
      return;
    }

    const boundedLevel = Math.min(
      3,
      Math.max(1, Number(parsed.nextLevel) || currentLevel || 2)
    ) as 1 | 2 | 3;

    sendJson(res, 200, {
      ...parsed,
      nextLevel: boundedLevel,
    });
  } catch (err) {
    console.error('Error in /api/analyze-revision:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}
