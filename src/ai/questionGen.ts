// src/ai/questionGen.ts
// AI-powered question generator — creates fresh questions on demand via Gemini

import { getModel } from './gemini';
import type { Question } from '../types';

type GradeCode = 'K' | '1' | '2' | '3' | '4';
type Difficulty = 'easy' | 'medium' | 'hard';
type Subject = 'math' | 'reading';

const gradeLabels: Record<GradeCode, string> = {
  K: 'Kindergarten (age 5-6)',
  '1': 'Grade 1 (age 6-7)',
  '2': 'Grade 2 (age 7-8)',
  '3': 'Grade 3 (age 8-9)',
  '4': 'Grade 4 (age 9-10)',
};

function buildMathPrompt(topic: string, grade: GradeCode, difficulty: Difficulty, count: number): string {
  const diffDesc = {
    easy: 'simple, straightforward',
    medium: 'moderately challenging',
    hard: 'challenging but appropriate for the grade',
  }[difficulty];

  return `You are an expert children's math teacher creating quiz questions for ${gradeLabels[grade]} students.

TOPIC: "${topic}"

Create exactly ${count} ${diffDesc} multiple-choice math questions STRICTLY about "${topic}".

CRITICAL RULES:
- EVERY single question MUST be directly about "${topic}" — do NOT generate questions about any other math topic
- If the topic is "shapes", ask about shapes (e.g. sides, corners, names of shapes). Do NOT ask addition or subtraction questions.
- If the topic is "fractions", ask about fractions. Do NOT ask about shapes or multiplication.
- Stay 100% on the topic: "${topic}"
- Questions must be age-appropriate and fun for ${gradeLabels[grade]} students
- Each question has exactly 4 answer choices
- Only one answer is correct
- Include a helpful emoji that represents the topic "${topic}"
- Include a short, encouraging hint (max 15 words)
- For Kindergarten/Grade 1: use simple concepts, for Grade 2-3: moderate complexity, for Grade 4: more advanced
- Make the distractors (wrong answers) plausible but clearly wrong

Remember: ALL ${count} questions must be about "${topic}" only.

Respond ONLY with a valid JSON array (no markdown, no code blocks):
[
  {
    "questionText": "[A question specifically about ${topic}]",
    "options": ["option1", "option2", "option3", "option4"],
    "answer": "option1",
    "emoji": "🔷",
    "hint": "Think about ${topic}!",
    "topic": "${topic}"
  }
]`;
}

function buildReadingPrompt(topic: string, grade: GradeCode, difficulty: Difficulty, count: number): string {
  const diffDesc = {
    easy: 'simple vocabulary and short sentences',
    medium: 'moderate vocabulary with some new words',
    hard: 'richer vocabulary and longer sentences',
  }[difficulty];

  const needsParagraph = grade === '3' || grade === '4';

  return `You are an expert children's literacy teacher creating quiz questions for ${gradeLabels[grade]} students.

TOPIC: "${topic}"

Create exactly ${count} ${diffDesc} multiple-choice reading questions STRICTLY about "${topic}".

CRITICAL RULES:
- EVERY single question MUST be directly about "${topic}" — do NOT generate questions about any other reading topic
- If the topic is "animals", ask about animal names, sounds, or facts. Do NOT ask about spelling unrelated words.
- Stay 100% on the topic: "${topic}"
- Questions must be engaging and age-appropriate for ${gradeLabels[grade]} students
- Each question has exactly 4 answer choices
- Only one answer is correct
- Include an appropriate emoji related to "${topic}"
- Include an encouraging hint (max 15 words)
${needsParagraph ? '- For comprehension questions: include a short paragraph (2-3 sentences) about "' + topic + '" that the child reads first' : '- For spelling/phonics: show the word with a missing letter like "D _ G"'}

Remember: ALL ${count} questions must be about "${topic}" only.

Respond ONLY with a valid JSON array (no markdown, no code blocks):
[
  {
    "questionText": "[A question specifically about ${topic}]",
    "options": ["option1", "option2", "option3", "option4"],
    "answer": "option1",
    "emoji": "📖",
    "hint": "Think about ${topic}!",
    "topic": "${topic}",
    "paragraph": null
  }
]`;
}

function parseQuestionsFromResponse(
  text: string,
  subject: Subject,
  grade: GradeCode,
  difficulty: Difficulty
): Question[] {
  const cleaned = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) throw new Error('AI response is not an array');

  return parsed.map((item: any, index: number) => {
    if (!item.questionText || !Array.isArray(item.options) || !item.answer) {
      throw new Error(`Invalid question at index ${index}`);
    }
    const q: Question = {
      id: `ai_${subject}_${grade}_${Date.now()}_${index}`,
      subject,
      grade,
      difficulty,
      topic: item.topic || 'general',
      questionText: item.questionText,
      options: item.options.slice(0, 4),
      answer: item.answer,
      emoji: item.emoji || (subject === 'math' ? '🔢' : '📚'),
      hint: item.hint,
      aiGenerated: true,
    };
    if (item.paragraph && item.paragraph !== null) {
      q.paragraph = item.paragraph;
    }
    return q;
  });
}

export async function generateMathQuestions(
  topic: string,
  grade: GradeCode,
  difficulty: Difficulty,
  count = 5
): Promise<Question[]> {
  const model = getModel();
  const prompt = buildMathPrompt(topic, grade, difficulty, count);

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return parseQuestionsFromResponse(text, 'math', grade, difficulty);
  } catch (err) {
    console.error('Math question generation failed:', err);
    return generateFallbackMathQuestions(topic, grade, difficulty, count);
  }
}

export async function generateReadingQuestions(
  topic: string,
  grade: GradeCode,
  difficulty: Difficulty,
  count = 5
): Promise<Question[]> {
  const model = getModel();
  const prompt = buildReadingPrompt(topic, grade, difficulty, count);

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return parseQuestionsFromResponse(text, 'reading', grade, difficulty);
  } catch (err) {
    console.error('Reading question generation failed:', err);
    return generateFallbackReadingQuestions(topic, grade, difficulty, count);
  }
}

export async function generateQuestionsForSubject(
  subject: Subject,
  topic: string,
  grade: GradeCode,
  difficulty: Difficulty,
  count = 5
): Promise<Question[]> {
  return subject === 'math'
    ? generateMathQuestions(topic, grade, difficulty, count)
    : generateReadingQuestions(topic, grade, difficulty, count);
}

export async function generateAIStory(grade: GradeCode, topic: string): Promise<{ paragraph: string; questionText: string; options: string[]; answer: string; hint: string }> {
  const model = getModel();
  const prompt = `Create a very short children's reading comprehension question for ${gradeLabels[grade]}.

Topic: ${topic}
Write a 2-3 sentence paragraph about ${topic} that is fun and educational for a child.
Then write ONE comprehension question with 4 multiple choice answers.

Respond ONLY with valid JSON (no markdown):
{
  "paragraph": "The short story here...",
  "questionText": "Question about the story?",
  "options": ["Answer A", "Answer B", "Answer C", "Answer D"],
  "answer": "Answer A",
  "hint": "Look at the first sentence!"
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  const cleaned = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

export async function askKiko(question: string, childAge: number, grade: string): Promise<string> {
  const model = getModel();
  const prompt = `You are Kiko, a friendly, encouraging AI tutor for children. A ${childAge}-year-old ${grade} student just asked you: "${question}"

Answer in a fun, simple, age-appropriate way (2-4 sentences max). Use emojis! Encourage curiosity. If it's not educational, gently redirect to learning topics.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// Fallback generators when AI is unavailable
function generateFallbackMathQuestions(topic: string, grade: GradeCode, difficulty: Difficulty, count: number): Question[] {
  const templates: Question[] = [
    { id: `fb_${Date.now()}_1`, subject: 'math', grade, difficulty, topic, questionText: 'What is 4 + 3?', options: ['6', '7', '8', '5'], answer: '7', emoji: '⭐', hint: 'Count carefully!', aiGenerated: true },
    { id: `fb_${Date.now()}_2`, subject: 'math', grade, difficulty, topic, questionText: 'What is 8 - 3?', options: ['4', '5', '6', '3'], answer: '5', emoji: '🍎', hint: 'Take away 3!', aiGenerated: true },
    { id: `fb_${Date.now()}_3`, subject: 'math', grade, difficulty, topic, questionText: 'What is 6 × 2?', options: ['10', '12', '8', '14'], answer: '12', emoji: '🌟', hint: 'Double it!', aiGenerated: true },
    { id: `fb_${Date.now()}_4`, subject: 'math', grade, difficulty, topic, questionText: 'What is 15 - 7?', options: ['7', '8', '9', '6'], answer: '8', emoji: '🎯', hint: 'Count backwards!', aiGenerated: true },
    { id: `fb_${Date.now()}_5`, subject: 'math', grade, difficulty, topic, questionText: 'Complete: 2, 4, 6, ?', options: ['7', '8', '9', '10'], answer: '8', emoji: '🔢', hint: 'Skip count by 2!', aiGenerated: true },
  ];
  return templates.slice(0, count);
}

function generateFallbackReadingQuestions(topic: string, grade: GradeCode, difficulty: Difficulty, count: number): Question[] {
  const templates: Question[] = [
    { id: `fb_r_${Date.now()}_1`, subject: 'reading', grade, difficulty, topic, questionText: 'Help spell: D _ G', options: ['O', 'A', 'U', 'I'], answer: 'O', emoji: '🐶', hint: 'A pet that barks!', aiGenerated: true },
    { id: `fb_r_${Date.now()}_2`, subject: 'reading', grade, difficulty, topic, questionText: 'Help spell: C _ T', options: ['A', 'E', 'I', 'O'], answer: 'A', emoji: '🐱', hint: 'A furry friend!', aiGenerated: true },
    { id: `fb_r_${Date.now()}_3`, subject: 'reading', grade, difficulty, topic, questionText: 'What word means "happy"?', options: ['Sad', 'Joyful', 'Angry', 'Tired'], answer: 'Joyful', emoji: '😊', hint: 'It feels good!', aiGenerated: true },
    { id: `fb_r_${Date.now()}_4`, subject: 'reading', grade, difficulty, topic, questionText: 'Opposite of "big" is?', options: ['Huge', 'Tiny', 'Large', 'Giant'], answer: 'Tiny', emoji: '🐜', hint: 'Very very small!', aiGenerated: true },
    { id: `fb_r_${Date.now()}_5`, subject: 'reading', grade, difficulty, topic, questionText: 'Help spell: B _ RD', options: ['I', 'R', 'E', 'O'], answer: 'I', emoji: '🐦', hint: 'It flies in the sky!', aiGenerated: true },
  ];
  return templates.slice(0, count);
}
