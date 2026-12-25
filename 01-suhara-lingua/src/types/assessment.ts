export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type QuestionSection = 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'LISTENING';

export type TestTrack =
  | 'GENERAL'
  | 'HOSPITALITY'
  | 'INDUSTRIAL'
  | 'HEALTHCARE'
  | 'AGRICULTURE'
  | 'DRIVING'
  | 'DULSCO_L2'
  | 'DULSCO_L2_QB1'
  | 'DULSCO_L2_QB2'
  | (string & {});

export type CandidateStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'SHORTLISTED'
  | 'RETEST'
  | 'REJECTED'
  | 'TIMED_OUT';

export interface QuestionData {
  id: string;
  section: QuestionSection;
  cefrTier: CEFRLevel;
  prompt: string;
  passage?: string;
  audioScript?: string; // Spoken audio transcript for listening tests
  audioUrl?: string; // Pre-recorded MP3 asset URL for instant playback
  options: string[];
  correctAnswer: number; // 0-indexed
  explanation?: string;
  testTrack?: TestTrack;
  weight?: number; // CEFR difficulty weight
  marks?: number; // Exact exam marks (e.g. 2, 3, 4, 5, 6)
  caseStudyTitle?: string; // For Section 3 case studies
  visualId?: string; // Colored interactive SVG visual identifier (e.g. DULSCO Level 2)
  visualCaption?: string;
}

export interface DulscoWritingResponse {
  topic: string;
  text: string;
  wordCount: number;
}

export interface DulscoEvaluation {
  writingMarks: number; // 0 - 10
  oralMarks: number; // 0 - 10
  feedback?: string;
  evaluatorName?: string;
  evaluatorId?: string;
  selectionStatus?: 'SELECTED' | 'NOT_SELECTED' | 'PENDING';
  evaluatedAt?: string;
}

export interface DraftProgressRecord {
  answers: Record<string, number>;
  flagged?: Record<string, boolean>;
  currentIndex?: number;
  timeLeft?: number;
  writingTopic?: string;
  writingText?: string;
  spokenAudio?: string;
  updatedAt?: string;
}

export interface CandidateRecord {
  id: string;
  fullName: string;
  targetRole: string;
  branchName: string;
  token: string;
  phone?: string;
  testTrack: TestTrack;
  isPractice?: boolean;
  status: CandidateStatus;
  staffNotes?: string;
  createdAt: string;
  updatedAt?: string;
  attempt?: TestAttemptRecord;
  draftProgress?: DraftProgressRecord;
}

export interface CandidateAnswer {
  questionId: string;
  selectedOption: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  prompt?: string;
  section?: QuestionSection;
  cefrTier?: CEFRLevel;
  correctAnswer?: number;
  marksAwarded?: number;
  maxMarks?: number;
}

export interface TestAttemptRecord {
  id: string;
  candidateId: string;
  startedAt: string;
  submittedAt?: string;
  timeSpentSeconds: number;
  tabSwitchCount: number;
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
  totalMarks?: number;
  earnedMarks?: number;
  grammarScore: number;
  vocabularyScore: number;
  readingScore: number;
  listeningScore: number;
  cefrLevel: CEFRLevel;
  workplaceReadiness: string;
  candidateRemarks?: string;
  strengths?: string[];
  weaknesses?: string[];
  spokenAudio?: string;
  writingResponse?: DulscoWritingResponse;
  dulscoMeta?: {
    examType: 'DULSCO_L2';
    bank: 'QB1' | 'QB2';
    totalMarks: number;
    earnedMarks: number;
    passedLevel2: boolean;
  };
  answers: Record<string, CandidateAnswer>;
}
