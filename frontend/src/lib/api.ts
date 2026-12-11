import type { Run, RunInput, RunResult, Snippet } from '../types'

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8082'

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit, timeout = 2500): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(BASE + path, { ...init, signal: ctrl.signal })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      const message =
        body && typeof body.error === 'string' ? body.error : `HTTP ${res.status}`
      throw new ApiError(translateError(message))
    }
    return body as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Tidak bisa menghubungi server. Cek backend menyala dan origin frontend diizinkan (CORS).')
  } finally {
    clearTimeout(timer)
  }
}

export interface SnippetFilter {
  lang?: string
  difficulty?: string
}

export const fetchSnippets = ({ lang = '', difficulty = '' }: SnippetFilter = {}) => {
  const params = new URLSearchParams()
  if (lang) params.set('lang', lang)
  if (difficulty) params.set('difficulty', difficulty)
  const query = params.toString()
  return request<Snippet[]>(`/api/snippets${query ? `?${query}` : ''}`)
}

export interface LeaderboardFilter {
  lang?: string
  mode?: string
  limit?: number
}

export const fetchLeaderboard = ({
  lang = '',
  mode = '',
  limit = 10,
}: LeaderboardFilter = {}) => {
  const params = new URLSearchParams({ limit: String(limit) })
  if (lang) params.set('lang', lang)
  if (mode) params.set('mode', mode)
  return request<Run[]>(`/api/leaderboard?${params.toString()}`)
}

export const submitRun = (input: RunInput) =>
  request<RunResult>(
    '/api/runs',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    5000,
  )

const messages: Record<string, string> = {
  'invalid JSON body': 'Data skor tidak valid.',
  'snippet not found': 'Snippet tidak ditemukan di server.',
  'nickname must be 2-30 chars: letters, digits, _ . -':
    'Nickname 2-30 karakter: huruf, angka, titik, garis bawah, atau strip.',
  'accuracy must be between 0 and 100': 'Nilai akurasi di luar rentang.',
  'backspace_count exceeds total typed chars': 'Data backspace tidak konsisten.',
}

function translateError(message: string): string {
  if (messages[message]) return messages[message]
  if (message.startsWith('wpm') || message.startsWith('duration_ms')) {
    return 'Skor ditolak validasi server: durasi atau WPM tidak konsisten.'
  }
  return message
}
