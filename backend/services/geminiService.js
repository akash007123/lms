import { ai, audioAi, assertGeminiConfigured } from '../config/gemini.js';

const DEFAULT_MODEL = 'gemini-helium';

function normalizeGeminiError(error) {
  const rawMessage = error?.message || String(error || 'AI service error');
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || error?.status === 403) {
    const err = new Error('The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.');
    err.status = 403;
    err.code = 'GEMINI_AUTH_ERROR';
    return err;
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || error?.status === 429) {
    const err = new Error('Gemini API quota limit reached. Try again shortly or upgrade your key in Settings > Secrets.');
    err.status = 429;
    err.code = 'GEMINI_QUOTA_ERROR';
    return err;
  }
  if (error?.status) return error;
  const err = new Error(rawMessage);
  err.status = 502;
  err.code = 'GEMINI_UPSTREAM_ERROR';
  return err;
}

export async function generateText({ prompt, systemInstruction, thinkingLevel }) {
  assertGeminiConfigured();
  try {
    const payload = {
      model: DEFAULT_MODEL,
      input: prompt,
      store: false,
    };
    if (systemInstruction) payload.system_instruction = systemInstruction;
    if (thinkingLevel) payload.generation_config = { thinking_level: thinkingLevel };

    const interaction = await ai.interactions.create(payload);
    return interaction.output_text || '';
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}

export async function generateJson({ prompt, systemInstruction, schema }) {
  assertGeminiConfigured();
  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        ...(schema ? { schema } : {}),
      },
    });
    const text = (interaction.output_text || '{}').trim();
    return JSON.parse(text);
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}

export async function generateEmbeddings(texts) {
  assertGeminiConfigured();
  if (!Array.isArray(texts) || texts.length === 0) return [];
  try {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: texts,
    });
    const embeddings = result?.embeddings || [];
    return embeddings.map((e) => (Array.isArray(e?.values) ? e.values : []));
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}

export async function extractPdfTextWithGemini(base64Data, mimeType = 'application/pdf') {
  assertGeminiConfigured();
  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      input: [
        {
          type: 'document',
          mime_type: mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: 'Extract all educational text, headings, formulas, tables, and key definitions from this document cleanly as structured Markdown. Do not add commentary.',
        },
      ],
      store: false,
    });
    return interaction.output_text || '';
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}

export async function synthesizeSpeech(text, voice = 'Kore') {
  assertGeminiConfigured();
  const safeVoices = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
  const selectedVoice = safeVoices.includes(voice) ? voice : 'Kore';
  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: String(text).slice(0, 1500),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, articulate academic tutor explaining concepts clearly',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: selectedVoice,
          },
        ],
      },
      store: false,
    });
    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('No audio payload returned from speech synthesis model.');
    }
    return {
      base64Wav: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    };
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}

export async function transcribeAudio(base64Audio, mimeType = 'audio/webm') {
  assertGeminiConfigured();
  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: base64Audio,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: 'Transcribe the spoken academic question accurately. Return only the transcribed text.',
        },
      ],
      store: false,
    });
    return (interaction.output_text || '').trim();
  } catch (error) {
    throw normalizeGeminiError(error);
  }
}
