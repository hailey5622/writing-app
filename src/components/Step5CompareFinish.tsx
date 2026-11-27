import React, { useMemo, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  PenLine,
  Save,
  TrendingUp,
} from 'lucide-react';
import type { DiaryCoverId } from '../constants/covers';
import type { CoachingLevel, RevisionAnalysisResult, WritingFormat } from '../types';
import { computeWordDiff } from '../utils/textDiff';
import { CoverImage } from './CoverImage';

interface Step5CompareFinishProps {
  format: WritingFormat;
  coverId: DiaryCoverId;
  topic: string;
  levelUsed: CoachingLevel;
  firstDraft: string;
  finalText: string;
  unlockedHints: number[];
  koreanHelpViewed: boolean;
  analysis: RevisionAnalysisResult;
  reflection: string;
  onChangeReflection: (text: string) => void;
  user: User | null;
  saving: boolean;
  savedEntryId: string | null;
  saveError: string | null;
  onSignIn: () => void;
  onSaveDiary: () => void;
  onWriteAnother: () => void;
  onViewRecords: () => void;
  onBack: () => void;
}

const FORMAT_LABELS: Record<WritingFormat, string> = {
  free: 'Free Diary',
  opinion: 'Opinion Writing',
  experience: 'Experience Diary',
};

export const Step5CompareFinish: React.FC<Step5CompareFinishProps> = ({
  format,
  coverId,
  topic,
  levelUsed,
  firstDraft,
  finalText,
  unlockedHints,
  koreanHelpViewed,
  analysis,
  reflection,
  onChangeReflection,
  user,
  saving,
  savedEntryId,
  saveError,
  onSignIn,
  onSaveDiary,
  onWriteAnother,
  onViewRecords,
  onBack,
}) => {
  const [showSample, setShowSample] = useState(false);
  const diffTokens = useMemo(() => computeWordDiff(firstDraft, finalText), [firstDraft, finalText]);
  const changedWordCount = useMemo(
    () => diffTokens.filter((t) => t.type !== 'equal').length,
    [diffTokens]
  );

  const levelMovement =
    analysis.nextLevel > levelUsed
      ? `Level Up to Level ${analysis.nextLevel}`
      : analysis.nextLevel < levelUsed
        ? `Adjusted to Level ${analysis.nextLevel}`
        : `Continuing at Level ${analysis.nextLevel}`;

  return (
    <div className="space-y-6">
      {/* Completion Header */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 sm:p-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-emerald-700">Step 5 · Compare & Finish</span>
            <span aria-hidden="true">·</span>
            <span>{FORMAT_LABELS[format]}</span>
            <span aria-hidden="true">·</span>
            <span>Started at Level {levelUsed}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-blue-700 font-medium">
              {changedWordCount} edits highlighted
            </span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            {savedEntryId ? 'Diary Saved to Your Records' : 'Before & After Improvements'}
          </h1>
          <p className="text-sm text-slate-600">{topic}</p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <del className="bg-rose-100 text-rose-900 px-1.5 py-0.5 rounded font-medium">
                Replaced original words
              </del>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-blue-100 text-blue-900 px-1.5 py-0.5 rounded font-semibold underline decoration-blue-500">
                Improved / upgraded expressions
              </span>
            </span>
          </div>
        </div>
        <div className="md:col-span-4 relative min-h-[140px] bg-slate-100">
          <CoverImage coverId={coverId} className="w-full h-full md:absolute md:inset-0" />
        </div>
      </section>

      {/* Side-by-Side (PC) / Vertical (Mobile) Original vs Revised with Direct Color Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-rose-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-rose-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Before · Original Draft</h2>
            <span className="text-xs font-medium text-rose-700">Replaced words marked</span>
          </div>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-wrap">
            {diffTokens.map((token, idx) => {
              if (token.type === 'added') return null;
              if (token.type === 'removed') {
                return (
                  <del
                    key={idx}
                    className="bg-rose-100 text-rose-900 font-medium px-1 py-0.5 rounded mx-0.5 decoration-rose-500"
                  >
                    {token.value}
                  </del>
                );
              }
              return <span key={idx}> {token.value} </span>;
            })}
          </p>
        </div>

        <div className="bg-white border border-blue-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-blue-100 pb-3">
            <h2 className="text-base font-semibold text-blue-700">After · Improved Diary</h2>
            <span className="text-xs font-medium text-blue-700">Improvements in blue</span>
          </div>
          <p className="text-sm sm:text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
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
        </div>
      </section>

      {/* Combined Inline Diff Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Combined Change Track</h2>
          <span className="text-xs text-slate-500">Full inline view of every edit</span>
        </div>
        <p className="text-sm sm:text-base leading-relaxed">
          {diffTokens.map((token, idx) => {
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
            if (token.type === 'added') {
              return (
                <ins
                  key={idx}
                  className="bg-blue-100 text-blue-900 font-semibold px-1 py-0.5 rounded mx-0.5 no-underline border-b-2 border-blue-500"
                >
                  {token.value}
                </ins>
              );
            }
            return <span key={idx}> {token.value} </span>;
          })}
        </p>
      </section>

      {/* Sentence-by-Sentence Comparison with Inline Word Color Coding */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Sentence-by-Sentence Improvements
        </h2>
        <div className="divide-y divide-slate-100">
          {analysis.sentenceComparisons.map((item, idx) => {
            const sentenceDiff = computeWordDiff(item.original, item.revised);
            const hasDiff = sentenceDiff.some((t) => t.type !== 'equal');
            return (
              <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="bg-rose-50/40 border border-rose-100 rounded-xl p-3 space-y-1">
                    <p className="text-xs font-medium text-rose-700">Original #{idx + 1}</p>
                    <p className="text-slate-700 leading-relaxed">
                      {sentenceDiff.map((t, tIdx) =>
                        t.type === 'added' ? null : t.type === 'removed' ? (
                          <del
                            key={tIdx}
                            className="bg-rose-100 text-rose-900 px-1 rounded mx-0.5"
                          >
                            {t.value}
                          </del>
                        ) : (
                          <span key={tIdx}> {t.value} </span>
                        )
                      )}
                    </p>
                  </div>
                  <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-blue-700">Improved #{idx + 1}</p>
                      <span
                        className={`text-[11px] font-medium ${
                          hasDiff ? 'text-blue-700' : 'text-slate-500'
                        }`}
                      >
                        {hasDiff ? 'Improved' : 'Kept intact'}
                      </span>
                    </div>
                    <p className="text-slate-900 leading-relaxed">
                      {sentenceDiff.map((t, tIdx) =>
                        t.type === 'removed' ? null : t.type === 'added' ? (
                          <span
                            key={tIdx}
                            className="bg-blue-100 text-blue-900 font-semibold px-1 rounded mx-0.5 underline decoration-blue-500"
                          >
                            {t.value}
                          </span>
                        ) : (
                          <span key={tIdx}> {t.value} </span>
                        )
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">{item.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Improvement Analysis + "AI helped me with" */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">AI Improvement Analysis</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <TrendingUp className="w-4 h-4" />
              <span>{levelMovement}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
              <p className="text-xs font-semibold text-blue-700">Grammar</p>
              <p className="text-slate-800 leading-relaxed">{analysis.improvementAnalysis.grammar}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
              <p className="text-xs font-semibold text-blue-700">Vocabulary</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.vocabulary}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
              <p className="text-xs font-semibold text-emerald-700">Natural Expressions</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.naturalExpressions}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
              <p className="text-xs font-semibold text-emerald-700">Sentence Structure</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.sentenceStructure}
              </p>
            </div>
          </div>

          <hr className="border-slate-100" />

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-emerald-700">Strengths</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.strengths}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-800">Next Focus Areas</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.areasForImprovement}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Overall & Next Level</p>
              <p className="text-slate-800 leading-relaxed">
                {analysis.improvementAnalysis.overallQuality}{' '}
                {analysis.improvementAnalysis.levelDecisionReason}
              </p>
            </div>
          </div>
        </section>

        {/* AI Helped Me With + Model Sample Toggle */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">AI helped me with</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Coaching level</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  Level {levelUsed}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Detail hints opened</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {unlockedHints.length} / 3
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Korean help</dt>
                <dd className="text-slate-800 text-xs">
                  {koreanHelpViewed ? 'Viewed' : 'Not used'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">B2 Model Paragraph</h2>
              <button
                type="button"
                onClick={() => setShowSample((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors min-h-[40px] cursor-pointer"
              >
                {showSample ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide sample</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>See a sample</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              An alternative B2 sample paragraph on your topic for inspiration.
            </p>
            {showSample && (
              <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4">
                {analysis.modelSample}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Student Reflection Note */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <label htmlFor="student-reflection" className="block text-base font-semibold text-slate-900">
          What I Changed & Learned
        </label>
        <p className="text-xs sm:text-sm text-slate-500">
          Note one expression or grammar pattern from today’s blue correction that you want to
          remember.
        </p>
        <textarea
          id="student-reflection"
          rows={3}
          maxLength={1900}
          disabled={Boolean(savedEntryId)}
          value={reflection}
          onChange={(e) => onChangeReflection(e.target.value)}
          placeholder="e.g., I learned to use 'put vocabulary into practice' instead of 'use it in actual conversations'."
          className="w-full p-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:bg-slate-50"
        />
        {saveError && (
          <p role="alert" className="text-sm text-rose-700 font-medium">
            {saveError}
          </p>
        )}
      </section>

      {/* Bottom Save & Navigation Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {!savedEntryId ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[48px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Rewrite</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
            <span>Saved! Next writing session starts at Level {analysis.nextLevel}.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {!savedEntryId ? (
            <>
              {!user && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[48px] cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Log in with Google</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSaveDiary}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors min-h-[48px] cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Diary</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onViewRecords}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[48px] cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>My Records</span>
              </button>
              <button
                type="button"
                onClick={onWriteAnother}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors min-h-[48px] cursor-pointer"
              >
                <PenLine className="w-4 h-4" />
                <span>Write Another Diary</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
