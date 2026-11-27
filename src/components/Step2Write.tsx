import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Loader2, ShieldAlert, Wand2 } from 'lucide-react';
import type { DiaryCoverId } from '../constants/covers';
import type { CoachingLevel, WritingFormat } from '../types';
import { anonymizeDetectedInfo, detectSensitiveInfo } from '../utils/privacyCheck';
import { countSentences, countWords } from '../utils/textDiff';
import { CoverImage } from './CoverImage';

interface Step2WriteProps {
  format: WritingFormat;
  coverId: DiaryCoverId;
  topic: string;
  level: CoachingLevel;
  draft: string;
  onChangeDraft: (text: string) => void;
  privacyBlocked: boolean;
  onClearPrivacyBlocked: () => void;
  loadingFeedback: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onSubmitDraft: () => void;
}

const FORMAT_LABELS: Record<WritingFormat, string> = {
  free: 'Free Diary',
  opinion: 'Opinion Writing',
  experience: 'Experience Diary',
};

const LEVEL_SCAFFOLDS: Record<CoachingLevel, { title: string; cues: string[] }> = {
  1: {
    title: 'Level 1 Sentence Starters & Structure Guide',
    cues: [
      '1. Context: "Recently, I have been thinking about..." or "Earlier today, I..."',
      '2. Detail: "At first, I felt... because..."',
      '3. Turning point / Reason: "However, when I..." or "One key reason is that..."',
      '4. Reflection: "Looking back, I realized that..."',
      '5. Takeaway: "Moving forward, I hope to..."',
    ],
  },
  2: {
    title: 'Level 2 Flow Keywords',
    cues: [
      'Aim for 5 connected sentences: Situation -> Specific detail -> Cause/Contrast -> Personal insight -> Future intention.',
      'Useful B2 connectors: although, despite, however, as a result, looking back, in the long run.',
    ],
  },
  3: {
    title: 'Level 3 Open B2+ Writing',
    cues: [
      'Write naturally in 5 cohesive sentences using authentic collocations and varied sentence rhythm.',
    ],
  },
};

export const Step2Write: React.FC<Step2WriteProps> = ({
  format,
  coverId,
  topic,
  level,
  draft,
  onChangeDraft,
  privacyBlocked,
  onClearPrivacyBlocked,
  loadingFeedback,
  errorMessage,
  onBack,
  onSubmitDraft,
}) => {
  const sentenceCount = useMemo(() => countSentences(draft), [draft]);
  const wordCount = useMemo(() => countWords(draft), [draft]);
  const privacyCheck = useMemo(() => detectSensitiveInfo(draft), [draft]);

  const handleAnonymize = () => {
    const cleaned = anonymizeDetectedInfo(draft);
    onChangeDraft(cleaned);
    onClearPrivacyBlocked();
  };

  const sentenceTone =
    sentenceCount === 5
      ? 'text-emerald-700 font-semibold'
      : sentenceCount >= 4 && sentenceCount <= 6
        ? 'text-blue-700 font-medium'
        : 'text-slate-600';

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Warm Scene Header Banner */}
        <div className="relative h-36 sm:h-44 w-full bg-slate-100">
          <CoverImage coverId={coverId} className="w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
          <div className="absolute bottom-4 left-6 right-6 text-white space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
              <span className="font-semibold">{FORMAT_LABELS[format]}</span>
              <span aria-hidden="true">·</span>
              <span>Level {level}</span>
              <span aria-hidden="true">·</span>
              <span>Target: 5 sentences</span>
            </div>
            <h1 className="font-editorial text-lg sm:text-2xl font-semibold text-white line-clamp-2">
              {topic || 'Write your five-sentence daily diary'}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {/* Level-specific Scaffolding */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <p className="text-xs font-semibold text-slate-800">{LEVEL_SCAFFOLDS[level].title}</p>
            <ul className="space-y-1 text-xs sm:text-sm text-slate-600">
              {LEVEL_SCAFFOLDS[level].cues.map((cue) => (
                <li key={cue}>{cue}</li>
              ))}
            </ul>
          </div>

          {/* Privacy Warning Banner */}
          {(privacyBlocked || privacyCheck.hasPII) && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-amber-950">
                    Personal information detected — not sent to AI
                  </p>
                  <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    Please do not write your real name, specific school, phone number, email, or
                    address. Rewrite without them before requesting Coach Flow feedback.
                  </p>
                  {privacyCheck.detections.length > 0 && (
                    <p className="text-xs text-amber-800 pt-1">
                      Detected:{' '}
                      {privacyCheck.detections
                        .map((d) => `${d.label} ("${d.match}")`)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleAnonymize}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-900 text-white text-xs font-medium hover:bg-amber-800 transition-colors min-h-[40px] cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Remove Detected Info Automatically</span>
                </button>
              </div>
            </div>
          )}

          {/* Main Writing Area */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="diary-draft" className="text-sm font-medium text-slate-800">
                Your Five-Sentence Diary
              </label>
              <div className="flex items-center gap-3 text-xs tabular-nums font-mono">
                <span className={sentenceTone}>{sentenceCount} / 5 sentences</span>
                <span aria-hidden="true" className="text-slate-300">
                  |
                </span>
                <span className="text-slate-500">{wordCount} words</span>
              </div>
            </div>

            <textarea
              id="diary-draft"
              rows={8}
              maxLength={3800}
              value={draft}
              onChange={(e) => {
                onChangeDraft(e.target.value);
                if (privacyBlocked) onClearPrivacyBlocked();
              }}
              placeholder="Write about five sentences expressing your day, thoughts, or experience in English..."
              className="w-full p-4 rounded-xl border border-slate-200 bg-white text-base text-slate-900 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y min-h-[220px]"
            />
            <p className="text-xs text-slate-500">
              Your text stays saved automatically while you move between steps.
            </p>
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-rose-700 font-medium">
              {errorMessage}
            </p>
          )}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[48px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onSubmitDraft}
          disabled={loadingFeedback || !draft.trim()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[48px] cursor-pointer"
        >
          {loadingFeedback ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Coach Flow is reading...</span>
            </>
          ) : (
            <>
              <span>Get AI Feedback</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
