import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { MyRecordsView } from './components/MyRecordsView';
import { Step1Start } from './components/Step1Start';
import { Step2Write } from './components/Step2Write';
import { Step3Feedback } from './components/Step3Feedback';
import { Step4Rewrite } from './components/Step4Rewrite';
import { Step5CompareFinish } from './components/Step5CompareFinish';
import { StepProgressBar } from './components/StepProgressBar';
import { TeacherView } from './components/TeacherView';
import { TopBar } from './components/TopBar';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  TEACHER_EMAIL,
} from './firebase';
import { type DiaryCoverId } from './constants/covers';
import type {
  ActiveTab,
  AppStep,
  CoachFeedbackPayload,
  CoachingLevel,
  RevisionAnalysisResult,
  TopicOption,
  UserProfile,
  WritingFormat,
} from './types';
import { detectSensitiveInfo } from './utils/privacyCheck';
import {
  getUnsyncedLocalRecords,
  markLocalRecordSynced,
  saveLocalRecord,
} from './utils/recordsStorage';

const DEFAULT_TOPICS: Record<WritingFormat, TopicOption[]> = {
  free: [
    {
      title: 'My Evening Study Routine',
      prompt: 'Describe how your day unfolded today, what drained or energized you, and one honest thought before sleep.',
    },
    {
      title: 'Balancing Deadlines and Rest',
      prompt: 'Write about how you are managing coursework, friendships, and personal rest this week.',
    },
    {
      title: 'A Quiet Moment on Campus',
      prompt: 'Capture a small everyday moment you noticed today and why it felt meaningful.',
    },
  ],
  opinion: [
    {
      title: 'AI Tools in University Courses',
      prompt: 'Should university courses encourage or restrict AI writing assistants? Share your stance and two reasons.',
    },
    {
      title: 'Digital Detox on Campus',
      prompt: 'Do smartphones help university students stay connected or make campus life more isolating?',
    },
    {
      title: 'Part-Time Jobs During the Semester',
      prompt: 'Is working a part-time job during the semester worth the trade-off with study time and rest?',
    },
  ],
  experience: [
    {
      title: 'A Presentation That Taught Me Something',
      prompt: 'Write about a class presentation or group project that turned out differently from what you expected.',
    },
    {
      title: 'An Unexpected Conversation',
      prompt: 'Describe a memorable conversation with a friend or mentor this week and what stayed with you.',
    },
    {
      title: 'Stepping Out of My Comfort Zone',
      prompt: 'Reflect on a small risk you took recently and how it changed your perspective.',
    },
  ],
};

function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('write');
  const [currentStep, setCurrentStep] = useState<AppStep>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<AppStep>(1);

  const [level, setLevel] = useState<CoachingLevel>(2);
  const [format, setFormat] = useState<WritingFormat>('free');
  const [coverId, setCoverId] = useState<DiaryCoverId>(() => {
    try {
      const saved = localStorage.getItem('five_alive_cover');
      if (
        saved === 'campus_cafe' ||
        saved === 'library_dusk' ||
        saved === 'spring_walk' ||
        saved === 'night_desk'
      ) {
        return saved;
      }
    } catch {
      // Ignore
    }
    return 'campus_cafe';
  });
  const [topics, setTopics] = useState<TopicOption[]>(DEFAULT_TOPICS.free);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>(
    `${DEFAULT_TOPICS.free[0].title}: ${DEFAULT_TOPICS.free[0].prompt}`
  );

  const [draft, setDraft] = useState<string>(() => {
    try {
      return localStorage.getItem('five_alive_draft') || '';
    } catch {
      return '';
    }
  });
  const [revisedText, setRevisedText] = useState<string>(() => {
    try {
      return localStorage.getItem('five_alive_rewrite') || '';
    } catch {
      return '';
    }
  });

  const [privacyBlocked, setPrivacyBlocked] = useState(false);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<CoachFeedbackPayload | null>(null);

  const [unlockedHints, setUnlockedHints] = useState<number[]>([]);
  const [fullCorrectionRevealed, setFullCorrectionRevealed] = useState(false);
  const [lastSubmittedDraft, setLastSubmittedDraft] = useState('');
  const [showKoreanHelp, setShowKoreanHelp] = useState(false);
  const [koreanHelpViewed, setKoreanHelpViewed] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<RevisionAnalysisResult | null>(null);

  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isTeacher = Boolean(
    user && user.email === TEACHER_EMAIL && user.emailVerified === true
  );

  // Sync draft backups safely
  useEffect(() => {
    try {
      localStorage.setItem('five_alive_draft', draft);
    } catch {
      // Ignore storage quota issues
    }
  }, [draft]);

  useEffect(() => {
    try {
      localStorage.setItem('five_alive_rewrite', revisedText);
    } catch {
      // Ignore storage quota issues
    }
  }, [revisedText]);

  useEffect(() => {
    try {
      localStorage.setItem('five_alive_cover', coverId);
    } catch {
      // Ignore
    }
  }, [coverId]);

  // Auth state, user profile bootstrap, & auto-sync any offline/guest records
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (!firebaseUser) {
        setUserProfile(null);
        return;
      }

      const profilePath = `users/${firebaseUser.uid}`;
      const profileRef = doc(db, 'users', firebaseUser.uid);
      const safeName = (firebaseUser.displayName || 'Student').slice(0, 100);
      let currentTotal = 0;

      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setUserProfile(data);
          currentTotal = data.totalEntries || 0;
          if (data.currentLevel === 1 || data.currentLevel === 2 || data.currentLevel === 3) {
            setLevel(data.currentLevel);
          }
        } else {
          const newProfile = {
            uid: firebaseUser.uid,
            displayName: safeName,
            currentLevel: 2 as CoachingLevel,
            totalEntries: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, newProfile);
          setUserProfile({ ...newProfile });
          setLevel(2);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }

      // Upload any unsynced locally saved entries to Firestore
      const unsynced = getUnsyncedLocalRecords(firebaseUser.uid);
      if (unsynced.length > 0) {
        let syncedCount = 0;
        for (const item of unsynced) {
          const entryPath = `diaryEntries/${item.id}`;
          try {
            const cloudPayload = {
              id: item.id,
              uid: firebaseUser.uid,
              studentName: safeName,
              writingDate: item.writingDate,
              format: item.format,
              coverId: item.coverId || 'campus_cafe',
              topic: item.topic.slice(0, 300),
              levelUsed: item.levelUsed,
              nextLevel: item.nextLevel,
              firstDraft: item.firstDraft.slice(0, 4000),
              finalText: item.finalText.slice(0, 4000),
              aiFeedback: item.aiFeedback,
              hintsUsedCount: item.hintsUsedCount,
              hintsUsedStages: (item.hintsUsedStages || []).slice(0, 3),
              koreanHelpViewed: Boolean(item.koreanHelpViewed),
              sentenceComparisons: (item.sentenceComparisons || []).slice(0, 15),
              improvementAnalysis: item.improvementAnalysis,
              studentReflection: (item.studentReflection || '').slice(0, 2000),
              modelSample: (item.modelSample || '').slice(0, 3000),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(doc(db, 'diaryEntries', item.id), cloudPayload);
            markLocalRecordSynced(item.id, firebaseUser.uid, safeName);
            syncedCount++;
          } catch (syncErr) {
            console.error(`Failed syncing local entry ${entryPath}:`, syncErr);
          }
        }
        if (syncedCount > 0) {
          try {
            await updateDoc(profileRef, {
              totalEntries: currentTotal + syncedCount,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking
          }
        }
      }
    });

    return () => unsubscribe();
  }, []);

  async function readJsonSafely<T extends { error?: string }>(res: Response): Promise<T> {
    const raw = await res.text();
    try {
      return (raw ? JSON.parse(raw) : {}) as T;
    } catch {
      return {
        error: `Coach Flow API returned an unexpected response (HTTP ${res.status}).`,
      } as T;
    }
  }

  const fetchTopics = useCallback(
    async (targetFormat: WritingFormat, targetLevel: CoachingLevel) => {
      setTopicsLoading(true);
      try {
        const res = await fetch('/api/topics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ format: targetFormat, level: targetLevel }),
        });
        const data = await readJsonSafely<{
          topics?: TopicOption[];
          error?: string;
        }>(res);
        if (!res.ok) throw new Error(data.error || 'Failed to fetch topics');
        if (Array.isArray(data.topics) && data.topics.length > 0) {
          setTopics(data.topics);
          setSelectedTopic(`${data.topics[0].title}: ${data.topics[0].prompt}`);
        } else {
          setTopics(DEFAULT_TOPICS[targetFormat]);
          setSelectedTopic(
            `${DEFAULT_TOPICS[targetFormat][0].title}: ${DEFAULT_TOPICS[targetFormat][0].prompt}`
          );
        }
      } catch {
        setTopics(DEFAULT_TOPICS[targetFormat]);
        setSelectedTopic(
          `${DEFAULT_TOPICS[targetFormat][0].title}: ${DEFAULT_TOPICS[targetFormat][0].prompt}`
        );
      } finally {
        setTopicsLoading(false);
      }
    },
    []
  );

  const handleChangeFormat = (newFormat: WritingFormat) => {
    setFormat(newFormat);
    setTopics(DEFAULT_TOPICS[newFormat]);
    setSelectedTopic(
      `${DEFAULT_TOPICS[newFormat][0].title}: ${DEFAULT_TOPICS[newFormat][0].prompt}`
    );
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google sign-in cancelled or failed:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      if (activeTab === 'teacher') {
        setActiveTab('write');
      }
    } catch (error) {
      console.error('Sign-out failed:', error);
    }
  };

  const goToStep = (step: AppStep) => {
    setCurrentStep(step);
    setMaxReachedStep((prev) => (step > prev ? step : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitDraft = async () => {
    setFeedbackError(null);
    const privacy = detectSensitiveInfo(draft);
    if (privacy.hasPII) {
      setPrivacyBlocked(true);
      return;
    }

    setLoadingFeedback(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft,
          format,
          topic: selectedTopic,
          level,
        }),
      });
      const data = await readJsonSafely<CoachFeedbackPayload & { error?: string }>(res);
      if (!res.ok) {
        setFeedbackError(data.error || 'Could not retrieve Coach Flow feedback.');
        return;
      }
      setFeedback(data as CoachFeedbackPayload);
      setUnlockedHints([]);
      setFullCorrectionRevealed(false);
      setShowKoreanHelp(false);
      setKoreanHelpViewed(false);
      if (draft.trim() !== lastSubmittedDraft) {
        setRevisedText('');
        setAnalysis(null);
        setMaxReachedStep(3);
      }
      setLastSubmittedDraft(draft.trim());
      goToStep(3);
    } catch {
      setFeedbackError('Connection issue while contacting Coach Flow. Please try again.');
    } finally {
      setLoadingFeedback(false);
    }
  };

  const handleUnlockHint = (stage: 1 | 2 | 3) => {
    setUnlockedHints((prev) => (prev.includes(stage) ? prev : [...prev, stage].sort()));
  };

  const handleToggleKoreanHelp = () => {
    setShowKoreanHelp((prev) => {
      const next = !prev;
      if (next) setKoreanHelpViewed(true);
      return next;
    });
  };

  const handleFinishCompare = async () => {
    setAnalyzeError(null);
    const privacy = detectSensitiveInfo(revisedText);
    if (privacy.hasPII) {
      setPrivacyBlocked(true);
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstDraft: draft,
          finalText: revisedText,
          format,
          topic: selectedTopic,
          currentLevel: level,
          hintsUsedCount: unlockedHints.length,
        }),
      });
      const data = await readJsonSafely<RevisionAnalysisResult & { error?: string }>(res);
      if (!res.ok) {
        setAnalyzeError(data.error || 'Could not compare your revisions.');
        return;
      }
      setAnalysis(data as RevisionAnalysisResult);
      goToStep(5);
    } catch {
      setAnalyzeError('Connection issue while analyzing your revision. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveDiary = async () => {
    if (!feedback || !analysis) return;
    setSaving(true);
    setSaveError(null);

    const safeId = `entry_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const entryPath = `diaryEntries/${safeId}`;
    const ownerUid = user?.uid || 'guest';
    const studentName = (user?.displayName || 'Student').slice(0, 100);

    const sanitizedComparisons = (analysis.sentenceComparisons || []).slice(0, 15).map((item) => ({
      original: String(item.original || '').slice(0, 1000),
      revised: String(item.revised || '').slice(0, 1000),
      note: String(item.note || '').slice(0, 1000),
    }));

    const basePayload = {
      id: safeId,
      uid: ownerUid,
      studentName,
      writingDate: todayDateString(),
      format,
      coverId,
      topic: (selectedTopic || 'Daily Five-Sentence Diary').slice(0, 300),
      levelUsed: level,
      nextLevel: analysis.nextLevel,
      firstDraft: draft.trim().slice(0, 4000),
      finalText: revisedText.trim().slice(0, 4000),
      aiFeedback: {
        correctedDraft: String(feedback.correctedDraft || '').slice(0, 4000),
        praise: String(feedback.praise || '').slice(0, 1500),
        fix: String(feedback.fix || '').slice(0, 2500),
        question: String(feedback.question || '').slice(0, 1000),
        koreanHelp: String(feedback.koreanHelp || '').slice(0, 3000),
      },
      hintsUsedCount: unlockedHints.length,
      hintsUsedStages: unlockedHints.slice(0, 3),
      koreanHelpViewed,
      sentenceComparisons: sanitizedComparisons,
      improvementAnalysis: {
        grammar: String(analysis.improvementAnalysis.grammar || '').slice(0, 1000),
        vocabulary: String(analysis.improvementAnalysis.vocabulary || '').slice(0, 1000),
        naturalExpressions: String(
          analysis.improvementAnalysis.naturalExpressions || ''
        ).slice(0, 1000),
        sentenceStructure: String(
          analysis.improvementAnalysis.sentenceStructure || ''
        ).slice(0, 1000),
        overallQuality: String(analysis.improvementAnalysis.overallQuality || '').slice(0, 1200),
        strengths: String(analysis.improvementAnalysis.strengths || '').slice(0, 1000),
        areasForImprovement: String(
          analysis.improvementAnalysis.areasForImprovement || ''
        ).slice(0, 1000),
        levelDecisionReason: String(
          analysis.improvementAnalysis.levelDecisionReason || ''
        ).slice(0, 1000),
      },
      studentReflection: reflection.trim().slice(0, 2000),
      modelSample: String(analysis.modelSample || '').slice(0, 3000),
    };

    // Always persist locally immediately so records never disappear on reloads/updates
    saveLocalRecord({
      ...basePayload,
      syncedToCloud: false,
      savedAtMs: Date.now(),
    });

    if (user) {
      try {
        await setDoc(doc(db, 'diaryEntries', safeId), {
          ...basePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        markLocalRecordSynced(safeId, user.uid, studentName);

        const nextCount = (userProfile?.totalEntries || 0) + 1;
        const userRef = doc(db, 'users', user.uid);
        if (userProfile) {
          await updateDoc(userRef, {
            displayName: studentName,
            currentLevel: analysis.nextLevel,
            totalEntries: nextCount,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: studentName,
            currentLevel: analysis.nextLevel,
            totalEntries: nextCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        setUserProfile((prev) =>
          prev
            ? { ...prev, currentLevel: analysis.nextLevel, totalEntries: nextCount }
            : null
        );
      } catch (error) {
        console.error(`Cloud sync error for ${entryPath}:`, error);
        setSaveError(
          'Saved locally in My Records. Cloud sync will retry automatically when you reconnect.'
        );
      }
    }

    setLevel(analysis.nextLevel);
    setSavedEntryId(safeId);
    try {
      localStorage.removeItem('five_alive_draft');
      localStorage.removeItem('five_alive_rewrite');
    } catch {
      // Ignore
    }
    setSaving(false);
  };

  const handleWriteAnother = () => {
    setDraft('');
    setRevisedText('');
    setFeedback(null);
    setAnalysis(null);
    setReflection('');
    setUnlockedHints([]);
    setFullCorrectionRevealed(false);
    setLastSubmittedDraft('');
    setShowKoreanHelp(false);
    setKoreanHelpViewed(false);
    setSavedEntryId(null);
    setSaveError(null);
    setPrivacyBlocked(false);
    setCurrentStep(1);
    setMaxReachedStep(1);
    setActiveTab('write');
    try {
      localStorage.removeItem('five_alive_draft');
      localStorage.removeItem('five_alive_rewrite');
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onGoHome={() => {
          setActiveTab('write');
          setCurrentStep(1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        isTeacher={isTeacher}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {activeTab === 'write' && (
        <StepProgressBar
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          level={level}
          onNavigateStep={goToStep}
        />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'write' && (
          <>
            {currentStep === 1 && (
              <Step1Start
                format={format}
                onChangeFormat={handleChangeFormat}
                coverId={coverId}
                onSelectCover={setCoverId}
                topics={topics}
                selectedTopic={selectedTopic}
                onSelectTopic={setSelectedTopic}
                topicsLoading={topicsLoading}
                onRefreshTopics={() => fetchTopics(format, level)}
                level={level}
                user={user}
                onSignIn={handleSignIn}
                onStartWriting={() => goToStep(2)}
              />
            )}

            {currentStep === 2 && (
              <Step2Write
                format={format}
                coverId={coverId}
                topic={selectedTopic}
                level={level}
                draft={draft}
                onChangeDraft={(newText) => {
                  setDraft(newText);
                  if (feedback && newText.trim() !== lastSubmittedDraft) {
                    setFeedback(null);
                    setAnalysis(null);
                    setFullCorrectionRevealed(false);
                    setUnlockedHints([]);
                    setMaxReachedStep(2);
                  }
                }}
                privacyBlocked={privacyBlocked}
                onClearPrivacyBlocked={() => setPrivacyBlocked(false)}
                loadingFeedback={loadingFeedback}
                errorMessage={feedbackError}
                onBack={() => goToStep(1)}
                onSubmitDraft={handleSubmitDraft}
              />
            )}

            {currentStep === 3 && feedback && (
              <Step3Feedback
                draft={draft}
                feedback={feedback}
                unlockedHints={unlockedHints}
                onUnlockHint={handleUnlockHint}
                fullCorrectionRevealed={fullCorrectionRevealed}
                onRevealFullCorrection={() => setFullCorrectionRevealed(true)}
                showKoreanHelp={showKoreanHelp}
                onToggleKoreanHelp={handleToggleKoreanHelp}
                onBack={() => goToStep(2)}
                onNext={() => goToStep(4)}
              />
            )}

            {currentStep === 4 && feedback && (
              <Step4Rewrite
                firstDraft={draft}
                revisedText={revisedText}
                onChangeRevisedText={setRevisedText}
                feedback={feedback}
                showKoreanHelp={showKoreanHelp}
                onToggleKoreanHelp={handleToggleKoreanHelp}
                privacyBlocked={privacyBlocked}
                onClearPrivacyBlocked={() => setPrivacyBlocked(false)}
                analyzing={analyzing}
                errorMessage={analyzeError}
                onBack={() => goToStep(3)}
                onFinishCompare={handleFinishCompare}
              />
            )}

            {currentStep === 5 && analysis && (
              <Step5CompareFinish
                format={format}
                coverId={coverId}
                topic={selectedTopic}
                levelUsed={level}
                firstDraft={draft}
                finalText={revisedText}
                unlockedHints={unlockedHints}
                koreanHelpViewed={koreanHelpViewed}
                analysis={analysis}
                reflection={reflection}
                onChangeReflection={setReflection}
                user={user}
                saving={saving}
                savedEntryId={savedEntryId}
                saveError={saveError}
                onSignIn={handleSignIn}
                onSaveDiary={handleSaveDiary}
                onWriteAnother={handleWriteAnother}
                onViewRecords={() => setActiveTab('records')}
                onBack={() => goToStep(4)}
              />
            )}
          </>
        )}

        {activeTab === 'records' && (
          <MyRecordsView
            user={user}
            onSignIn={handleSignIn}
            onStartNewDiary={handleWriteAnother}
          />
        )}

        {activeTab === 'teacher' && isTeacher && <TeacherView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>FIVE ALIVE · CEFR B2 Five-Sentence Daily English Diary</span>
          <span>Coach Flow provides AI writing suggestions; always review and revise in your own voice.</span>
        </div>
      </footer>
    </div>
  );
}
