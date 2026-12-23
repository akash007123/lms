import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Trash2, Upload } from 'lucide-react';
import type { RootState } from '../app/store';
import { showToast } from '../app/uiSlice';
import { apiRequest } from '../lib/api';
import { PageHeader, StatusText } from '../components/ui/PageHeader';
import { Modal } from '../components/ui/Modal';

interface RagSource {
  id: string;
  documentTitle: string;
  subject: string;
  chunkIndex: number;
  excerpt: string;
  score: number;
  retrievalMethod: string;
}

export function AiRagPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const canUpload = ['super_admin', 'admin', 'principal', 'teacher'].includes(user?.role || '');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [category, setCategory] = useState('Lecture Notes');
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [allowedRoles, setAllowedRoles] = useState<string[]>(['admin', 'principal', 'teacher', 'student']);

  const [query, setQuery] = useState('');
  const [ragAnswer, setRagAnswer] = useState<{ answer: string; sources: RagSource[] } | null>(null);
  const [ragError, setRagError] = useState('');

  const { data: docsData } = useQuery({
    queryKey: ['rag-documents'],
    queryFn: () => apiRequest<{ items: Array<Record<string, unknown>> }>('/api/ai/rag/documents'),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', title || file?.name || 'Untitled Document');
      fd.append('subject', subject);
      fd.append('category', category);
      fd.append('allowedRoles', allowedRoles.join(','));
      if (file) fd.append('file', file);
      if (textContent.trim()) fd.append('textContent', textContent.trim());
      return apiRequest('/api/ai/rag/upload', { method: 'POST', body: fd, isFormData: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rag-documents'] });
      setUploadOpen(false);
      setTitle('');
      setTextContent('');
      setFile(null);
      dispatch(showToast({ message: 'Document chunked and added to RAG knowledge base.', kind: 'success' }));
    },
    onError: (err: Error) => dispatch(showToast({ message: err.message, kind: 'error' })),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/ai/rag/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rag-documents'] });
      dispatch(showToast({ message: 'Document removed from vector index.', kind: 'info' }));
    },
  });

  const queryMutation = useMutation({
    mutationFn: (q: string) =>
      apiRequest<{ answer: string; sources: RagSource[] }>('/api/ai/rag/query', {
        method: 'POST',
        body: JSON.stringify({ query: q, topK: 4 }),
      }),
    onSuccess: (res) => {
      setRagError('');
      setRagAnswer(res);
    },
    onError: (err: Error) => setRagError(err.message),
  });

  function toggleRole(role: string) {
    setAllowedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta="MongoDB Atlas Vector Search · Tenant-Isolated RAG"
        title="AI RAG Knowledge Assistant"
        description="Upload institutional PDFs, handbooks, or lecture notes, embed them with Gemini, and query grounded answers with inline source citations."
        actions={
          canUpload ? (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Index Document
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Query Column */}
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) queryMutation.mutate(query.trim());
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <label htmlFor="rag-query" className="block text-sm font-semibold text-slate-900 dark:text-white">
              Ask your institution knowledge base
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="rag-query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What is the minimum attendance requirement for exams?"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <button
                type="submit"
                disabled={!query.trim() || queryMutation.isPending}
                className="px-4 py-2.5 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {queryMutation.isPending ? 'Searching…' : 'Query'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Try:</span>
              <button
                type="button"
                onClick={() => {
                  const q = 'What is the grading weightage and minimum attendance policy?';
                  setQuery(q);
                  queryMutation.mutate(q);
                }}
                className="text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Attendance & grading policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  const q = 'Explain the Heisenberg uncertainty principle from PHYS-301 notes.';
                  setQuery(q);
                  queryMutation.mutate(q);
                }}
                className="text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                PHYS-301 uncertainty principle
              </button>
            </div>
          </form>

          {ragError && (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
              {ragError}
            </div>
          )}

          {ragAnswer && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Grounded Answer</h2>
                <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {ragAnswer.answer}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Retrieved Citations ({ragAnswer.sources.length})
                </h3>
                {ragAnswer.sources.map((src, idx) => (
                  <div
                    key={src.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-slate-900 dark:text-white">
                        [Source {idx + 1}] {src.documentTitle}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                        score {src.score.toFixed(2)} · {src.retrievalMethod}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{src.excerpt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Indexed Documents Column */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Indexed Knowledge Sources</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Role-filtered documents in your institution</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(docsData?.items || []).map((doc) => (
              <div key={String(doc.id)} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{String(doc.title)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {String(doc.subject)} · {String(doc.category)} · {String(doc.chunkCount)} chunks
                  </p>
                  <div className="flex items-center gap-2 text-[11px]">
                    <StatusText value={String(doc.status)} />
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{String(doc.embeddingModel)}</span>
                  </div>
                </div>
                {canUpload && (
                  <button
                    type="button"
                    aria-label={`Delete ${String(doc.title)}`}
                    onClick={() => deleteMutation.mutate(String(doc.id))}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload & Index Document">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            uploadMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Document Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="CS-240 Raft Consensus Reading Guide"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Lecture Notes</option>
                <option>Textbook</option>
                <option>Policy Handbook</option>
                <option>Syllabus</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Upload PDF, TXT, or Markdown File (optional if pasting notes below)
            </label>
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv,.json"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Or Paste Study Content
            </label>
            <textarea
              rows={4}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Paste lecture notes, syllabus policies, or textbook excerpts…"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Allowed Roles (RBAC ACL)</p>
            <div className="flex flex-wrap gap-3 text-xs">
              {['admin', 'principal', 'teacher', 'student'].map((role) => (
                <label key={role} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowedRoles.includes(role)}
                    onChange={() => toggleRole(role)}
                  />
                  <span className="capitalize">{role}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadMutation.isPending}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
            >
              {uploadMutation.isPending ? 'Chunking & Indexing…' : 'Index Document'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
