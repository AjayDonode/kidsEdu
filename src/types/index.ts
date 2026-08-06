// TypeScript interfaces for KidsEdu state management

export interface ParentUser {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  isTeacher?: boolean;
}

export interface QuestionAttempt {
  questionId: string;
  subject: 'math' | 'reading';
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  isCorrect: boolean;
  timeTakenSec: number;
  hintsUsed: number;
  timestamp: number;
}

export interface AdaptiveState {
  mathDifficulty: 'easy' | 'medium' | 'hard';
  readingDifficulty: 'easy' | 'medium' | 'hard';
  consecutiveErrors: number;
  consecutiveCorrect: number;
  strugglingTopics: string[];
  masteredTopics: string[];
  recentHistory: QuestionAttempt[];
}

export interface StudentStats {
  name: string;
  age: number;
  grade: string; // 'Kindergarten' | 'Grade 1' | 'Grade 2' | 'Grade 3' | 'Grade 4'
  xp: number;
  stars: number;
  streak: number;
  mathSolved: number;
  readingSolved: number;
  badges: string[];
  mathStreak: number;
  readingStreak: number;
  currentMathDiff: 'easy' | 'medium' | 'hard';
  currentReadingDiff: 'easy' | 'medium' | 'hard';
  topicsAttempted: string[];
  topicAccuracy: Record<string, number>; // topic -> accuracy 0-100
  adaptiveState?: AdaptiveState;
}

export interface Question {
  id: string;
  subject: 'math' | 'reading';
  grade: 'K' | '1' | '2' | '3' | '4'; // Kindergarten, Grade 1, Grade 2, Grade 3, Grade 4
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string; // e.g. 'addition', 'spelling', 'phonics', 'comprehension'
  questionText: string;
  options: string[];
  answer: string;
  emoji?: string;
  hint?: string;
  paragraph?: string;
  aiGenerated?: boolean; // true if created by Gemini
}

export interface Badge {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
  borderColor: string;
  requirement: (stats: StudentStats) => boolean;
}

// AI Tutor Learning Plan — returned by the agentic tutor engine
export interface LearningPlan {
  recommendedTopics: string[];
  nextChallengeDifficulty: 'easy' | 'medium' | 'hard';
  motivationalMessage: string;
  weakAreas: string[];
  strengths: string[];
  readyForAdvanced: boolean;
  nextGoal: string;
  dailyChallengeTopics: string[];
  parentInsight: string;
}

// AI Progress Report — returned by the progress analyser
export interface ProgressReport {
  summary: string;
  strengths: string[];
  improvements: string[];
  nextGoal: string;
  encouragement: string;
  weeklyTarget: string;
  topicRecommendation: string;
}

// State for AI generation UI feedback
export type AIGenerationStatus = 'idle' | 'loading' | 'success' | 'error';
