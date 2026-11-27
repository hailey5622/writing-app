import type { DiaryEntryRecord } from '../types';

const STORAGE_KEY = 'five_alive_saved_records_v1';

export interface LocalDiaryEntry extends DiaryEntryRecord {
  syncedToCloud?: boolean;
  savedAtMs?: number;
}

function readAllRaw(): LocalDiaryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalDiaryEntry[]) : [];
  } catch {
    return [];
  }
}

function writeAllRaw(records: LocalDiaryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to persist local records backup:', err);
  }
}

export function loadLocalRecords(currentUid?: string | null): LocalDiaryEntry[] {
  const all = readAllRaw();
  if (!currentUid) {
    return all.filter((r) => r.uid === 'guest' || !r.uid);
  }
  return all.filter((r) => r.uid === currentUid || r.uid === 'guest');
}

export function saveLocalRecord(entry: LocalDiaryEntry): void {
  const all = readAllRaw();
  const idx = all.findIndex((item) => item.id === entry.id);
  const recordWithTime: LocalDiaryEntry = {
    ...entry,
    savedAtMs: entry.savedAtMs ?? Date.now(),
  };
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...recordWithTime };
  } else {
    all.unshift(recordWithTime);
  }
  writeAllRaw(all);
}

export function updateLocalReflection(entryId: string, studentReflection: string): void {
  const all = readAllRaw();
  const idx = all.findIndex((item) => item.id === entryId);
  if (idx >= 0) {
    all[idx] = {
      ...all[idx],
      studentReflection,
      savedAtMs: all[idx].savedAtMs ?? Date.now(),
    };
    writeAllRaw(all);
  }
}

export function getUnsyncedLocalRecords(currentUid: string): LocalDiaryEntry[] {
  const all = readAllRaw();
  return all.filter(
    (r) => r.syncedToCloud !== true && (r.uid === 'guest' || r.uid === currentUid)
  );
}

export function markLocalRecordSynced(entryId: string, uid: string, studentName: string): void {
  const all = readAllRaw();
  const idx = all.findIndex((item) => item.id === entryId);
  if (idx >= 0) {
    all[idx] = {
      ...all[idx],
      uid,
      studentName,
      syncedToCloud: true,
    };
    writeAllRaw(all);
  }
}
