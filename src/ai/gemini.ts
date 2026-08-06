// src/ai/gemini.ts
// Singleton Gemini client — reads API key from Vite environment variable

import { GoogleGenerativeAI } from '@google/generative-ai';

let _client: GoogleGenerativeAI | null = null;

export function getGeminiClient(): GoogleGenerativeAI {
  if (!_client) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      throw new Error(
        'Missing Gemini API key. Please add VITE_GEMINI_API_KEY to your .env.local file.\n' +
        'Get a free key at: https://aistudio.google.com/apikey'
      );
    }
    _client = new GoogleGenerativeAI(apiKey);
  }
  return _client;
}

export function getModel(modelName = 'gemini-2.0-flash-lite') {
  return getGeminiClient().getGenerativeModel({ model: modelName });
}

export function isAIAvailable(): boolean {
  try {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    return !!apiKey && apiKey !== 'your_gemini_api_key_here';
  } catch {
    return false;
  }
}
