import { create } from 'zustand'
import type {
  GameMode,
  Language,
  LoadState,
  SessionStatus,
  Snippet,
  View,
} from '../types'
import { fetchSnippets } from '../lib/api'
import { fallbackSnippets } from '../lib/fallback-snippets'
import { splitChars, tokenize, type CharCell } from '../lib/highlighter'

interface Settings {
  sound: boolean
  indent: 2 | 4
}

export const TIME_ATTACK_MS = 60_000

interface Session {
  typed: string
  correctEvents: number
  wrongEvents: number
  backspaces: number
  startedAt: number | null
  finishedAt: number | null
  status: SessionStatus
}

const emptySession: Session = {
  typed: '',
  correctEvents: 0,
  wrongEvents: 0,
  backspaces: 0,
  startedAt: null,
  finishedAt: null,
  status: 'READY',
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem('typinggame.settings')
    if (raw) return { sound: false, indent: 2, ...JSON.parse(raw) }
  } catch {
    // localStorage diblokir; pakai default
  }
  return { sound: false, indent: 2 }
}

function persistSettings(settings: Settings) {
  try {
    localStorage.setItem('typinggame.settings', JSON.stringify(settings))
  } catch {
    // penyimpanan diblokir; preferensi hanya berlaku untuk sesi ini
  }
}

function initialSidebarOpen(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia('(min-width: 768px)').matches
}

const difficultyRank: Record<string, number> = { easy: 0, medium: 1, hard: 2 }

function pickDefaultId(snippets: Snippet[]): string | null {
  if (!snippets.length) return null
  const sorted = [...snippets].sort(
    (a, b) =>
      difficultyRank[a.difficulty] - difficultyRank[b.difficulty] ||
      a.language.localeCompare(b.language) ||
      a.id.localeCompare(b.id),
  )
  return sorted[0].id
}

function pickNext(snippets: Snippet[], activeId: string | null): Snippet | null {
  if (!snippets.length) return null
  const current = snippets.find((s) => s.id === activeId)
  const sameLan = snippets.filter((s) => s.language === current?.language)
  const pool = sameLan.length > 1 ? sameLan : snippets
  const at = pool.findIndex((s) => s.id === activeId)
  return pool[(at + 1) % pool.length] ?? pool[0]
}

type SetState = (partial: Partial<Store>) => void
type GetState = () => Store

function loadSnippet(id: string, session: Session, set: SetState, get: GetState) {
  set({ activeId: id, session, cells: [], cellsState: 'loading' })
  const snippet = get().snippets.find((s) => s.id === id)
  if (!snippet) return
  tokenize(snippet.code, snippet.language)
    .then((cells) => {
      if (get().activeId !== id) return
      if (cells.length === Array.from(snippet.code).length) {
        set({ cells, cellsState: 'ready' })
      } else {
        set({ cells: splitChars(snippet.code), cellsState: 'plain' })
      }
    })
    .catch(() => {
      if (get().activeId !== id) return
      set({ cells: splitChars(snippet.code), cellsState: 'plain' })
    })
}

interface Store {
  snippets: Snippet[]
  sourceKind: 'backend' | 'local'
  sourceState: LoadState
  activeId: string | null
  view: View
  mode: GameMode
  sidebarOpen: boolean
  collapsedFolders: Record<string, boolean>
  settings: Settings
  session: Session
  cells: CharCell[]
  cellsState: 'loading' | 'ready' | 'plain'

  loadSnippets: () => Promise<void>
  selectSnippet: (id: string) => void
  setView: (view: View) => void
  setMode: (mode: GameMode) => void
  setSidebarOpen: (open: boolean) => void
  toggleFolder: (language: Language) => void
  resetSession: () => void
  setSound: (on: boolean) => void
  setIndent: (size: 2 | 4) => void
  typeChar: (char: string) => 'correct' | 'incorrect' | 'finished' | null
  typeTab: () => void
  backspace: () => void
  nextSnippet: () => void
  tick: () => void
}

export const useStore = create<Store>((set, get) => ({
  snippets: [],
  sourceKind: 'local',
  sourceState: 'loading',
  activeId: null,
  view: 'explorer',
  mode: 'snippet',
  sidebarOpen: initialSidebarOpen(),
  collapsedFolders: {},
  settings: loadSettings(),
  session: emptySession,
  cells: [],
  cellsState: 'loading',

  loadSnippets: async () => {
    set({ sourceState: 'loading' })
    try {
      const snippets = await fetchSnippets()
      if (!snippets.length) throw new Error('kosong')
      set({ snippets, sourceKind: 'backend', sourceState: 'ready' })
    } catch {
      set({ snippets: fallbackSnippets, sourceKind: 'local', sourceState: 'ready' })
    }
    const { activeId, snippets } = get()
    if (!activeId && snippets.length) {
      const defaultId = pickDefaultId(snippets)
      if (defaultId) get().selectSnippet(defaultId)
    }
  },

  selectSnippet: (id) => {
    loadSnippet(id, emptySession, set, get)
  },

  setView: (view) => set({ view, sidebarOpen: true }),
  setMode: (mode) => set({ mode, session: emptySession }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  toggleFolder: (language) =>
    set((s) => ({
      collapsedFolders: {
        ...s.collapsedFolders,
        [language]: !s.collapsedFolders[language],
      },
    })),

  resetSession: () => set({ session: emptySession }),

  setSound: (on) =>
    set((s) => {
      const settings = { ...s.settings, sound: on }
      persistSettings(settings)
      return { settings }
    }),

  setIndent: (size) =>
    set((s) => {
      const settings = { ...s.settings, indent: size }
      persistSettings(settings)
      return { settings }
    }),

  typeChar: (char) => {
    const { snippets, activeId, session, mode } = get()
    const snippet = snippets.find((s) => s.id === activeId)
    if (!snippet || session.status === 'FINISHED') return null
    const target = snippet.code
    const idx = session.typed.length
    if (idx >= target.length) return null
    if (!target.startsWith(session.typed)) return null

    const expected = target[idx]
    const next: Session = {
      ...session,
      typed: session.typed + char,
      startedAt: session.startedAt ?? Date.now(),
      status: 'TYPING',
    }
    const correct = char === expected
    if (correct) {
      next.correctEvents += 1
      if (expected === '\n') {
        let i = idx + 1
        while (i < target.length && target[i] === ' ') i++
        const auto = i - (idx + 1)
        if (auto > 0) {
          next.typed += ' '.repeat(auto)
          next.correctEvents += auto
        }
      }
    } else {
      next.wrongEvents += 1
    }

    if (next.typed.length === target.length && next.typed === target) {
      if (mode === 'snippet') {
        next.status = 'FINISHED'
        next.finishedAt = Date.now()
        set({ session: next })
        return 'finished'
      }
      const following = pickNext(snippets, activeId)
      if (following) {
        loadSnippet(following.id, { ...next, typed: '' }, set, get)
      } else {
        set({ session: next })
      }
      return 'correct'
    }

    set({ session: next })
    return correct ? 'correct' : 'incorrect'
  },

  typeTab: () => {
    const { snippets, activeId, session, settings, typeChar } = get()
    const snippet = snippets.find((s) => s.id === activeId)
    if (!snippet) return
    const idx = session.typed.length
    if (snippet.code.slice(idx, idx + settings.indent) !== ' '.repeat(settings.indent))
      return
    for (let i = 0; i < settings.indent; i++) typeChar(' ')
  },

  backspace: () => {
    const { session, activeId, snippets } = get()
    if (!session.typed.length || session.status === 'FINISHED') return
    const snippet = snippets.find((s) => s.id === activeId)
    if (!snippet) return
    const typed = session.typed.slice(0, -1)
    const nowCorrect = snippet.code.startsWith(typed)
    set({
      session: {
        ...session,
        typed,
        backspaces: session.backspaces + 1,
        status: nowCorrect && typed.length === 0 ? 'READY' : 'TYPING',
      },
    })
  },

  nextSnippet: () => {
    const { snippets, activeId } = get()
    const following = pickNext(snippets, activeId)
    if (following) get().selectSnippet(following.id)
  },

  tick: () => {
    const { session, mode } = get()
    if (mode !== 'time-attack' || session.status !== 'TYPING' || !session.startedAt)
      return
    if (Date.now() - session.startedAt >= TIME_ATTACK_MS) {
      set({ session: { ...session, status: 'FINISHED', finishedAt: Date.now() } })
    }
  },
}))

