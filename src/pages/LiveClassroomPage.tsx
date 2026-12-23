import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { FileText, Hand, MessageSquare, Plus, Radio, Send, Square, Users, Video, X } from 'lucide-react';
import type { RootState } from '../app/store';
import { apiRequest } from '../lib/api';
import { connectSocket } from '../lib/socket';
import { PageHeader, StatusText } from '../components/ui/PageHeader';

interface LiveClassroomPageProps {
  mode: 'digital' | 'live';
}

interface ChatMessage {
  id: string;
  senderName: string;
  senderRole?: string;
  text: string;
  createdAt: string;
}

export function LiveClassroomPage({ mode }: LiveClassroomPageProps) {
  const { token, user, institutionOverride } = useSelector((s: RootState) => s.auth);
  const isStaff = Boolean(user && ['super_admin', 'admin', 'principal', 'teacher'].includes(user.role));
  const queryClient = useQueryClient();

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [handRaised, setHandRaised] = useState(false);
  const [raisedUsers, setRaisedUsers] = useState<Array<{ userId: string; name: string }>>([]);
  const [panelTab, setPanelTab] = useState<'chat' | 'notes' | 'participants'>('chat');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [notesText, setNotesText] = useState('');
  const [notesAuthor, setNotesAuthor] = useState('');
  const [presenceUsers, setPresenceUsers] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [newClass, setNewClass] = useState({ title: '', course: '', scheduledAt: 'Tomorrow, 10:00 AM' });
  const notesTimerRef = useRef<number | null>(null);

  const { data } = useQuery({
    queryKey: ['entity', 'liveClasses', institutionOverride],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/entities/liveClasses'),
  });

  const sessions = data?.items || [];
  const activeSession = sessions.find((s) => String(s.id) === activeSessionId) || sessions[0];
  const currentRoomId = activeSession ? String(activeSession.id) : null;

  useEffect(() => {
    if (!currentRoomId || !token || !user) return;
    const socket = connectSocket(token, user.name);
    const channelId = `live_${currentRoomId}`;
    socket.emit('channel:join', { channelId });

    const onHandRaise = (payload: { userId: string; name: string; raised: boolean }) => {
      setRaisedUsers((prev) => {
        const filtered = prev.filter((u) => u.userId !== payload.userId);
        return payload.raised ? [...filtered, { userId: payload.userId, name: payload.name }] : filtered;
      });
    };
    const onHistory = (payload: { channelId: string; messages: ChatMessage[] }) => {
      if (payload.channelId === channelId) {
        setChatMessages(payload.messages || []);
      }
    };
    const onMessage = (msg: ChatMessage & { channelId?: string }) => {
      if (!msg.channelId || msg.channelId === channelId) {
        setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };
    const onPresence = (payload: { channelId: string; users: Array<{ id: string; name: string; role: string }> }) => {
      if (payload.channelId === channelId) {
        setPresenceUsers(payload.users || []);
      }
    };
    const onNotesSync = (payload: { text: string; updatedBy: string }) => {
      setNotesText(payload.text);
      setNotesAuthor(payload.updatedBy);
    };

    socket.on('classroom:handraise:update', onHandRaise);
    socket.on('channel:history', onHistory);
    socket.on('channel:message:new', onMessage);
    socket.on('presence:update', onPresence);
    socket.on('classroom:notes:sync', onNotesSync);
    return () => {
      socket.off('classroom:handraise:update', onHandRaise);
      socket.off('channel:history', onHistory);
      socket.off('channel:message:new', onMessage);
      socket.off('presence:update', onPresence);
      socket.off('classroom:notes:sync', onNotesSync);
    };
  }, [currentRoomId, token, user]);

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'Live' | 'Completed' | 'Scheduled' }) =>
      apiRequest(`/api/entities/liveClasses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'liveClasses'] });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/entities/liveClasses', {
        method: 'POST',
        body: JSON.stringify({
          title: newClass.title.trim(),
          course: newClass.course.trim() || 'GENERAL',
          host: user?.name || 'Instructor',
          scheduledAt: newClass.scheduledAt.trim() || 'Upcoming',
          participants: 1,
          status: 'Scheduled',
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity', 'liveClasses'] });
      setScheduleOpen(false);
      setNewClass({ title: '', course: '', scheduledAt: 'Tomorrow, 10:00 AM' });
    },
  });

  function toggleHand() {
    if (!currentRoomId || !token || !user) return;
    const next = !handRaised;
    setHandRaised(next);
    const socket = connectSocket(token, user.name);
    socket.emit('classroom:handraise', { sessionId: currentRoomId, raised: next });
  }

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed || !currentRoomId || !token || !user) return;
    const socket = connectSocket(token, user.name);
    socket.emit('channel:message', { channelId: `live_${currentRoomId}`, text: trimmed });
    setChatDraft('');
  }

  function handleNotesChange(value: string) {
    setNotesText(value);
    if (!currentRoomId || !token || !user) return;
    if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
    notesTimerRef.current = window.setTimeout(() => {
      const socket = connectSocket(token, user.name);
      socket.emit('classroom:notes:update', { sessionId: currentRoomId, text: value });
    }, 250);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Real-Time Interactive Learning"
        title={mode === 'live' ? 'Live Online Classes' : 'Digital Classroom'}
        description="Join scheduled sessions with live chat, shared class notes synced via Socket.IO, hand raising, and host controls."
        actions={
          isStaff ? (
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule Class
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex flex-col">
            <div className="aspect-[16/9] relative bg-slate-950 flex flex-col items-center justify-center p-8 text-center">
              <img
                src="/src/assets/images/course_banner_physics_1797942892253.jpg"
                alt="Live classroom backdrop"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="relative z-10 max-w-lg space-y-3 text-white">
                <Video className="w-10 h-10 mx-auto text-indigo-300" />
                <div className="text-xs font-medium text-indigo-200">
                  {activeSession ? String(activeSession.status) : 'Standby'}
                </div>
                <h2 className="text-xl font-semibold">
                  {activeSession ? String(activeSession.title) : 'Select a Classroom Session'}
                </h2>
                <p className="text-xs text-slate-300">
                  {activeSession
                    ? `${String(activeSession.course)} · Hosted by ${String(activeSession.host)} · ${String(activeSession.scheduledAt)}`
                    : 'No live sessions scheduled'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSession?.id) setActiveSessionId(String(activeSession.id));
                    }}
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                  >
                    {activeSessionId === String(activeSession?.id) ? 'Connected to Room' : 'Join Session Room'}
                  </button>
                  <button
                    type="button"
                    disabled={!currentRoomId}
                    onClick={toggleHand}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                      handRaised
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'border-white/25 text-white hover:bg-white/10'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    {handRaised ? 'Lower Hand' : 'Raise Hand'}
                  </button>
                  {isStaff && activeSession && (
                    <>
                      {String(activeSession.status) !== 'Live' ? (
                        <button
                          type="button"
                          onClick={() => updateStatusMutation.mutate({ id: String(activeSession.id), status: 'Live' })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          Go Live
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateStatusMutation.mutate({ id: String(activeSession.id), status: 'Completed' })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5" />
                          End Session
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {Number(activeSession?.participants || 0)} enrolled · {Math.max(1, presenceUsers.length)} connected
              </span>
              <span>
                Hands raised: {raisedUsers.length > 0 ? raisedUsers.map((u) => u.name).join(', ') : 'None'}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Session Schedule</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{sessions.length} rooms</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sessions.map((s) => (
                <button
                  key={String(s.id)}
                  type="button"
                  onClick={() => {
                    setActiveSessionId(String(s.id));
                    setHandRaised(false);
                    setChatMessages([]);
                  }}
                  className={`w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                    activeSession?.id === s.id ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{String(s.course)}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{String(s.title)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {String(s.host)} · {String(s.scheduledAt)}
                    </p>
                  </div>
                  <StatusText value={String(s.status)} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Interactive Collaboration Panel */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[520px] max-h-[680px] overflow-hidden">
          <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
            {[
              { id: 'chat', label: 'Live Chat', icon: MessageSquare },
              { id: 'notes', label: 'Notes Pad', icon: FileText },
              { id: 'participants', label: 'Roster', icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPanelTab(tab.id as typeof panelTab)}
                  className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                    panelTab === tab.id
                      ? 'border-indigo-700 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {panelTab === 'chat' && (
            <>
              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                    No messages in this room yet. Say hello or post a question.
                  </p>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} className="space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-900 dark:text-white">{msg.senderName}</span>
                        <span className="text-slate-400 tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-lg px-3 py-2 leading-relaxed">
                        {msg.text}
                      </p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={sendChat} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Send message to class…"
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!chatDraft.trim() || !currentRoomId}
                  className="p-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer"
                  aria-label="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}

          {panelTab === 'notes' && (
            <div className="flex-1 flex flex-col p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Collaborative class notes</span>
                {notesAuthor && <span>Last edited by {notesAuthor}</span>}
              </div>
              <textarea
                value={notesText}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Capture shared formulas, takeaways, and action items. Changes sync live to everyone in the room."
                className="flex-1 w-full p-3 text-xs leading-relaxed rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
              />
            </div>
          )}

          {panelTab === 'participants' && (
            <div className="flex-1 p-4 space-y-4 overflow-y-auto text-xs">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white mb-2">Raised Hands ({raisedUsers.length})</p>
                {raisedUsers.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400">No hands raised right now.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {raisedUsers.map((u) => (
                      <li key={u.userId} className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300">
                        <span>{u.name}</span>
                        <Hand className="w-3.5 h-3.5" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white mb-2">Connected ({Math.max(1, presenceUsers.length)})</p>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(presenceUsers.length > 0 ? presenceUsers : user ? [{ id: user.id, name: user.name, role: user.role }] : []).map((u) => (
                    <li key={u.id} className="py-2 flex items-center justify-between">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{u.name}</span>
                      <span className="text-slate-500 dark:text-slate-400 capitalize">{u.role.replace('_', ' ')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {scheduleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Schedule Live Session</h2>
              <button type="button" onClick={() => setScheduleOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newClass.title.trim()) scheduleMutation.mutate();
              }}
              className="p-5 space-y-4 text-xs"
            >
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Session Title</span>
                <input
                  required
                  value={newClass.title}
                  onChange={(e) => setNewClass((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Midterm Review & Q&A"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Course Code</span>
                <input
                  required
                  value={newClass.course}
                  onChange={(e) => setNewClass((p) => ({ ...p, course: e.target.value }))}
                  placeholder="PHYS-301"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Scheduled Time</span>
                <input
                  required
                  value={newClass.scheduledAt}
                  onChange={(e) => setNewClass((p) => ({ ...p, scheduledAt: e.target.value }))}
                  placeholder="Tomorrow, 10:00 AM"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setScheduleOpen(false)} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={scheduleMutation.isPending} className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-medium disabled:opacity-50 cursor-pointer">
                  {scheduleMutation.isPending ? 'Scheduling…' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
