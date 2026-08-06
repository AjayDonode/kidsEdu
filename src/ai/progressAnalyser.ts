// src/ai/progressAnalyser.ts
// Analyses student progress and generates natural-language reports via Gemini

import { getModel } from './gemini';
import type { StudentStats, ProgressReport } from '../types';

export async function analyseProgress(stats: StudentStats): Promise<ProgressReport> {
  const model = getModel();

  const totalSolved = stats.mathSolved + stats.readingSolved;
  const topicAccuracyStr = Object.keys(stats.topicAccuracy || {}).length > 0
    ? Object.entries(stats.topicAccuracy || {})
        .map(([topic, acc]) => `${topic}: ${Math.round(acc)}% accuracy`)
        .join(', ')
    : 'No topic data yet';

  const prompt = `You are a compassionate educational analyst reviewing a child's learning progress. Generate a positive, encouraging progress report.

Student: ${stats.name}, Age ${stats.age}, ${stats.grade}
Total Problems Solved: ${totalSolved} (Math: ${stats.mathSolved}, Reading: ${stats.readingSolved})
XP Earned: ${stats.xp}
Stars: ${stats.stars}
Streak: ${stats.streak} days
Badges: ${stats.badges.join(', ') || 'none yet'}
Topic Accuracy: ${topicAccuracyStr}
Current Math Level: ${stats.currentMathDiff}
Current Reading Level: ${stats.currentReadingDiff}

Create an encouraging progress report. Respond ONLY with valid JSON (no markdown):
{
  "summary": "2-3 sentence friendly summary of progress for parents/teachers",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["area to improve 1", "area to improve 2"],
  "nextGoal": "One specific, achievable goal to work toward",
  "encouragement": "A fun, emoji-filled message directly for the child (max 2 sentences)",
  "weeklyTarget": "A suggested weekly practice target (e.g. '5 math problems per day')",
  "topicRecommendation": "The single most important topic to focus on next"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleaned = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as ProgressReport;
  } catch (err) {
    console.error('Progress analysis failed:', err);
    return getFallbackReport(stats);
  }
}

function getFallbackReport(stats: StudentStats): ProgressReport {
  const totalSolved = stats.mathSolved + stats.readingSolved;
  return {
    summary: `${stats.name} has solved ${totalSolved} problems total and earned ${stats.xp} XP. They are progressing through ${stats.grade} material with a ${stats.streak}-day learning streak.`,
    strengths: [
      stats.mathSolved > stats.readingSolved ? 'Strong math skills' : 'Strong reading skills',
      stats.streak > 3 ? 'Consistent daily practice' : 'Building study habits',
      stats.badges.length > 0 ? `Earned ${stats.badges.length} achievement badge(s)` : 'Beginning their learning journey',
    ].filter(Boolean),
    improvements: [
      stats.mathSolved < 5 ? 'Practice more math challenges' : '',
      stats.readingSolved < 5 ? 'Explore more reading adventures' : '',
    ].filter(Boolean),
    nextGoal: `Reach ${stats.xp + 200} XP by solving more challenges in Math Castle and Word Forest!`,
    encouragement: `You're doing an amazing job, ${stats.name}! 🌟 Keep exploring and learning every day! 🚀`,
    weeklyTarget: '3-5 problems per day across math and reading',
    topicRecommendation: stats.mathSolved <= stats.readingSolved ? 'math fundamentals' : 'reading comprehension',
  };
}
