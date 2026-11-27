import React, { useEffect, useMemo, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ArrowLeft, BookOpen, Cloud, LogIn, PenLine, Save } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DiaryEntryRecord, WritingFormat } from '../types';
import {
  loadLocalRecords,
  saveLocalRecord,
  updateLocalReflection,
  type LocalDiaryEntry,
} from '../utils/recordsStorage';
import { computeWordDiff } from '../utils/textDiff';
import { CoverImage } from './CoverImage';

interface MyRecordsViewProps {
  user: User | null;
  onSignIn: () => void;
  onStartNewDiary: () => void;
}

const FORMAT_LABELS: Record<WritingFormat, string> = {
  free: 'Free Diary',
  opinion: 'Opinion Writing',
  experience: 'Experience Diary',
};

function getTimestampMillis(ts: unknown, savedAtMs?: number): number {
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return savedAtMs ?? 0;
}

export const MyRecordsView: React.FC<MyRecordsViewProps> = ({
  user,
  onSignIn,
  onStartNewDiary,
}) => {
  const [cloudEntries, setCloudEntries] = useState<DiaryEntryRecord[]>([]);
  const [localEntries, setLocalEntries] = useState<LocalDiaryEntry[]>(() =>
    loadLocalRecords(user?.uid)
  );
  const [loading, setLoading] = useState(false);
  const [formatFilter, setFormatFilter] = useState<'all' | WritingFormat>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);

  // Always refresh local persistent records on mount / user change
  useEffect(() => {
    setLocalEntries(loadLocalRecords(user?.uid));
  }, [user]);

  useEffect(() => {
    if (!user) {
      setCloudEntries([]);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'diaryEntries'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: DiaryEntryRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as DiaryEntryRecord;
          loaded.push(data);
          // Mirror cloud records locally so they remain available across updates/offline
          saveLocalRecord({ ...data, syncedToCloud: true });
        });
        setCloudEntries(loaded);
        setLocalEntries(loadLocalRecords(user.uid));
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'diaryEntries');
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Merge cloud + local records cleanly without duplicates
  const entries = useMemo(() => {
    const byId = new Map<string, LocalDiaryEntry>();
    for (const item of localEntries) {
      byId.set(item.id, item);
    }
    for (const item of cloudEntries) {
      byId.set(item.id, { ...item, syncedToCloud: true });
    }
    const merged = Array.from(byId.values());
    merged.sort((a, b) => {
      const diff =
        getTimestampMillis(b.createdAt, b.savedAtMs) -
        getTimestampMillis(a.createdAt, a.savedAtMs);
      if (diff !== 0) return diff;
      return b.writingDate.localeCompare(a.writingDate);
    });
    return merged;
  }, [cloudEntries, localEntries]);

  const filteredEntries = useMemo(() => {
    if (formatFilter === 'all') return entries;
    return entries.filter((e) => e.format === formatFilter);
  }, [entries, formatFilter]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId]
  );

  useEffect(() => {
    if (selectedEntry) {
      setEditingNote(selectedEntry.studentReflection || '');
      setNoteSavedMsg(false);
    }
  }, [selectedEntry]);

  const handleSaveReflection = async () => {
    if (!selectedEntry) return;
    setSavingNote(true);
    setNoteSavedMsg(false);

    const trimmedNote = editingNote.slice(0, 2000);
    updateLocalReflection(selectedEntry.id, trimmedNote);
    setLocalEntries(loadLocalRecords(user?.uid));

    if (user && selectedEntry.syncedToCloud) {
      const path = `diaryEntries/${selectedEntry.id}`;
      try {
        await updateDoc(doc(db, 'diaryEntries', selectedEntry.id), {
          studentReflection: trimmedNote,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    setNoteSavedMsg(true);
    setSavingNote(false);
  };

  if (selectedEntry) {
    const diffTokens = computeWordDiff(selectedEntry.firstDraft, selectedEntry.finalText);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Records</span>
          </button>
          <span className="text-xs text-slate-500 tabular-nums font-mono">
            {selectedEntry.writingDate} · Level {selectedEntry.levelUsed} → {selectedEntry.nextLevel}
          </span>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="relative h-40 sm:h-48 w-full bg-slate-100">
            <CoverImage coverId={selectedEntry.coverId} className="w-full h-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
            <div className="absolute bottom-4 left-6 right-6 text-white space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
                <span className="font-semibold">{FORMAT_LABELS[selectedEntry.format]}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{selectedEntry.hintsUsedCount} hints used</span>
                <span aria-hidden="true">·</span>
                <span>{selectedEntry.koreanHelpViewed ? 'Korean help viewed' : 'English only'}</span>
              </div>
              <h1 className="font-editorial text-xl sm:text-2xl font-semibold text-white">
                {selectedEntry.topic}
              </h1>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-rose-200 rounded-2xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-rose-700">Before · Original Draft</h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-wrap">
              {diffTokens.map((token, idx) =>
                token.type === 'added' ? null : token.type === 'removed' ? (
                  <del key={idx} className="bg-rose-100 text-rose-900 px-1 rounded mx-0.5">
                    {token.value}
                  </del>
                ) : (
                  <span key={idx}> {token.value} </span>
                )
              )}
            </p>
          </div>
          <div className="bg-white border border-blue-200 rounded-2xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-blue-700">After · Improved Diary</h2>
            <p className="text-sm sm:text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
              {diffTokens.map((token, idx) =>
                token.type === 'removed' ? null : token.type === 'added' ? (
                  <span
                    key={idx}
                    className="bg-blue-100 text-blue-900 font-semibold px-1 rounded mx-0.5 underline decoration-blue-500"
                  >
                    {token.value}
                  </span>
                ) : (
                  <span key={idx}> {token.value} </span>
                )
              )}
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">Combined Change Track</h2>
          <p className="text-sm leading-relaxed">
            {diffTokens.map((token, idx) =>
              token.type === 'removed' ? (
                <del key={idx} className="bg-rose-100 text-rose-900 px-1 rounded mx-0.5">
                  {token.value}
                </del>
              ) : token.type === 'added' ? (
                <ins
                  key={idx}
                  className="bg-blue-100 text-blue-900 font-semibold px-1 rounded mx-0.5 no-underline border-b-2 border-blue-500"
                >
                  {token.value}
                </ins>
              ) : (
                <span key={idx}> {token.value} </span>
              )
            )}
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Coach Flow Feedback & Improvement Summary
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-700">Praise</p>
              <p className="text-slate-700">{selectedEntry.aiFeedback.praise}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-blue-700">Focus</p>
              <p className="text-slate-700">{selectedEntry.aiFeedback.fix}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500">Strengths</p>
              <p className="text-slate-700">{selectedEntry.improvementAnalysis.strengths}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500">Next Level Reason</p>
              <p className="text-slate-700">
                {selectedEntry.improvementAnalysis.levelDecisionReason}
              </p>
            </div>
          </div>

          {selectedEntry.modelSample && (
            <div className="pt-3 border-t border-slate-100 space-y-1">
              <p className="text-xs font-semibold text-slate-500">B2 Model Paragraph</p>
              <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 rounded-xl p-4">
                {selectedEntry.modelSample}
              </p>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <label htmlFor="edit-reflection" className="block text-sm font-semibold text-slate-900">
            What I Changed & Learned
          </label>
          <textarea
            id="edit-reflection"
            rows={3}
            maxLength={1900}
            value={editingNote}
            onChange={(e) => setEditingNote(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveReflection}
              disabled={savingNote}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 min-h-[40px] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingNote ? 'Saving...' : 'Update Note'}</span>
            </button>
            {noteSavedMsg && <span className="text-xs text-emerald-700 font-medium">Saved!</span>}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            My Records
          </h1>
          <p className="text-sm text-slate-600">
            All saved diaries stay preserved locally and sync automatically to your Google account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sync with Google</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNewDiary}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
          >
            <PenLine className="w-4 h-4" />
            <span>Write New Diary</span>
          </button>
        </div>
      </div>

      {/* Format Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
        {(['all', 'free', 'opinion', 'experience'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFormatFilter(tab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
              formatFilter === tab
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'all' ? 'All Entries' : FORMAT_LABELS[tab]}
          </button>
        ))}
      </div>

      {/* Entry List */}
      {loading && entries.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-blue-600 mx-auto" />
          <p className="text-base font-semibold text-slate-900">No saved diaries yet</p>
          <p className="text-sm text-slate-600">
            Complete a five-sentence diary and click Save Diary to see your progress here.
          </p>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {filteredEntries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedId(entry.id)}
              className="w-full text-left p-4 sm:p-5 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center gap-4 cursor-pointer"
            >
              <div className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <CoverImage coverId={entry.coverId} className="w-full h-full" />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="font-mono text-slate-700">{entry.writingDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-700">{FORMAT_LABELS[entry.format]}</span>
                    <span aria-hidden="true">·</span>
                    <span>Level {entry.levelUsed}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.hintsUsedCount} hints used</span>
                    {entry.syncedToCloud && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Cloud className="w-3 h-3" />
                          <span>Synced</span>
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-xs font-medium text-blue-700 shrink-0">Open entry →</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 truncate">{entry.topic}</h2>
                <p className="text-sm text-slate-600 line-clamp-2">{entry.finalText}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
