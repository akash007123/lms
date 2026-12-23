import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Send, Users } from 'lucide-react';
import type { RootState } from '../app/store';
import { connectSocket } from '../lib/socket';
import { ROLE_LABELS } from '../lib/permissions';
import type { UserRole } from '../types';
import { PageHeader } from '../components/ui/PageHeader';

interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
}

interface PresenceUser {
  id: string;
  name: string;
  role: UserRole;
}

const CHANNELS = [
  { id: 'general', label: 'General Campus', description: 'Institutional updates and cross-department discussion' },
  { id: 'physics-301', label: 'PHYS-301 Optics', description: 'Quantum mechanics lectures & lab Q&A' },
  { id: 'cs-240', label: 'CS-240 Systems', description: 'Distributed algorithms & vector clocks' },
  { id: 'faculty-lounge', label: 'Faculty Room', description: 'Academic planning and rubric coordination' },
];

export function MessagingPage() {
  const { token, user } = useSelector((s: RootState) => s.auth);
  const [activeChannel, setActiveChannel] = useState('general');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [draft, setDraft] = useState('');
  const [connected, setConnected] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token || !user) return;
    const socket = connectSocket(token, user.name);

    const onConnect = () => {
      setConnected(true);
      socket.emit('channel:join', { channelId: activeChannel });
    };
    const onDisconnect = () => setConnected(false);
    const onHistory = (payload: { channelId: string; messages: ChatMessage[] }) => {
      if (payload.channelId === activeChannel) {
        setMessages(payload.messages || []);
      }
    };
    const onNewMessage = (msg: ChatMessage) => {
      if (msg.channelId !== activeChannel) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };
    const onPresence = (payload: { channelId: string; users: PresenceUser[] }) => {
      if (payload.channelId === activeChannel) {
        setPresence(payload.users || []);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('channel:history', onHistory);
    socket.on('channel:message:new', onNewMessage);
    socket.on('presence:update', onPresence);

    if (socket.connected) {
      setConnected(true);
      socket.emit('channel:join', { channelId: activeChannel });
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('channel:history', onHistory);
      socket.off('channel:message:new', onNewMessage);
      socket.off('presence:update', onPresence);
    };
  }, [token, user, activeChannel]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !token || !user) return;
    const socket = connectSocket(token, user.name);
    socket.emit('channel:message', { channelId: activeChannel, text: trimmed });
    setDraft('');
  }

  const currentChannel = CHANNELS.find((c) => c.id === activeChannel) || CHANNELS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        meta={connected ? 'Real-Time Socket.IO Connected' : 'Connecting to messaging server…'}
        title="Communication & Messaging"
        description="Tenant-isolated real-time channels with persisted message history and live presence awareness."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden min-h-[540px]">
        {/* Channels Column */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-3 space-y-1">
          <p className="px-2.5 py-1.5 text-xs font-semibold text-slate-400">Channels</p>
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChannel(ch.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                activeChannel === ch.id
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <p className="text-sm font-medium">{ch.label}</p>
              <p className="text-[11px] opacity-75 truncate">{ch.description}</p>
            </button>
          ))}
        </div>

        {/* Message Thread */}
        <div className="lg:col-span-9 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{currentChannel.label}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{currentChannel.description}</p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              <Users className="w-3.5 h-3.5" />
              {presence.length} online
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[420px]">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-12">
                No messages in this channel yet. Start the conversation below.
              </p>
            ) : (
              messages.map((m) => {
                const isSelf = m.senderId === user?.id;
                return (
                  <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{m.senderName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ROLE_LABELS[m.senderRole] || m.senderRole}</span>
                    </div>
                    <div
                      className={`max-w-lg px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                        isSelf
                          ? 'bg-indigo-700 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message #${currentChannel.id}…`}
              aria-label="Message text"
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600/30"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
