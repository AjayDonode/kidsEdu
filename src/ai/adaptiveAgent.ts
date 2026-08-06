// src/ai/adaptiveAgent.ts
// Real-time Adaptive Progress Agent for KidsEdu

import type { StudentStats, QuestionAttempt, AdaptiveState, Question } from '../types';

export interface EvaluationResult {
  updatedStats: StudentStats;
  difficultyChanged: boolean;
  newDifficulty: 'easy' | 'medium' | 'hard';
  action: 'struggle_downgrade' | 'surge_upgrade' | 'maintain';
  mascotMessage?: string;
}

const DIFFICULTY_LEVELS: ('easy' | 'medium' | 'hard')[] = ['easy', 'medium', 'hard'];

export class AdaptiveAgent {
  /**
   * Evaluates a student's question attempt and returns updated stats with difficulty/intervention recommendations.
   */
  public evaluateAttempt(
    stats: StudentStats,
    attempt: QuestionAttempt
  ): EvaluationResult {
    const currentDiffKey = attempt.subject === 'math' ? 'currentMathDiff' : 'currentReadingDiff';
    const currentDiff = stats[currentDiffKey] || 'medium';

    // Initialize or load adaptive state
    const adaptiveState: AdaptiveState = stats.adaptiveState || {
      mathDifficulty: stats.currentMathDiff || 'medium',
      readingDifficulty: stats.currentReadingDiff || 'medium',
      consecutiveErrors: 0,
      consecutiveCorrect: 0,
      strugglingTopics: [],
      masteredTopics: [],
      recentHistory: [],
    };

    // Update history (keep last 10 attempts)
    const recentHistory = [...adaptiveState.recentHistory, attempt].slice(-10);

    let consecutiveErrors = attempt.isCorrect ? 0 : adaptiveState.consecutiveErrors + 1;
    let consecutiveCorrect = attempt.isCorrect ? adaptiveState.consecutiveCorrect + 1 : 0;

    // Calculate recent subject accuracy
    const subjectHistory = recentHistory.filter((a) => a.subject === attempt.subject);
    const correctCount = subjectHistory.filter((a) => a.isCorrect).length;
    const recentAccuracy = subjectHistory.length > 0 ? (correctCount / subjectHistory.length) * 100 : 50;

    // Track topic accuracy
    const topicAccuracy = { ...(stats.topicAccuracy || {}) };
    const topicHistory = recentHistory.filter((a) => a.topic === attempt.topic);
    if (topicHistory.length > 0) {
      const topicCorrect = topicHistory.filter((a) => a.isCorrect).length;
      topicAccuracy[attempt.topic] = Math.round((topicCorrect / topicHistory.length) * 100);
    }

    const topicsAttempted = Array.from(new Set([...(stats.topicsAttempted || []), attempt.topic]));

    // Determine difficulty adjustment
    let newDiff = currentDiff;
    let difficultyChanged = false;
    let action: 'struggle_downgrade' | 'surge_upgrade' | 'maintain' = 'maintain';
    let mascotMessage: string | undefined = undefined;

    const diffIndex = DIFFICULTY_LEVELS.indexOf(currentDiff);

    // 1. Check Struggle Condition (2+ consecutive errors OR < 40% recent accuracy)
    if (consecutiveErrors >= 2 || (subjectHistory.length >= 4 && recentAccuracy < 40)) {
      if (diffIndex > 0) {
        newDiff = DIFFICULTY_LEVELS[diffIndex - 1];
        difficultyChanged = true;
        action = 'struggle_downgrade';
        consecutiveErrors = 0; // Reset after adjustment
        mascotMessage = `No worries, ${stats.name}! 🌟 Let's try a friendlier problem together to build your practice!`;
      } else {
        mascotMessage = `Don't give up, ${stats.name}! 💡 Take your time and use the hint if you need help!`;
      }

      // Add to struggling topics if not present
      if (!adaptiveState.strugglingTopics.includes(attempt.topic)) {
        adaptiveState.strugglingTopics.push(attempt.topic);
      }
    }
    // 2. Check Surge / Mastery Condition (3+ consecutive correct OR > 85% accuracy)
    else if (consecutiveCorrect >= 3 || (subjectHistory.length >= 4 && recentAccuracy >= 85)) {
      if (diffIndex < DIFFICULTY_LEVELS.length - 1) {
        newDiff = DIFFICULTY_LEVELS[diffIndex + 1];
        difficultyChanged = true;
        action = 'surge_upgrade';
        consecutiveCorrect = 0; // Reset after adjustment
        mascotMessage = `Awesome job, ${stats.name}! 🚀 You're on fire! Leveling up to ${newDiff.toUpperCase()} challenges!`;
      } else {
        mascotMessage = `Superstar status! 🌟 You've mastered the hardest challenges in ${attempt.subject}!`;
      }

      // Add to mastered topics
      if (!adaptiveState.masteredTopics.includes(attempt.topic)) {
        adaptiveState.masteredTopics.push(attempt.topic);
      }
    }

    // Update adaptive state
    const updatedAdaptiveState: AdaptiveState = {
      ...adaptiveState,
      mathDifficulty: attempt.subject === 'math' ? newDiff : adaptiveState.mathDifficulty,
      readingDifficulty: attempt.subject === 'reading' ? newDiff : adaptiveState.readingDifficulty,
      consecutiveErrors,
      consecutiveCorrect,
      recentHistory,
    };

    const updatedStats: StudentStats = {
      ...stats,
      [currentDiffKey]: newDiff,
      topicAccuracy,
      topicsAttempted,
      adaptiveState: updatedAdaptiveState,
    };

    return {
      updatedStats,
      difficultyChanged,
      newDifficulty: newDiff,
      action,
      mascotMessage,
    };
  }

  /**
   * Filters and ranks questions from database tailored to the student's current adaptive level.
   */
  public selectNextQuestion(
    questionDb: Question[],
    subject: 'math' | 'reading',
    currentDifficulty: 'easy' | 'medium' | 'hard',
    strugglingTopics: string[] = []
  ): Question | null {
    if (!questionDb || questionDb.length === 0) return null;

    // Filter by subject
    const subjectQuestions = questionDb.filter((q) => q.subject === subject);
    if (subjectQuestions.length === 0) return null;

    // 1. Try questions matching adapted difficulty
    let candidates = subjectQuestions.filter((q) => q.difficulty === currentDifficulty);

    // 2. If student has struggling topics, prioritize questions from those topics
    if (strugglingTopics.length > 0) {
      const struggleCandidates = candidates.filter((q) => strugglingTopics.includes(q.topic));
      if (struggleCandidates.length > 0) {
        candidates = struggleCandidates;
      }
    }

    // 3. Fallback to any subject question if matching candidate list is empty
    if (candidates.length === 0) {
      candidates = subjectQuestions;
    }

    // Pick a random candidate from the pool
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }
}

export const adaptiveAgent = new AdaptiveAgent();
