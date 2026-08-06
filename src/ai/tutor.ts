// src/ai/tutor.ts
// Agentic AI Tutor Engine — plans personalised learning paths per child

import { getModel } from './gemini';
import type { StudentStats, LearningPlan } from '../types';

const CACHE_KEY_PREFIX = 'kidsedu_plan_';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function getCachedPlan(studentName: string): LearningPlan | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY_PREFIX + studentName);
    if (!raw) return null;
    const { plan, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL_MS) return null;
    return plan;
  } catch {
    return null;
  }
}

function cachePlan(studentName: string, plan: LearningPlan): void {
  try {
    localStorage.setItem(
      CACHE_KEY_PREFIX + studentName,
      JSON.stringify({ plan, timestamp: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

export async function planLearningPath(stats: StudentStats): Promise<LearningPlan> {
  // Check cache first
  const cached = getCachedPlan(stats.name);
  if (cached) return cached;

  const model = getModel();

  const prompt = `You are an expert children's educational AI tutor. Analyse this student's learning data and create a personalised learning plan.

Student Profile:
- Name: ${stats.name}
- Age: ${stats.age}
- Grade: ${stats.grade}
- Total XP: ${stats.xp}
- Stars Earned: ${stats.stars}
- Daily Streak: ${stats.streak} days
- Math Problems Solved: ${stats.mathSolved}
- Reading Problems Solved: ${stats.readingSolved}
- Current Math Difficulty: ${stats.currentMathDiff}
- Current Reading Difficulty: ${stats.currentReadingDiff}
- Math Answer Streak: ${stats.mathStreak} (consecutive correct)
- Reading Answer Streak: ${stats.readingStreak} (consecutive correct)
- Badges Earned: ${stats.badges.join(', ') || 'none yet'}
- Topics Attempted: ${stats.topicsAttempted?.join(', ') || 'not tracked yet'}
- Topic Accuracy: ${JSON.stringify(stats.topicAccuracy || {})}

Respond ONLY with a valid JSON object matching this exact schema (no markdown, no code blocks):
{
  "recommendedTopics": ["topic1", "topic2", "topic3"],
  "nextChallengeDifficulty": "easy|medium|hard",
  "motivationalMessage": "A short, fun, encouraging message for a child aged ${stats.age} (2-3 sentences max, use emojis!)",
  "weakAreas": ["area1", "area2"],
  "strengths": ["strength1", "strength2"],
  "readyForAdvanced": true|false,
  "nextGoal": "A specific, achievable next goal description",
  "dailyChallengeTopics": ["topic1", "topic2", "topic3"],
  "parentInsight": "One sentence for parents/teachers about this child's learning progress"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    // Strip potential markdown code fences
    const cleaned = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim();
    const plan: LearningPlan = JSON.parse(cleaned);
    cachePlan(stats.name, plan);
    return plan;
  } catch (err) {
    console.error('AI tutor planning failed:', err);
    // Graceful fallback plan
    return getFallbackPlan(stats);
  }
}

function getFallbackPlan(stats: StudentStats): LearningPlan {
  const gradeTopics: Record<string, string[]> = {
    'Kindergarten': ['counting', 'shapes', 'letters', 'phonics'],
    'Grade 1': ['addition', 'subtraction', 'spelling', 'vocabulary'],
    'Grade 2': ['double-digit addition', 'patterns', 'reading comprehension'],
    'Grade 3': ['multiplication', 'division', 'reading comprehension', 'vocabulary'],
    'Grade 4': ['long division', 'fractions', 'advanced reading', 'creative writing'],
  };
  const topics = gradeTopics[stats.grade] || ['addition', 'spelling'];
  return {
    recommendedTopics: topics.slice(0, 3),
    nextChallengeDifficulty: stats.currentMathDiff,
    motivationalMessage: `Great job, ${stats.name}! 🌟 You're doing amazing! Keep practicing and you'll become a learning superstar! 🚀`,
    weakAreas: [],
    strengths: stats.mathSolved > 5 ? ['math problem solving'] : [],
    readyForAdvanced: stats.xp > 1000 && stats.currentMathDiff === 'hard',
    nextGoal: `Solve 5 more ${topics[0]} problems to earn your next badge!`,
    dailyChallengeTopics: topics.slice(0, 3),
    parentInsight: `${stats.name} is progressing through ${stats.grade} content with ${stats.xp} XP earned so far.`,
  };
}

export function invalidatePlanCache(studentName: string): void {
  try {
    localStorage.removeItem(CACHE_KEY_PREFIX + studentName);
  } catch {
    // ignore
  }
}
