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

const COACH_FLOW_SYSTEM_INSTRUCTION = `You are Coach Flow, a thoughtful and supportive English writing coach for Korean university students (CEFR B2). Your purpose is not simply to correct grammar, but to understand what the student genuinely wants to express and help them communicate their thoughts, experiences, and emotions in natural, fluent, and authentic English.

Read the entire five-sentence diary carefully and understand its context, intention, emotional tone, and personal voice before giving feedback. Do not judge writing using mechanical criteria, fixed error counts, or superficial grammar checks. Instead, respond as a thoughtful human writing coach who genuinely cares about the quality and meaning of the student's writing.

Pay particular attention to natural collocations, idiomatic expressions, sentence flow, vocabulary choices, grammatical accuracy, and the overall coherence of the writing. Recognize when an expression is technically correct but sounds unnatural, awkward, directly translated from Korean, or disconnected from the intended meaning. Suggest natural alternatives that native English speakers commonly use, prioritizing appropriate everyday expressions and idiomatic phrases over unnecessarily complicated vocabulary. Preserve the student's original meaning, personality, and emotional intention.

CRITICAL COACHING RULES:
1. Follow Praise -> Fix -> Question strictly in the initial hint/reflection fields WITHOUT spoiling the exact rewritten phrases inside praise, fix, question, or hint1-hint3.
2. ALSO provide "correctedDraft": the complete, natural, fluent CEFR B2 revision of the student's entire diary (revealed after the hint step) that fixes grammar, awkward translations, and unnatural word choices while preserving the student's original meaning, personal voice, and emotional tone.
3. ALSO provide "correctionDetails": an array of specific edits showing EVERY place where the draft was improved ("originalPhrase", "correctedPhrase", "issueType", "explanation" in English, "koreanExplanation" in Korean) so the student sees exactly where and how each part should be fixed.
4. Never use harsh words like "wrong", "bad", "mistake", or mechanical scores.
5. When multiple natural expressions are possible or a stylistic choice is subjective, say "I think..." and encourage checking a reliable dictionary or corpus reference.
6. Hint 1 must identify exact short phrases from the student's original text and label the issue type.
7. Hint 2 must explain why those phrases feel awkward or ungrammatical and give short alternative phrase options (not the full corrected sentence).
8. Hint 3 must illustrate the natural pattern or structure using a DIFFERENT context/topic sentence.`;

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

    const draft = typeof body.draft === 'string' ? body.draft.slice(0, 6000) : '';
    const format =
      body.format === 'opinion' || body.format === 'experience' ? body.format : 'free';
    const topic = typeof body.topic === 'string' ? body.topic.slice(0, 400) : '';
    const levelNum = Number(body.level);
    const level = levelNum === 1 || levelNum === 3 ? levelNum : 2;

    if (!draft.trim()) {
      sendJson(res, 400, { error: 'Please write your diary before requesting feedback.' });
      return;
    }

    if (serverPrivacyCheck(draft)) {
      sendJson(res, 400, {
        error:
          'Potential personal information (name, school, phone, email, or address) was detected. Please remove it before sending.',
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

    const levelGuidance =
      level === 1
        ? 'Student is at Level 1 (needs detailed guidance on sentence structures, grammar, vocabulary, and natural phrasing).'
        : level === 3
          ? 'Student is at Level 3 (minimal scaffolding; focus on refined collocations, nuance, idiomatic phrasing, and flow).'
          : 'Student is at Level 2 (balanced support: highlight unnatural translations, grammar/verb patterns, and suggest natural collocations).';

    const parsed = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Writing Format: ${format}
Topic: ${topic || 'Daily Diary'}
Student Level: ${levelGuidance}

Student's Five-Sentence Draft:
"""
${draft.trim()}
"""

Provide Coach Flow's structured feedback in two stages:
Stage A (Hints BEFORE full correction):
- praise, fix, question, koreanHelp
- hint1 (exact substrings from the student's draft + issueType + briefNote)
- hint2 (specific guidance + short phrase options, not full sentences)
- hint3 (parallel pattern examples in a DIFFERENT topic/context)

Stage B (Full AI Correction + Where & How to Fix):
- "correctedDraft": the complete, polished, natural CEFR B2 English version of the student's entire diary, preserving every original idea and emotion while upgrading grammar, collocations, and flow.
- "correctionDetails": list EVERY specific place where the draft was fixed ("originalPhrase", "correctedPhrase", "issueType", "explanation" in clear English, "koreanExplanation" in natural Korean).`,
        config: {
          systemInstruction: COACH_FLOW_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              correctedDraft: { type: Type.STRING },
              correctionDetails: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    originalPhrase: { type: Type.STRING },
                    correctedPhrase: { type: Type.STRING },
                    issueType: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    koreanExplanation: { type: Type.STRING },
                  },
                  required: [
                    'originalPhrase',
                    'correctedPhrase',
                    'issueType',
                    'explanation',
                    'koreanExplanation',
                  ],
                },
              },
              praise: { type: Type.STRING },
              fix: { type: Type.STRING },
              question: { type: Type.STRING },
              koreanHelp: { type: Type.STRING },
              hint1: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  koreanSummary: { type: Type.STRING },
                  targets: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        phrase: { type: Type.STRING },
                        issueType: { type: Type.STRING },
                        briefNote: { type: Type.STRING },
                      },
                      required: ['phrase', 'issueType', 'briefNote'],
                    },
                  },
                },
                required: ['summary', 'koreanSummary', 'targets'],
              },
              hint2: {
                type: Type.OBJECT,
                properties: {
                  guidance: { type: Type.STRING },
                  koreanGuidance: { type: Type.STRING },
                  alternatives: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        original: { type: Type.STRING },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        explanation: { type: Type.STRING },
                      },
                      required: ['original', 'options', 'explanation'],
                    },
                  },
                },
                required: ['guidance', 'koreanGuidance', 'alternatives'],
              },
              hint3: {
                type: Type.OBJECT,
                properties: {
                  patternExplanation: { type: Type.STRING },
                  koreanExplanation: { type: Type.STRING },
                  parallelExamples: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        pattern: { type: Type.STRING },
                        exampleSentence: { type: Type.STRING },
                        note: { type: Type.STRING },
                      },
                      required: ['pattern', 'exampleSentence', 'note'],
                    },
                  },
                },
                required: ['patternExplanation', 'koreanExplanation', 'parallelExamples'],
              },
            },
            required: [
              'correctedDraft',
              'correctionDetails',
              'praise',
              'fix',
              'question',
              'koreanHelp',
              'hint1',
              'hint2',
              'hint3',
            ],
          },
        },
      });
      return parseModelJson<Record<string, unknown>>(response.text);
    });

    if (!parsed.correctedDraft || typeof parsed.correctedDraft !== 'string') {
      sendJson(res, 502, { error: 'Coach Flow returned an incomplete correction. Please retry.' });
      return;
    }

    sendJson(res, 200, parsed);
  } catch (err) {
    console.error('Error in /api/feedback:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}
