import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eraser,
  Languages,
  Loader2,
  ShieldAlert,
  Wand2,
} from 'lucide-react';
import type { CoachFeedbackPayload } from '../types';
import { anonymizeDetectedInfo, detectSensitiveInfo } from '../utils/privacyCheck';
import { computeWordDiff, countSentences, countWords, splitSentences } from '../utils/textDiff';

interface Step4RewriteProps {
  firstDraft: string;
  revisedText: string;
  onChangeRevisedText: (text: string) => void;
  feedback: CoachFeedbackPayload;
  showKoreanHelp: boolean;
  onToggleKoreanHelp: () => void;
  privacyBlocked: boolean;
  onClearPrivacyBlocked: () => void;
  analyzing: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onFinishCompare: () => void;
}

export const Step4Rewrite: React.FC<Step4RewriteProps> = ({
  firstDraft,
  revisedText,
  onChangeRevisedText,
  feedback,
  showKoreanHelp,
  onToggleKoreanHelp,
  privacyBlocked,
  onClearPrivacyBlocked,
  analyzing,
  errorMessage,
  onBack,
  onFinishCompare,
}) => {
  const [sentenceMode, setSentenceMode] = useState(false);

  const correctedText = feedback.correctedDraft || firstDraft;
  const diffTokens = useMemo(
    () => computeWordDiff(firstDraft, correctedText),
    [firstDraft, correctedText]
  );

  const modelSentences = useMemo(() => splitSentences(correctedText), [correctedText]);
  const typedSentences = useMemo(() => splitSentences(revisedText), [revisedText]);

  const sentenceCount = useMemo(() => countSentences(revisedText), [revisedText]);
  const wordCount = useMemo(() => countWords(revisedText), [revisedText]);
  const targetWordCount = useMemo(() => countWords(correctedText), [correctedText]);
  const privacyCheck = useMemo(() => detectSensitiveInfo(revisedText), [revisedText]);

  const matchedSentencesCount = useMemo(() => {
    const normalizedTyped = revisedText.toLowerCase().replace(/[^a-z0-9\s]/g, '');
    return modelSentences.filter((s) => {
      const clean = s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      return clean.length > 0 && normalizedTyped.includes(clean);
    }).length;
  }, [modelSentences, revisedText]);

  const handleClear = () => {
    onChangeRevisedText('');
    onClearPrivacyBlocked();
  };

  const handleAnonymize = () => {
    onChangeRevisedText(anonymizeDetectedInfo(revisedText));
    onClearPrivacyBlocked();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Top Reference: AI Blue Corrected Version to Follow */}
        <aside className="lg:col-span-6 bg-white border border-blue-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-blue-700">
                AI Corrected Model to Follow
              </h2>
              <p className="text-xs text-slate-600">
                Read and type along to practice natural English expressions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSentenceMode((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[36px] cursor-pointer"
              >
                {sentenceMode ? 'Full view' : 'Line by line'}
              </button>
              <button
                type="button"
                onClick={onToggleKoreanHelp}
                aria-pressed={showKoreanHelp}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors min-h-[36px] cursor-pointer ${
                  showKoreanHelp
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>한국어 도움</span>
              </button>
            </div>
          </div>

          {!sentenceMode ? (
            <p className="text-base text-blue-700 leading-relaxed whitespace-pre-wrap">
              {diffTokens.map((token, idx) => {
                if (token.type === 'removed') return null;
                if (token.type === 'added') {
                  return (
                    <span
                      key={idx}
                      className="bg-blue-100 text-blue-900 font-semibold px-1 py-0.5 rounded mx-0.5"
                    >
                      {token.value}
                    </span>
                  );
                }
                return <span key={idx}> {token.value} </span>;
              })}
            </p>
          ) : (
            <ol className="space-y-2.5">
              {modelSentences.map((sentence, idx) => {
                const cleanTarget = sentence.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
                const isMatched =
                  cleanTarget.length > 0 &&
                  revisedText
                    .toLowerCase()
                    .replace(/[^a-z0-9\s]/g, '')
                    .includes(cleanTarget);
                const isActive = idx === typedSentences.length;
                return (
                  <li
                    key={idx}
                    className={`p-3 rounded-xl border text-sm leading-relaxed flex items-start gap-2.5 ${
                      isMatched
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : isActive
                          ? 'bg-blue-50/70 border-blue-300 text-blue-900'
                          : 'bg-slate-50 border-slate-200 text-blue-800'
                    }`}
                  >
                    <span className="font-mono text-xs font-semibold shrink-0 mt-0.5 tabular-nums">
                      {isMatched ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        `${idx + 1}.`
                      )}
                    </span>
                    <span>{sentence}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="pt-2 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
            <p>
              <span className="font-semibold text-blue-700">Coach Note:</span> {feedback.fix}
            </p>
            {feedback.correctionDetails && feedback.correctionDetails.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-700">Key Fixes (어디가 어떻게):</p>
                <ul className="space-y-1">
                  {feedback.correctionDetails.slice(0, 5).map((d, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <del className="text-rose-700">{d.originalPhrase}</del> →{' '}
                      <span className="text-blue-700 font-semibold">{d.correctedPhrase}</span>
                      {showKoreanHelp && d.koreanExplanation ? (
                        <span className="block text-blue-900">{d.koreanExplanation}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {showKoreanHelp && (
              <p className="text-blue-900 bg-blue-50/70 rounded-lg p-3 leading-relaxed">
                {feedback.koreanHelp}
              </p>
            )}
          </div>
        </aside>

        {/* Right / Bottom Workspace: Follow-Along Typing Practice */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h1 className="font-editorial text-xl sm:text-2xl font-semibold text-slate-900">
                Follow & Rewrite (따라 쓰기)
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Type along with the blue corrected sentences to internalize the natural phrasing.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors min-h-[40px] cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {(privacyBlocked || privacyCheck.hasPII) && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-amber-950">
                    Personal information detected — remove before continuing
                  </p>
                  <p className="text-xs text-amber-800">
                    Detected:{' '}
                    {privacyCheck.detections.map((d) => `${d.label} ("${d.match}")`).join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAnonymize}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-900 text-white text-xs font-medium hover:bg-amber-800 min-h-[40px] cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Remove Detected Info</span>
              </button>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="diary-rewrite" className="text-sm font-medium text-slate-800">
                Type Your Rewritten Diary
              </label>
              <div className="flex items-center gap-3 text-xs tabular-nums font-mono text-slate-600">
                <span className="text-blue-700 font-medium">
                  {matchedSentencesCount} / {modelSentences.length || 5} matched
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  |
                </span>
                <span>{sentenceCount} sentences</span>
                <span aria-hidden="true" className="text-slate-300">
                  |
                </span>
                <span>
                  {wordCount} / {targetWordCount} words
                </span>
              </div>
            </div>

            <textarea
              id="diary-rewrite"
              rows={9}
              maxLength={3800}
              value={revisedText}
              onChange={(e) => {
                onChangeRevisedText(e.target.value);
                if (privacyBlocked) onClearPrivacyBlocked();
              }}
              placeholder="Start typing the blue AI-corrected sentences here..."
              className="w-full p-4 rounded-xl border border-slate-200 bg-white text-base text-slate-900 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y min-h-[240px]"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-rose-700 font-medium">
              {errorMessage}
            </p>
          )}
        </section>
      </div>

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
          onClick={onFinishCompare}
          disabled={analyzing || !revisedText.trim()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[48px] cursor-pointer"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Highlighting improvements...</span>
            </>
          ) : (
            <>
              <span>Compare & Finish</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
