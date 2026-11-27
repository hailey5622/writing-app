export type WritingFormat = 'free' | 'opinion' | 'experience';

export type CoachingLevel = 1 | 2 | 3;

export type AppStep = 1 | 2 | 3 | 4 | 5;

export type ActiveTab = 'write' | 'records' | 'teacher';

export interface Hint1Target {
  phrase: string;
  issueType: string;
  briefNote: string;
}

export interface Hint2Alternative {
  original: string;
  options: string[];
  explanation: string;
}

export interface Hint3Example {
  pattern: string;
  exampleSentence: string;
  note: string;
}

export interface CorrectionDetail {
  originalPhrase: string;
  correctedPhrase: string;
  issueType: string;
  explanation: string;
  koreanExplanation: string;
}

export interface CoachFeedbackPayload {
  correctedDraft: string;
  correctionDetails: CorrectionDetail[];
  praise: string;
  fix: string;
  question: string;
  koreanHelp: string;
  hint1: {
    summary: string;
    koreanSummary: string;
    targets: Hint1Target[];
  };
  hint2: {
    guidance: string;
    koreanGuidance: string;
    alternatives: Hint2Alternative[];
  };
  hint3: {
    patternExplanation: string;
    koreanExplanation: string;
    parallelExamples: Hint3Example[];
  };
  isFallback?: boolean;
}

export interface SentenceComparison {
  original: string;
  revised: string;
  note: string;
}

export interface ImprovementAnalysis {
  grammar: string;
  vocabulary: string;
  naturalExpressions: string;
  sentenceStructure: string;
  overallQuality: string;
  strengths: string;
  areasForImprovement: string;
  levelDecisionReason: string;
}

export interface RevisionAnalysisResult {
  sentenceComparisons: SentenceComparison[];
  improvementAnalysis: ImprovementAnalysis;
  nextLevel: CoachingLevel;
  modelSample: string;
  isFallback?: boolean;
}

export interface DiaryEntryRecord {
  id: string;
  uid: string;
  studentName: string;
  writingDate: string;
  format: WritingFormat;
  coverId?: string;
  topic: string;
  levelUsed: CoachingLevel;
  nextLevel: CoachingLevel;
  firstDraft: string;
  finalText: string;
  aiFeedback: {
    correctedDraft?: string;
    praise: string;
    fix: string;
    question: string;
    koreanHelp: string;
  };
  hintsUsedCount: number;
  hintsUsedStages: number[];
  koreanHelpViewed: boolean;
  sentenceComparisons: SentenceComparison[];
  improvementAnalysis: ImprovementAnalysis;
  studentReflection: string;
  modelSample: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  currentLevel: CoachingLevel;
  totalEntries: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TopicOption {
  title: string;
  prompt: string;
}
