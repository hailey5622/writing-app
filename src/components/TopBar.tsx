import React from 'react';
import { type User } from 'firebase/auth';
import { Home, LogIn, LogOut } from 'lucide-react';
import type { ActiveTab } from '../types';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onGoHome: () => void;
  user: User | null;
  isTeacher: boolean;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onGoHome,
  user,
  isTeacher,
  authLoading,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-editorial text-lg sm:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer"
        >
          FIVE ALIVE
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onSelectTab('write')}
            className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'write'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Write Diary
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('records')}
            className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'records'
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            My Records
          </button>
          {isTeacher && (
            <button
              type="button"
              onClick={() => onSelectTab('teacher')}
              className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'teacher'
                  ? 'border-blue-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Teacher View
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action / Home & Account */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Go to Start screen"
            title="Start screen"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>

          {authLoading ? (
            <span className="text-xs text-slate-400 whitespace-nowrap">Loading...</span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.displayName || user.email}`}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <span className="max-w-[96px] sm:max-w-[140px] truncate">
                {user.displayName || 'Account'}
              </span>
              <LogOut className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Log in with Google</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
