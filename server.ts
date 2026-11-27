import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

function buildFallbackTopics(format: string) {
  if (format === 'opinion') {
    return [
      {
        title: 'AI Tools in University Courses',
        prompt:
          'Should university courses encourage or restrict the use of AI writing assistants? Share your stance and two reasons.',
      },
      {
        title: 'Digital Detox on Campus',
        prompt:
          'Do smartphones help university students stay connected or make campus life more isolating? Explain your view.',
      },
      {
        title: 'Part-Time Jobs During the Semester',
        prompt:
          'Is working a part-time job during the semester worth the trade-off with study time and rest?',
      },
    ];
  }
  if (format === 'experience') {
    return [
      {
        title: 'A Presentation That Taught Me Something',
        prompt:
          'Write about a class presentation or group project that turned out differently from what you expected.',
      },
      {
        title: 'An Unexpected Conversation',
        prompt:
          'Describe a memorable conversation with a friend, professor, or stranger this week and what stayed with you.',
      },
      {
        title: 'Stepping Out of My Comfort Zone',
        prompt:
          'Reflect on a small risk you took recently on campus or in daily life and how it changed your perspective.',
      },
    ];
  }
  return [
    {
      title: 'My Evening Study Routine',
      prompt:
        'Describe how your day unfolded today, what drained or energized you, and one honest thought before sleep.',
    },
    {
      title: 'Balancing Deadlines and Rest',
      prompt: 'Write about how you are managing coursework, friendships, and personal rest this week.',
    },
    {
      title: 'A Quiet Moment on Campus',
      prompt: 'Capture a small everyday moment you noticed today and why it felt meaningful.',
    },
  ];
}

function buildFallbackFeedback(draft: string, level: number) {
  const words = draft.trim().split(/\s+/).filter(Boolean);
  const firstPhrase = words.slice(0, Math.min(4, words.length)).join(' ');
  const cleanedDraft = draft
    .trim()
    .replace(/\bi\b/g, 'I')
    .replace(/\beveryday\b/gi, 'every day')
    .replace(/\bmany various\b/gi, 'diverse')
    .replace(/\bfeel stressful\b/gi, 'feel stressed')
    .replace(/\bdecided writing\b/gi, 'decided to start keeping');

  return {
    correctedDraft: cleanedDraft,
    correctionDetails: [
      {
        originalPhrase: firstPhrase || 'Opening expression',
        correctedPhrase: firstPhrase || 'Opening expression',
        issueType: 'Flow & Natural Phrasing',
        explanation:
          'Check verb tense consistency, noun-verb collocations, and smooth sentence connectors across your five sentences.',
        koreanExplanation:
          '시제 일치, 동사-명사 연어(collocation), 그리고 문장 간 연결이 자연스러운지 확인해 보세요.',
      },
    ],
    praise:
      'You shared your thoughts clearly and kept a genuine personal voice throughout your diary.',
    fix:
      level === 1
        ? 'Focus on connecting your ideas smoothly with natural transitions and checking verb forms and word pairings (collocations) so each sentence flows effortlessly.'
        : 'A couple of phrases could sound even more natural and idiomatic in English. Look closely at how verbs pair with nouns and how your opening connects to your final reflection.',
    question:
      'Which sentence feels slightly translated from Korean, and how might you phrase that idea the way you would say it aloud to an English-speaking friend?',
    koreanHelp:
      '전반적인 생각과 진심이 잘 드러난 글입니다! 몇몇 표현을 한국어 직역에서 벗어나 영어권 화자들이 자연스럽게 쓰는 연어(collocation)와 문장 연결로 다듬으면 훨씬 매끄러워집니다.',
    hint1: {
      summary:
        'Check your opening phrasing and any verb-noun pairings or connectors that feel repetitive.',
      koreanSummary:
        '첫 문장의 도입 표현과 반복되는 연결어, 동사-명사 짝꿍(연어)을 먼저 살펴보세요.',
      targets: firstPhrase
        ? [
            {
              phrase: firstPhrase,
              issueType: 'Flow & Natural Phrasing',
              briefNote: 'Consider whether this opening sets the exact tone and tense you want.',
            },
          ]
        : [],
    },
    hint2: {
      guidance:
        'I think replacing general verbs like "make", "do", or "very" with more specific everyday expressions will immediately elevate your B2 fluency. Check a dictionary for common collocations.',
      koreanGuidance:
        '막연한 동사나 부사(very, make 등) 대신 상황에 딱 맞는 일상적인 영어 연어를 사전에서 찾아 바꿔보면 훨씬 자연스러워집니다.',
      alternatives: [
        {
          original: 'very helpful / good for me',
          options: ['genuinely rewarding', 'a great way to build confidence', 'worth the effort'],
          explanation: 'More specific phrases convey your exact feeling without sounding generic.',
        },
      ],
    },
    hint3: {
      patternExplanation:
        'Notice how a concession clause ("Although...") paired with a specific action verb creates natural B2 rhythm.',
      koreanExplanation:
        '"Although ~" 같은 양보절과 구체적인 행동 동사를 함께 쓰면 문장 호흡이 훨씬 세련되게 이어집니다.',
      parallelExamples: [
        {
          pattern: 'Although + clause, I have come to realize that + insight',
          exampleSentence:
            'Although I used to dread Monday mornings, I have come to appreciate the quiet hour before lectures begin.',
          note: 'Different topic (morning routine) showing smooth contrast and natural reflection.',
        },
      ],
    },
    isFallback: true,
  };
}

function buildFallbackAnalysis(firstDraft: string, finalText: string, currentLevel: number) {
  const splitSentences = (txt: string) =>
    txt
      .trim()
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const origSentences = splitSentences(firstDraft);
  const revSentences = splitSentences(finalText);
  const maxLen = Math.max(origSentences.length, revSentences.length);
  const sentenceComparisons = Array.from({ length: maxLen }, (_, idx) => ({
    original: origSentences[idx] || '(none)',
    revised: revSentences[idx] || '(none)',
    note:
      origSentences[idx] === revSentences[idx]
        ? 'Kept your original phrasing intact.'
        : 'Refined wording and flow during revision.',
  }));

  const changed = firstDraft.trim() !== finalText.trim();
  const nextLevel = changed && currentLevel < 3 ? currentLevel + 1 : currentLevel;

  return {
    sentenceComparisons,
    improvementAnalysis: {
      grammar: 'Sentences maintain clear subject-verb agreement and consistent time reference.',
      vocabulary: changed
        ? 'Your revised draft shows deliberate attention to clearer, more precise word choices.'
        : 'Vocabulary is understandable; experimenting with fresh collocations will add variety.',
      naturalExpressions:
        'Your personal voice comes through clearly, with natural everyday phrasing.',
      sentenceStructure:
        'Try alternating shorter reflective lines with complex sentences using connectors like "although" or "while".',
      overallQuality: changed
        ? 'Solid revision work—revisiting and practicing the improved sentences strengthened clarity and flow.'
        : 'Clear first draft. Next time, try revising one or two expressions for extra nuance.',
      strengths: 'Authentic topic focus, clear organization across five sentences, and honest tone.',
      areasForImprovement:
        'Continue practicing natural verb-noun collocations and nuanced transition phrases.',
      levelDecisionReason: changed
        ? `Because you actively revised and practiced natural phrasing, Coach Flow recommends Level ${nextLevel} for your next entry.`
        : `Maintaining Level ${nextLevel} will keep balanced support ready for your next diary.`,
    },
    nextLevel: Math.min(3, Math.max(1, nextLevel)) as 1 | 2 | 3,
    modelSample:
      'Although I often feel overwhelmed by overlapping deadlines mid-semester, taking ten quiet minutes to write has become my favorite way to unwind. Earlier today, I met a classmate after our seminar to compare notes over iced coffee. Talking through the tricky readings helped me realize that I understood far more than I gave myself credit for. Instead of worrying about perfection, I want to focus on steady daily progress. Hopefully, keeping this small habit will make the rest of the term feel both calmer and more rewarding.',
    isFallback: true,
  };
}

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/topics', async (req: Request, res: Response) => {
    const { format = 'free', level = 2 } = req.body ?? {};
    const ai = getAiClient();
    if (!ai) {
      res.json({ topics: buildFallbackTopics(String(format)), isFallback: true });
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
        return parseModelJson<{ topics?: Array<{ title: string; prompt: string }> }>(
          response.text
        );
      });

      if (Array.isArray(parsed.topics) && parsed.topics.length > 0) {
        res.json({ topics: parsed.topics.slice(0, 3), isFallback: false });
        return;
      }
      res.json({ topics: buildFallbackTopics(String(format)), isFallback: true });
    } catch (err) {
      console.error('Error generating topics:', err);
      res.json({ topics: buildFallbackTopics(String(format)), isFallback: true });
    }
  });

  app.post('/api/feedback', async (req: Request, res: Response) => {
    const { draft = '', format = 'free', topic = '', level = 2 } = req.body ?? {};
    if (typeof draft !== 'string' || !draft.trim()) {
      res.status(400).json({ error: 'Please write your diary before requesting feedback.' });
      return;
    }
    if (serverPrivacyCheck(draft)) {
      res.status(400).json({
        error:
          'Potential personal information (name, school, phone, email, or address) was detected. Please remove it before sending.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.json(buildFallbackFeedback(draft, Number(level) || 2));
      return;
    }

    const levelGuidance =
      Number(level) === 1
        ? 'Student is at Level 1 (needs detailed guidance on sentence structures, grammar, vocabulary, and natural phrasing).'
        : Number(level) === 3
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
        res.json(buildFallbackFeedback(draft, Number(level) || 2));
        return;
      }
      res.json({ ...parsed, isFallback: false });
    } catch (err) {
      console.error('Error generating Coach Flow feedback:', err);
      res.json(buildFallbackFeedback(draft, Number(level) || 2));
    }
  });

  app.post('/api/analyze-revision', async (req: Request, res: Response) => {
    const {
      firstDraft = '',
      finalText = '',
      format = 'free',
      topic = '',
      currentLevel = 2,
      hintsUsedCount = 0,
    } = req.body ?? {};

    if (typeof firstDraft !== 'string' || typeof finalText !== 'string' || !finalText.trim()) {
      res.status(400).json({ error: 'Both original and revised texts are required.' });
      return;
    }
    if (serverPrivacyCheck(finalText)) {
      res.status(400).json({
        error:
          'Potential personal information detected in your revised diary. Please remove it first.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.json(buildFallbackAnalysis(firstDraft, finalText, Number(currentLevel) || 2));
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
        res.json(buildFallbackAnalysis(firstDraft, finalText, Number(currentLevel) || 2));
        return;
      }

      const boundedLevel = Math.min(
        3,
        Math.max(1, Number(parsed.nextLevel) || Number(currentLevel) || 2)
      ) as 1 | 2 | 3;
      res.json({
        ...parsed,
        nextLevel: boundedLevel,
        isFallback: false,
      });
    } catch (err) {
      console.error('Error analyzing revision:', err);
      res.json(buildFallbackAnalysis(firstDraft, finalText, Number(currentLevel) || 2));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FIVE ALIVE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
