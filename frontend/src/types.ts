import type { LanguageId } from './lib/languages'

export type Language = LanguageId
export type Difficulty = 'easy' | 'medium' | 'hard'
export type GameMode = 'snippet' | 'time-attack'
export type SessionStatus = 'READY' | 'TYPING' | 'FINISHED'
export type View = 'explorer' | 'leaderboard' | 'settings'
export type LoadState = 'loading' | 'ready' | 'error'

export interface Snippet {
  id: string
  language: Language
  difficulty: Difficulty
  title: string
  code: string
}

export interface Run {
  nickname: string
  language: string
  mode: string
  wpm: number
  accuracy: number
  created_at: string
}

export interface RunInput {
  nickname: string
  snippet_id: string
  language: string
  mode: string
  duration_ms: number
  correct_chars: number
  incorrect_chars: number
  backspace_count: number
  wpm: number
  accuracy: number
}

export interface RunResult extends RunInput {
  id: number
  created_at: string
}
