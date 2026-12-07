/**
 * API client for communicating with the Express + SQLite backend.
 */

const API_BASE = '/api'
const TOKEN_KEY = 'cic_token'

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    /* ignore storage errors */
  }
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401 && !path.startsWith('/auth/signin') && !path.startsWith('/auth/signup')) {
    setAuthToken(null)
    localStorage.removeItem('cic_user')
    window.dispatchEvent(new Event('cic:unauthorized'))
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || res.statusText)
  }
  return res.json()
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
}

export async function apiDownload(path: string, filename: string): Promise<void> {
  const token = getAuthToken()
  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, { headers })
  if (res.status === 401) {
    setAuthToken(null)
    localStorage.removeItem('cic_user')
    window.dispatchEvent(new Event('cic:unauthorized'))
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || res.statusText)
  }

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function clearUserLocalCache(): void {
  const keysToKeep = new Set(['cic_theme', 'i18nextLng'])
  const toRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('cic_') && !keysToKeep.has(k)) {
      toRemove.push(k)
    }
  }
  for (const k of toRemove) {
    localStorage.removeItem(k)
  }
}

// Legacy compatibility no-ops/helpers for any remaining storage.ts callers (e.g. ChatPage / BetaTestGuidePage)
export function apiSyncAdd(_storeKey: string, _item: any): void {}
export function apiSyncUpdate(_storeKey: string, _id: string, _data: any): void {}
export function apiSyncRemove(_storeKey: string, _id: string): void {}
export function apiSyncValue(key: string, value: unknown, _userId?: string): void {
  if (['chat_groups', 'beta_feedback', 'checkins'].includes(key)) {
    api.put(`/store/${key}`, { value }).catch(() => {})
  }
}
export function apiSyncSet(_key: string, _values: string[], _userId?: string): void {}
