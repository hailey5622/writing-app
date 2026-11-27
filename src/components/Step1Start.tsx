import React from 'react';
import { type User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Check,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DIARY_COVERS, type DiaryCoverId, getCoverById } from '../constants/covers';
import type { CoachingLevel, TopicOption, WritingFormat } from '../types';
import { CoverImage } from './CoverImage';

interface Step1StartProps {
  format: WritingFormat;
  onChangeFormat: (format: WritingFormat) => void;
  coverId: DiaryCoverId;
  onSelectCover: (id: DiaryCoverId) => void;
  topics: TopicOption[];
  selectedTopic: string;
  onSelectTopic: (topic: string) => void;
  topicsLoading: boolean;
  onRefreshTopics: () => void;
  level: CoachingLevel;
  user: User | null;
  onSignIn: () => void;
  onStartWriting: () => void;
}

const FORMAT_OPTIONS: Array<{
  id: WritingFormat;
  title: string;
  korean: string;
  desc: string;
}> = [
  {
    id: 'free',
    title: 'Free Diary',
    korean: '자유 일기',
    desc: 'Capture your day, honest feelings, or small moments in five cohesive sentences.',
  },
  {
    id: 'opinion',
    title: 'Opinion Writing',
    korean: '의견 글쓰기',
    desc: 'Take a clear stance on a campus or social issue and back it up with concise reasoning.',
  },
  {
    id: 'experience',
    title: 'Experience Diary',
    korean: '경험 기반 일기',
    desc: 'Zoom in on one memorable event or conversation and reflect on what stayed with you.',
  },
];

const LEVEL_INFO: Record<CoachingLevel, { label: string; detail: string }> = {
  1: {
    label: 'Level 1 · Guided Support',
    detail: 'Detailed scaffolding with sentence starters, grammar cues, and natural collocation help.',
  },
  2: {
    label: 'Level 2 · Balanced Scaffolding',
    detail: 'Flow keywords and targeted suggestions for awkward phrasing, leaving room for your own voice.',
  },
  3: {
    label: 'Level 3 · Natural Mastery',
    detail: 'Light-touch coaching focused on nuanced vocabulary, idiomatic flow, and B2+ polish.',
  },
};

export const Step1Start: React.FC<Step1StartProps> = ({
  format,
  onChangeFormat,
  coverId,
  onSelectCover,
  topics,
  selectedTopic,
  onSelectTopic,
  topicsLoading,
  onRefreshTopics,
  level,
  user,
  onSignIn,
  onStartWriting,
}) => {
  const activeCover = getCoverById(coverId);

  return (
    <div className="space-y-8">
      {/* Warm Illustrated Editorial Hero */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-blue-700">{LEVEL_INFO[level].label}</span>
              <span aria-hidden="true">·</span>
              <span>CEFR B2 University Writing</span>
              <span aria-hidden="true">·</span>
              <span>5 Sentences a Day</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
              Express your day in five natural English sentences.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Write a five-line diary, review Coach Flow’s hints and blue full corrections, and
              practice natural phrasing in your own words. {LEVEL_INFO[level].detail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartWriting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap min-h-[48px] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Start Writing</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {!user && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors min-h-[44px] cursor-pointer"
              >
                Log in with Google to sync
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-slate-100">
          <CoverImage coverId={coverId} className="w-full h-full lg:absolute lg:inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
          <div className="absolute bottom-4 left-5 right-5 text-white pointer-events-none">
            <p className="text-xs font-medium text-white/85">{activeCover.koreanTitle}</p>
            <p className="font-editorial text-lg font-semibold">{activeCover.title}</p>
          </div>
        </div>
      </section>

      {/* Cover Illustration Gallery Picker */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              1. Choose Today’s Diary Scene (오늘의 그림 고르기)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Pick an illustration that matches the mood of your diary today.
            </p>
          </div>
          <span className="text-xs font-medium text-blue-700">{activeCover.title} selected</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {DIARY_COVERS.map((item) => {
            const isSelected = item.id === coverId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCover(item.id)}
                className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <CoverImage
                    coverId={item.id}
                    className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
                  />
                  {isSelected && (
                    <span
                      aria-label="Selected scene"
                      className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="p-3 bg-white space-y-0.5">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{item.koreanTitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Format & Topic Selection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">2. Choose Writing Format</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Pick the style that fits what you want to express today.
            </p>
          </div>

          <div className="space-y-3 flex-1">
            {FORMAT_OPTIONS.map((item) => {
              const active = format === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeFormat(item.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                    <span className="text-xs text-slate-500">{item.korean}</span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">3. Select a B2 Topic</h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Choose a suggested prompt or write your own topic below.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshTopics}
              disabled={topicsLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${topicsLoading ? 'animate-spin' : ''}`} />
              <span>New Topics</span>
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {topicsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-20 rounded-xl border border-slate-200 bg-slate-50 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              topics.map((item) => {
                const fullTopic = `${item.title}: ${item.prompt}`;
                const isSelected = selectedTopic === fullTopic || selectedTopic === item.title;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onSelectTopic(fullTopic)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.prompt}
                    </p>
                  </button>
                );
              })
            )}

            <div className="pt-2 space-y-1.5">
              <label
                htmlFor="custom-topic"
                className="block text-xs font-medium text-slate-700"
              >
                Or write your own topic
              </label>
              <input
                id="custom-topic"
                type="text"
                maxLength={280}
                value={selectedTopic}
                onChange={(e) => onSelectTopic(e.target.value)}
                placeholder="e.g., How a late-night library session changed my study habits"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Privacy Notice & Start CTA */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-900">
              Privacy Notice (개인정보 보호 안내)
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Please do not include your real name, specific school name, phone number, email, or
              street address. Sensitive details are checked before sending to the AI.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartWriting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[48px] cursor-pointer"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Start Writing</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </section>
    </div>
  );
};
