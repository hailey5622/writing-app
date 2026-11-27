import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  Languages,
  Lightbulb,
} from 'lucide-react';
import type { CoachFeedbackPayload } from '../types';
import { computeWordDiff } from '../utils/textDiff';

interface Step3FeedbackProps {
  draft: string;
  feedback: CoachFeedbackPayload;
  unlockedHints: number[];
  onUnlockHint: (stage: 1 | 2 | 3) => void;
  fullCorrectionRevealed: boolean;
  onRevealFullCorrection: () => void;
  showKoreanHelp: boolean;
  onToggleKoreanHelp: () => void;
  onBack: () => void;
  onNext: () => void;
}

export function renderHighlightedDraft(
  text: string,
  targets: Array<{ phrase: string; issueType: string; briefNote: string }>,
  showHighlights: boolean
) {
  if (!showHighlights || !targets || targets.length === 0) {
    return <span>{text}</span>;
  }

  const validPhrases = targets
    .map((t) => t.phrase.trim())
    .filter((p) => p.length > 1 && text.includes(p));

  if (validPhrases.length === 0) {
    return <span>{text}</span>;
  }

  const escaped = validPhrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const matchedTarget = targets.find((t) => t.phrase.trim() === part);
        if (matchedTarget) {
          return (
            <mark
              key={`${part}-${idx}`}
              title={`${matchedTarget.issueType}: ${matchedTarget.briefNote}`}
              className="bg-amber-100 text-amber-950 px-1 py-0.5 rounded underline decoration-amber-500 decoration-wavy underline-offset-4"
            >
              {part}
            </mark>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

export const Step3Feedback: React.FC<Step3FeedbackProps> = ({
  draft,
  feedback,
  unlockedHints,
  onUnlockHint,
  fullCorrectionRevealed,
  onRevealFullCorrection,
  showKoreanHelp,
  onToggleKoreanHelp,
  onBack,
  onNext,
}) => {
  const correctedText = feedback.correctedDraft || draft;
  const diffTokens = useMemo(
    () => computeWordDiff(draft, correctedText),
    [draft, correctedText]
  );

  const hasHint1 = unlockedHints.includes(1);
  const hasHint2 = unlockedHints.includes(2);
  const hasHint3 = unlockedHints.includes(3);

  return (
    <div className="space-y-6">
      {/* Stage Banner & AI Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            {fullCorrectionRevealed
              ? 'Full AI correction revealed in blue. Review where and how each part was fixed, then practice rewriting.'
              : 'Step 3A · First explore Coach Flow’s hints, then reveal the full blue correction all at once.'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {feedback.isFallback && (
            <span className="text-amber-700 font-medium">
              Backup coaching guide loaded (your text is safe).
            </span>
          )}
          <button
            type="button"
            onClick={onToggleKoreanHelp}
            aria-pressed={showKoreanHelp}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer ${
              showKoreanHelp
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span>한국어 도움</span>
          </button>
        </div>
      </div>

      {/* Phase 1 (Before Reveal): Hint Stage */}
      {!fullCorrectionRevealed ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Original Draft + Progressive Hints */}
          <section className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">Your Original Draft</h2>
                <span className="text-xs text-slate-500">
                  {hasHint1 ? 'Hint 1 highlights active' : 'Request Hint 1 to highlight areas'}
                </span>
              </div>
              <p className="text-base text-slate-800 leading-relaxed whitespace-pre-wrap">
                {renderHighlightedDraft(draft, feedback.hint1.targets, hasHint1)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Step 1 · Hint Stage (힌트 단계)
                  </h2>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {unlockedHints.length} / 3 hints opened
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Try checking the progressive hints first before viewing the complete blue
                correction.
              </p>

              {hasHint1 && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Hint 1 · Spot Expressions to Revisit
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{feedback.hint1.summary}</p>
                  {showKoreanHelp && (
                    <p className="text-xs sm:text-sm text-blue-900 bg-blue-50/70 rounded-lg p-2.5">
                      {feedback.hint1.koreanSummary}
                    </p>
                  )}
                  {feedback.hint1.targets.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {feedback.hint1.targets.map((target, idx) => (
                        <li key={idx} className="text-xs sm:text-sm text-slate-700">
                          <span className="font-semibold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded">
                            {target.phrase}
                          </span>{' '}
                          <span className="text-slate-500">({target.issueType})</span> —{' '}
                          {target.briefNote}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {hasHint2 && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Hint 2 · Specific Guidance & Natural Options
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{feedback.hint2.guidance}</p>
                  {showKoreanHelp && (
                    <p className="text-xs sm:text-sm text-blue-900 bg-blue-50/70 rounded-lg p-2.5">
                      {feedback.hint2.koreanGuidance}
                    </p>
                  )}
                  {feedback.hint2.alternatives.map((alt, idx) => (
                    <div
                      key={idx}
                      className="text-xs sm:text-sm bg-white border border-slate-200 rounded-lg p-3 space-y-1"
                    >
                      <p className="font-medium text-slate-800">
                        Instead of <span className="text-amber-800">“{alt.original}”</span>:
                      </p>
                      <p className="text-blue-700 font-medium">
                        Options: {alt.options.join(' / ')}
                      </p>
                      <p className="text-slate-600">{alt.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {hasHint3 && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Hint 3 · Similar Pattern in Another Context
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {feedback.hint3.patternExplanation}
                  </p>
                  {showKoreanHelp && (
                    <p className="text-xs sm:text-sm text-blue-900 bg-blue-50/70 rounded-lg p-2.5">
                      {feedback.hint3.koreanExplanation}
                    </p>
                  )}
                  {feedback.hint3.parallelExamples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="text-xs sm:text-sm bg-white border border-slate-200 rounded-lg p-3 space-y-1"
                    >
                      <p className="font-mono text-xs text-blue-700">{ex.pattern}</p>
                      <p className="text-slate-900 italic">“{ex.exampleSentence}”</p>
                      <p className="text-slate-600">{ex.note}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!hasHint1 && (
                  <button
                    type="button"
                    onClick={() => onUnlockHint(1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[44px] cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600" />
                    <span>Request Hint 1</span>
                  </button>
                )}
                {hasHint1 && !hasHint2 && (
                  <button
                    type="button"
                    onClick={() => onUnlockHint(2)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[44px] cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600" />
                    <span>Request Hint 2</span>
                  </button>
                )}
                {hasHint2 && !hasHint3 && (
                  <button
                    type="button"
                    onClick={() => onUnlockHint(3)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[44px] cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600" />
                    <span>Request Hint 3</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Right: Coach Flow Message + Reveal Full Correction CTA */}
          <section className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Coach Flow’s Feedback
                </h2>
                <p className="text-xs text-slate-500">
                  Think through these points before revealing the full correction
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-emerald-700">1. Praise</p>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {feedback.praise}
                  </p>
                </div>

                <hr className="border-slate-100" />

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-700">2. Focus to Improve</p>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {feedback.fix}
                  </p>
                </div>

                <hr className="border-slate-100" />

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>3. Reflection Question</span>
                  </p>
                  <p className="text-sm sm:text-base text-slate-900 font-medium leading-relaxed">
                    {feedback.question}
                  </p>
                </div>

                {showKoreanHelp && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-blue-900">한국어 설명</p>
                    <p className="text-sm text-blue-950 leading-relaxed whitespace-pre-wrap">
                      {feedback.koreanHelp}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Next Sub-Step: Reveal Full Blue Correction */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-semibold text-blue-950">
                Step 2 · Ready for the Full AI Correction?
              </h3>
              <p className="text-xs sm:text-sm text-blue-900 leading-relaxed">
                Once you have checked the hints, reveal the entire corrected diary in blue along
                with clear explanations of where and how each part should be fixed.
              </p>
              <button
                type="button"
                onClick={onRevealFullCorrection}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors min-h-[48px] w-full sm:w-auto cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Show Full Correction in Blue (전체 수정 한번에 보기)</span>
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Phase 2 (After Hint Stage): Full Blue Correction + Where & How Each Part Should Be Fixed */
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span>Hints completed — Full AI correction and fix guide unlocked</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-5 bg-white border border-rose-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-rose-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">Your Original Draft</h2>
                <span className="text-xs font-medium text-rose-700">Original phrasing</span>
              </div>
              <p className="text-base text-slate-700 leading-relaxed whitespace-pre-wrap">
                {diffTokens.map((token, idx) => {
                  if (token.type === 'added') return null;
                  if (token.type === 'removed') {
                    return (
                      <del
                        key={idx}
                        className="bg-rose-100 text-rose-900 px-1 py-0.5 rounded mx-0.5"
                      >
                        {token.value}
                      </del>
                    );
                  }
                  return <span key={idx}> {token.value} </span>;
                })}
              </p>
            </section>

            <section className="lg:col-span-7 bg-white border border-blue-300 rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-blue-700">
                    Full AI Correction (전체 수정본)
                  </h2>
                  <p className="text-xs text-blue-600">
                    All fixes and natural upgrades are shown together in blue.
                  </p>
                </div>
                <span className="text-xs font-medium text-blue-700">Blue = Improved English</span>
              </div>

              <p className="text-base sm:text-lg text-blue-700 leading-relaxed whitespace-pre-wrap">
                {diffTokens.map((token, idx) => {
                  if (token.type === 'removed') return null;
                  if (token.type === 'added') {
                    return (
                      <span
                        key={idx}
                        className="bg-blue-100 text-blue-900 font-semibold px-1 py-0.5 rounded mx-0.5 underline decoration-blue-500 underline-offset-4"
                      >
                        {token.value}
                      </span>
                    );
                  }
                  return <span key={idx}> {token.value} </span>;
                })}
              </p>
            </section>
          </div>

          {/* Where & How Each Part Should Be Fixed (in Blue) */}
          <section className="bg-white border border-blue-200 rounded-2xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Where & How to Fix (어디가 어떻게 고쳐져야 하는지)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Specific expressions from your draft and how they were upgraded in blue.
              </p>
            </div>

            {feedback.correctionDetails && feedback.correctionDetails.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {feedback.correctionDetails.map((detail, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {detail.issueType}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base">
                      <del className="bg-rose-50 text-rose-900 px-2 py-0.5 rounded">
                        {detail.originalPhrase}
                      </del>
                      <span aria-hidden="true" className="text-slate-400">
                        →
                      </span>
                      <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded border border-blue-200">
                        {detail.correctedPhrase}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-blue-800 leading-relaxed">
                      {detail.explanation}
                    </p>
                    {showKoreanHelp && detail.koreanExplanation && (
                      <p className="text-xs sm:text-sm text-blue-950 bg-blue-50/70 rounded-lg p-2.5 leading-relaxed">
                        {detail.koreanExplanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-blue-700 leading-relaxed">{feedback.fix}</p>
            )}

            {showKoreanHelp && (
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-semibold text-blue-900">전체 한국어 코칭 요약</p>
                <p className="text-sm text-blue-950 leading-relaxed whitespace-pre-wrap">
                  {feedback.koreanHelp}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Bottom Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[48px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {fullCorrectionRevealed ? (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors min-h-[48px] cursor-pointer"
          >
            <span>Follow & Rewrite</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onRevealFullCorrection}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors min-h-[48px] cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Reveal Full Correction</span>
          </button>
        )}
      </div>
    </div>
  );
};
