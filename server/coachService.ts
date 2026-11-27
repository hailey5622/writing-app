import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_BODY_BYTES = 1024 * 1024; // 1MB

type RequestLike = IncomingMessage & { body?: unknown };

export function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: RequestLike): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? (JSON.parse(req.body) as Record<string, unknown>) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8').trim();
      return text ? (JSON.parse(text) as Record<string, unknown>) : {};
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body as Record<string, unknown>;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new PayloadTooLargeError());
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new InvalidJsonError());
      }
    });

    req.on('error', (err) => reject(err));
  });
}

class PayloadTooLargeError extends Error {}
class InvalidJsonError extends Error {}

function getApiKey(): string | null {
  const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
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
  'my',
  'our',
  'your',
  'their',
  'his',
  'her',
  'the',
  'a',
  'an',
  'this',
  'that',
  'in',
  'at',
  'on',
  'to',
  'from',
  'for',
  'of',
  'by',
  'with',
  'during',
  'after',
  'before',
  'since',
  'into',
  'about',
  'korean',
  'american',
  'local',
  'modern',
  'public',
  'private',
  'online',
  'graduate',
  'undergraduate',
  'medical',
  'law',
  'art',
  'business',
  'engineering',
]);

export function serverPrivacyCheck(text: string): boolean {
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

function normalizeFormat(raw: unknown): 'free' | 'opinion' | 'experience' {
  if (raw === 'opinion' || raw === 'experience') return raw;
  return 'free';
}

function normalizeLevel(raw: unknown): 1 | 2 | 3 {
  const num = Number(raw);
  if (num === 1 || num === 3) return num;
  return 2;
}

async function parseValidatedBody(
  req: RequestLike,
  res: ServerResponse
): Promise<Record<string, unknown> | null> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return null;
  }
  try {
    return await readJsonBody(req);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      sendJson(res, 413, { error: 'Request payload is too large.' });
      return null;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return null;
  }
}

export async function handleTopicsRequest(req: RequestLike, res: ServerResponse): Promise<void> {
  const body = await parseValidatedBody(req, res);
  if (!body) return;

  const format = normalizeFormat(body.format);
  const level = normalizeLevel(body.level);

  const ai = getAiClient();
  if (!ai) {
    sendJson(res, 503, {
      error:
        'AI server key is not configured. Please add GEMINI_API_KEY in Vercel Environment Variables (or AI Studio Secrets) and redeploy.',
    });
    return;
  }

  try {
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
    console.error('Error generating topics:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}

export async function handleFeedbackRequest(req: RequestLike, res: ServerResponse): Promise<void> {
  const body = await parseValidatedBody(req, res);
  if (!body) return;

  const draft = typeof body.draft === 'string' ? body.draft.slice(0, 6000) : '';
  const format = normalizeFormat(body.format);
  const topic = typeof body.topic === 'string' ? body.topic.slice(0, 400) : '';
  const level = normalizeLevel(body.level);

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

  const ai = getAiClient();
  if (!ai) {
    sendJson(res, 503, {
      error:
        'AI server key is not configured. Add GEMINI_API_KEY in Vercel Environment Variables and redeploy.',
    });
    return;
  }

  const levelGuidance =
    level === 1
      ? 'Student is at Level 1 (needs detailed guidance on sentence structures, grammar, vocabulary, and natural phrasing).'
      : level === 3
        ? 'Student is at Level 3 (minimal scaffolding; focus on refined collocations, nuance, idiomatic phrasing, and flow).'
        : 'Student is at Level 2 (balanced support: highlight unnatural translations, grammar/verb patterns, and suggest natural collocations).';

  try {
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
    console.error('Error generating Coach Flow feedback:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}

export async function handleAnalyzeRevisionRequest(
  req: RequestLike,
  res: ServerResponse
): Promise<void> {
  const body = await parseValidatedBody(req, res);
  if (!body) return;

  const firstDraft = typeof body.firstDraft === 'string' ? body.firstDraft.slice(0, 6000) : '';
  const finalText = typeof body.finalText === 'string' ? body.finalText.slice(0, 6000) : '';
  const format = normalizeFormat(body.format);
  const topic = typeof body.topic === 'string' ? body.topic.slice(0, 400) : '';
  const currentLevel = normalizeLevel(body.currentLevel);
  const hintsUsedCount = Math.min(3, Math.max(0, Number(body.hintsUsedCount) || 0));

  if (!firstDraft.trim() || !finalText.trim()) {
    sendJson(res, 400, { error: 'Both original and revised texts are required.' });
    return;
  }

  if (serverPrivacyCheck(finalText)) {
    sendJson(res, 400, {
      error: 'Potential personal information detected in your revised diary. Please remove it first.',
    });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    sendJson(res, 503, {
      error:
        'AI server key is not configured. Add GEMINI_API_KEY in Vercel Environment Variables and redeploy.',
    });
    return;
  }

  try {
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
    console.error('Error analyzing revision:', err);
    const mapped = mapGeminiError(err);
    sendJson(res, mapped.status, { error: mapped.message });
  }
}
