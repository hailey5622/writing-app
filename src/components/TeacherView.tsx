import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArrowLeft, Lock, Search } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DiaryEntryRecord, WritingFormat } from '../types';

const FORMAT_LABELS: Record<WritingFormat, string> = {
  free: 'Free Diary',
  opinion: 'Opinion Writing',
  experience: 'Experience Diary',
};

export const TeacherView: React.FC = () => {
  const [entries, setEntries] = useState<DiaryEntryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | WritingFormat>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'diaryEntries'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: DiaryEntryRecord[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as DiaryEntryRecord);
        });
        setEntries(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'diaryEntries');
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (formatFilter !== 'all' && entry.format !== formatFilter) return false;
      if (!q) return true;
      return (
        entry.studentName.toLowerCase().includes(q) ||
        entry.topic.toLowerCase().includes(q) ||
        entry.writingDate.includes(q)
      );
    });
  }, [entries, searchQuery, formatFilter]);

  const stats = useMemo(() => {
    const uniqueStudents = new Set(entries.map((e) => e.uid)).size;
    const avgHints =
      entries.length > 0
        ? (entries.reduce((sum, e) => sum + (e.hintsUsedCount || 0), 0) / entries.length).toFixed(1)
        : '0.0';
    return {
      totalEntries: entries.length,
      uniqueStudents,
      avgHints,
    };
  }, [entries]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId]
  );

  if (selectedEntry) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Student Records</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-only Teacher View</span>
          </span>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span className="font-semibold text-slate-900">{selectedEntry.studentName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{selectedEntry.writingDate}</span>
            <span aria-hidden="true">·</span>
            <span>{FORMAT_LABELS[selectedEntry.format]}</span>
            <span aria-hidden="true">·</span>
            <span>Level {selectedEntry.levelUsed} → {selectedEntry.nextLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedEntry.hintsUsedCount} hints used</span>
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            {selectedEntry.topic}
          </h1>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-slate-700">First Draft</h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-wrap">
              {selectedEntry.firstDraft}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-blue-700">Final Revised Text</h2>
            <p className="text-sm sm:text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
              {selectedEntry.finalText}
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">AI Feedback & Student Note</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500">Coach Flow Praise & Focus</p>
              <p className="mt-1 text-slate-700 leading-relaxed">
                {selectedEntry.aiFeedback.praise} {selectedEntry.aiFeedback.fix}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Student Reflection</p>
              <p className="mt-1 text-slate-700 leading-relaxed">
                {selectedEntry.studentReflection || 'No reflection note entered.'}
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            Teacher View
          </h1>
          <p className="text-sm text-slate-600">
            Read-only overview of all students’ saved FIVE ALIVE learning records.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Lock className="w-3.5 h-3.5" />
          <span>Read-only access</span>
        </span>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Total Saved Diaries</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.totalEntries}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Active Students</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.uniqueStudents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Average Hints Used</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.avgHints} / 3
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name, topic, or date..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          {(['all', 'free', 'opinion', 'experience'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFormatFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] cursor-pointer ${
                formatFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'All' : FORMAT_LABELS[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Read-Only Student Records Table / Cards */}
      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
          No matching student records found.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Topic</th>
                  <th className="py-3.5 px-4">Level</th>
                  <th className="py-3.5 px-4">Hints</th>
                  <th className="py-3.5 px-4 text-right">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {entry.studentName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {entry.writingDate}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate">
                      {entry.topic}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      Level {entry.levelUsed}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {entry.hintsUsedCount} / 3
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        View read-only →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
