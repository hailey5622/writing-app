import React from 'react';
import { Check } from 'lucide-react';
import type { AppStep, CoachingLevel } from '../types';

interface StepProgressBarProps {
  currentStep: AppStep;
  maxReachedStep: AppStep;
  level: CoachingLevel;
  onNavigateStep: (step: AppStep) => void;
}

const STEPS: Array<{ step: AppStep; label: string; shortLabel: string }> = [
  { step: 1, label: 'Start', shortLabel: 'Start' },
  { step: 2, label: 'Write', shortLabel: 'Write' },
  { step: 3, label: 'AI Feedback', shortLabel: 'Feedback' },
  { step: 4, label: 'Rewrite', shortLabel: 'Rewrite' },
  { step: 5, label: 'Compare & Finish', shortLabel: 'Finish' },
];

export const StepProgressBar: React.FC<StepProgressBarProps> = ({
  currentStep,
  maxReachedStep,
  level,
  onNavigateStep,
}) => {
  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <ol className="flex items-center justify-between sm:justify-start gap-1 sm:gap-2 overflow-x-auto">
          {STEPS.map((item, idx) => {
            const isCurrent = item.step === currentStep;
            const isCompleted = item.step < currentStep;
            const isReachable = item.step <= maxReachedStep;

            return (
              <React.Fragment key={item.step}>
                <li className="shrink-0">
                  <button
                    type="button"
                    disabled={!isReachable}
                    onClick={() => isReachable && onNavigateStep(item.step)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                      isCurrent
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : isCompleted
                          ? 'text-slate-700 hover:bg-slate-100 cursor-pointer'
                          : isReachable
                            ? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
                            : 'text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] tabular-nums font-mono ${
                        isCurrent
                          ? 'bg-blue-600 text-white'
                          : isCompleted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3 h-3" /> : item.step}
                    </span>
                    <span className="hidden md:inline">{item.label}</span>
                    <span className="md:hidden">{item.shortLabel}</span>
                  </button>
                </li>
                {idx < STEPS.length - 1 && (
                  <li aria-hidden="true" className="text-slate-300 text-xs select-none shrink-0">
                    /
                  </li>
                )}
              </React.Fragment>
            );
          })}
        </ol>

        <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums shrink-0">
          <span className="font-medium text-slate-700">Step {currentStep} of 5</span>
          <span aria-hidden="true">·</span>
          <span>Level {level}</span>
          <span aria-hidden="true">·</span>
          <span>CEFR B2</span>
        </div>
      </div>
    </div>
  );
};
