import { useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

export function AiVoicePage() {
  const [recording, setRecording] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [voice, setVoice] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function startRecording() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          if (!base64) return;
          setBusy(true);
          try {
            const tr = await apiRequest<{ transcript: string }>('/api/ai/voice/transcribe', {
              method: 'POST',
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            setQuestionText(tr.transcript);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch {
      setError('Microphone permission is unavailable in this browser. Type your question below to generate spoken explanations.');
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
    setRecording(false);
  }

  async function handleAskAndSpeak(e: React.FormEvent) {
    e.preventDefault();
    if (!questionText.trim()) return;
    setError('');
    setBusy(true);
    setAudioUrl(null);
    try {
      const tutorRes = await apiRequest<{ reply: string }>('/api/ai/tutor', {
        method: 'POST',
        body: JSON.stringify({ prompt: questionText.trim(), mode: 'student_tutor', subject: 'General Academics' }),
      });
      setAnswerText(tutorRes.reply);
      const ttsRes = await apiRequest<{ base64Wav: string; mimeType: string }>('/api/ai/voice/tts', {
        method: 'POST',
        body: JSON.stringify({ text: tutorRes.reply.slice(0, 1200), voice }),
      });
      setAudioUrl(`data:${ttsRes.mimeType};base64,${ttsRes.base64Wav}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Gemini Audio Transcription & Speech Synthesis"
        title="AI Voice Learning Assistant"
        description="Speak or type academic questions, transcribe audio with Gemini 3.5 Transcribe, and listen to tutor explanations via Gemini 3.8 TTS."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                recording
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90'
              }`}
            >
              {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {recording ? 'Stop Recording' : 'Record Question'}
            </button>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value as typeof voice)}
              aria-label="Tutor voice"
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].map((v) => (
                <option key={v} value={v}>Voice: {v}</option>
              ))}
            </select>
          </div>

          <form onSubmit={handleAskAndSpeak} className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Spoken or Typed Question
            </label>
            <textarea
              rows={4}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Explain the photoelectric effect in two clear paragraphs."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={busy || !questionText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {busy ? 'Generating Spoken Answer…' : 'Answer & Speak'}
            </button>
          </form>

          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
            Audio Playback & Transcript
          </h2>
          {audioUrl && (
            <audio controls src={audioUrl} className="w-full" />
          )}
          {answerText ? (
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {answerText}
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your spoken tutor response and WAV playback controls will appear here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
