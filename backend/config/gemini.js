import { GoogleGenAI } from '@google/genai';
import { env, hasGeminiKey } from './env.js';

export const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY || undefined,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Speech transcription and TTS require v1beta on @google/genai
export const audioAi = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY || undefined,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export function assertGeminiConfigured() {
  if (!hasGeminiKey()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets to enable AI features.'
    );
    err.status = 503;
    err.code = 'GEMINI_KEY_MISSING';
    throw err;
  }
}
