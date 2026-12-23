import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Bookmark, Pause, Play, Sparkles, Trash2, X } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { PageHeader } from '../components/ui/PageHeader';

interface VideoBookmark {
  id: string;
  timeSec: number;
  label: string;
}

interface VideoItem {
  id: string;
  title: string;
  course: string;
  instructor: string;
  duration: string;
  views?: number;
  thumbnail?: string;
  transcriptReady?: boolean;
  summary?: string;
  bookmarks?: VideoBookmark[];
}

function parseDurationToSeconds(duration = '45:00'): number {
  const parts = String(duration).split(':').map(Number);
  if (parts.length === 2 && parts.every(Number.isFinite)) return parts[0] * 60 + parts[1];
  if (parts.length === 3 && parts.every(Number.isFinite)) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 2700;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function VideosPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const tenantOverride = useSelector((s: RootState) => s.auth.institutionOverride);
  const canEditBookmarks = Boolean(user && ['super_admin', 'admin', 'principal', 'teacher'].includes(user.role));
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['entity', 'videos', tenantOverride],
    queryFn: () => apiRequest<{ items: VideoItem[] }>('/api/entities/videos'),
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [bookmarkLabel, setBookmarkLabel] = useState('');
  const [localBookmarks, setLocalBookmarks] = useState<Record<string, VideoBookmark[]>>({});

  const videos = data?.items || [];
  const activeVideo = videos.find((v) => v.id === selectedId) || null;
  const totalSec = activeVideo ? parseDurationToSeconds(activeVideo.duration) : 0;

  useEffect(() => {
    if (!playing || !activeVideo) return;
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        if (prev + 1 >= totalSec) {
          setPlaying(false);
          return totalSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, activeVideo, totalSec]);

  const bookmarkMutation = useMutation({
    mutationFn: ({ id, bookmarks }: { id: string; bookmarks: VideoBookmark[] }) =>
      apiRequest<VideoItem>(`/api/entities/videos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ bookmarks }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'videos'] });
    },
  });

  function getBookmarks(video: VideoItem): VideoBookmark[] {
    return localBookmarks[video.id] || video.bookmarks || [];
  }

  function addBookmark() {
    if (!activeVideo) return;
    const label = bookmarkLabel.trim() || `Key concept at ${formatTime(currentSec)}`;
    const next: VideoBookmark[] = [
      ...getBookmarks(activeVideo),
      { id: `bm_${Date.now()}`, timeSec: currentSec, label },
    ].sort((a, b) => a.timeSec - b.timeSec);
    setLocalBookmarks((prev) => ({ ...prev, [activeVideo.id]: next }));
    setBookmarkLabel('');
    if (canEditBookmarks) {
      bookmarkMutation.mutate({ id: activeVideo.id, bookmarks: next });
    }
  }

  function removeBookmark(bmId: string) {
    if (!activeVideo) return;
    const next = getBookmarks(activeVideo).filter((b) => b.id !== bmId);
    setLocalBookmarks((prev) => ({ ...prev, [activeVideo.id]: next }));
    if (canEditBookmarks) {
      bookmarkMutation.mutate({ id: activeVideo.id, bookmarks: next });
    }
  }

  function openLecture(video: VideoItem) {
    setSelectedId(video.id);
    setCurrentSec(0);
    setPlaying(true);
    setBookmarkLabel('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Video Archive"
        title="Video Lectures & Recorded Classes"
        description="Open any recorded session to play with chapter bookmarks, transcript summary, and direct AI Tutor study links."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {videos.map((v) => {
          const bmCount = getBookmarks(v).length;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => openLecture(v)}
              className="text-left group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
            >
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                <img
                  src={v.thumbnail || '/src/assets/images/course_banner_physics_1797942892253.jpg'}
                  alt={v.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-center justify-center">
                  <span className="w-11 h-11 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow">
                    <Play className="w-4 h-4 ml-0.5" />
                  </span>
                </div>
                <span className="absolute bottom-2.5 right-2.5 font-mono text-[11px] font-medium text-white tabular-nums">
                  {v.duration}
                </span>
              </div>
              <div className="p-4 space-y-1.5 flex-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {v.course} · {v.instructor} · {Number(v.views || 0).toLocaleString()} views
                </p>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{v.title}</h2>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {v.transcriptReady ? 'Transcript indexed' : 'Processing transcript'}
                  </span>
                  {bmCount > 0 && (
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {bmCount} bookmark{bmCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {activeVideo.course} · {activeVideo.instructor}
                </p>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">{activeVideo.title}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/ai-tutor"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask AI Tutor
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setSelectedId(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Close player"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
              <div className="lg:col-span-8 bg-slate-950 flex flex-col">
                <div className="relative aspect-[16/9] flex items-center justify-center overflow-hidden">
                  <img
                    src={activeVideo.thumbnail || '/src/assets/images/course_banner_physics_1797942892253.jpg'}
                    alt={activeVideo.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-45"
                  />
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="relative z-10 w-16 h-16 rounded-full bg-white/95 text-slate-950 flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-transform"
                    aria-label={playing ? 'Pause lecture' : 'Play lecture'}
                  >
                    {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                  </button>
                </div>

                <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-2.5">
                  <input
                    type="range"
                    min={0}
                    max={totalSec}
                    value={currentSec}
                    onChange={(e) => setCurrentSec(Number(e.target.value))}
                    aria-label="Playback timeline"
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums">
                    <span>{formatTime(currentSec)}</span>
                    <span className="font-sans text-slate-400">
                      {playing ? 'Playing recorded stream' : 'Paused'}
                    </span>
                    <span>{formatTime(totalSec)}</span>
                  </div>
                </div>

                <div className="p-5 bg-white dark:bg-slate-900 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white">Lecture Summary & Transcript Notes</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeVideo.summary ||
                      `This recorded session in ${activeVideo.course} walks through core derivations, worked examples, and exam-relevant problem strategies led by ${activeVideo.instructor}. Transcript indexing makes key excerpts searchable inside the RAG Assistant and AI Tutor.`}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 p-4 flex flex-col space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Timestamp Bookmarks
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {canEditBookmarks ? 'Saved directly to the lecture record.' : 'Bookmarks are saved for this session.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    value={bookmarkLabel}
                    onChange={(e) => setBookmarkLabel(e.target.value)}
                    placeholder={`Note at ${formatTime(currentSec)}…`}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addBookmark}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
                  >
                    Pin
                  </button>
                </div>

                <div className="space-y-2 flex-1 overflow-y-auto">
                  {getBookmarks(activeVideo).length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                      No bookmarks pinned yet. Scrub the timeline and click Pin.
                    </p>
                  ) : (
                    getBookmarks(activeVideo).map((bm) => (
                      <div
                        key={bm.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <button
                          type="button"
                          onClick={() => setCurrentSec(bm.timeSec)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                            {formatTime(bm.timeSec)}
                          </span>
                          <p className="text-xs text-slate-800 dark:text-slate-200 truncate">{bm.label}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBookmark(bm.id)}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          aria-label="Delete bookmark"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
