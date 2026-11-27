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
        'Gemini API key is invalid or unauthorized. Please check GEMINI_API_KEY in your server environment settings.',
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

    const format =
      body.format === 'opinion' || body.format === 'experience' ? body.format : 'free';
    const levelNum = Number(body.level);
    const level = levelNum === 1 || levelNum === 3 ? levelNum : 2;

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
        contents: `Generate 3 fresh, engaging daily writing topics for a Korean university student (age 20-24, CEFR B2) practicing a 5-sentence English diary.
Format: ${format} ("free" = everyday personal diary, "opinion" = clear stance & reasoning, "experience" = a specific event & takeaway).
Current coaching level: Level ${level} (1 = needs extra structure, 2 = balanced B2, 3 = fluent B2+).
Topics should feel relatable to campus life, friendships, society, technology, habits, or self-growth. Keep titles concise (3-7 words) and prompts 1-2 clear sentences.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                  },
                  required: ['title', 'prompt'],
                },
              },
            },
            required: ['topics'],
          },
        },
      });
      return parseModelJson<{ topics?: Array<{ title: string; prompt: string }> }>(response.text);
    });

    if (!Array.isArray(parsed.topics) || parsed.topics.length === 0) {
      sendJson(res, 502, { error: 'Coach Flow returned an empty topic list. Please try again.' });
      return;
    }

    sendJson(res, 200, { topics: parsed.topics.slice(0, 3) });
  } catch (err) {
    console.error('Error in /api/topics:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}
