import { store } from '../app/store';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit & { isFormData?: boolean } = {}
): Promise<T> {
  const state = store.getState();
  const token = state.auth.token;
  const tenantOverride = state.auth.institutionOverride;

  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (tenantOverride) headers.set('X-Institution-Id', tenantOverride);
  if (!options.isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (res.headers.get('content-type')?.includes('text/csv')) {
    if (!res.ok) throw new ApiError('Export failed', res.status);
    return (await res.text()) as unknown as T;
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(json?.error || `Request failed (${res.status})`, res.status, json?.code);
  }
  return json as T;
}

export async function downloadCsvExport(collection: string): Promise<void> {
  const state = store.getState();
  const headers = new Headers();
  if (state.auth.token) headers.set('Authorization', `Bearer ${state.auth.token}`);
  if (state.auth.institutionOverride) headers.set('X-Institution-Id', state.auth.institutionOverride);

  const res = await fetch(`/api/entities/${collection}/export`, { headers, credentials: 'include' });
  if (!res.ok) throw new Error('Unable to export CSV');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `scholaris_${collection}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
