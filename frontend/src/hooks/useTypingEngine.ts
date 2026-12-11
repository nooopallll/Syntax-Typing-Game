import { useEffect, useMemo } from 'react'
import { useStore } from '../store/editor'
import {
  accuracy,
  charStatesOf,
  cursorIndexOf,
  durationMs,
  lineCol,
  netWpm,
  rawWpm,
} from '../lib/metrics'
import { useSoundEffect } from './useSoundEffect'
import { TIME_ATTACK_MS } from '../store/editor'

export interface TypingMetrics {
  netWpm: number
  rawWpm: number
  accuracy: number
  line: number
  col: number
  elapsedMs: number
  remainingMs: number | null
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (el.isContentEditable) return true
  return Boolean(el.closest?.('[data-typing-ignore]'))
}

export function useTypingEngine() {
  const sound = useSoundEffect()

  const typed = useStore((s) => s.session.typed)
  const status = useStore((s) => s.session.status)
  const startedAt = useStore((s) => s.session.startedAt)
  const finishedAt = useStore((s) => s.session.finishedAt)
  const correctEvents = useStore((s) => s.session.correctEvents)
  const wrongEvents = useStore((s) => s.session.wrongEvents)
  const mode = useStore((s) => s.mode)
  const code = useStore(
    (s) => s.snippets.find((snip) => snip.id === s.activeId)?.code ?? '',
  )

  const charStates = useMemo(() => charStatesOf(code, typed), [code, typed])
  const cursorIndex = useMemo(
    () => cursorIndexOf(charStates, Array.from(typed).length),
    [charStates, typed],
  )

  // ponytail: metrik dihitung di sini dan di StatusBar dari helper yang sama;
  // satukan lewat store bila angka mulai menyimpang.
  const metrics = useMemo<TypingMetrics>(() => {
    const cap = mode === 'time-attack' ? TIME_ATTACK_MS : Number.POSITIVE_INFINITY
    const elapsed = durationMs(startedAt, finishedAt, cap)
    const typedCount = Array.from(typed).length
    const pos = lineCol(code, cursorIndex)
    return {
      netWpm: netWpm(correctEvents, elapsed),
      rawWpm: rawWpm(typedCount, elapsed),
      accuracy: accuracy(correctEvents, wrongEvents),
      line: pos.line,
      col: pos.col,
      elapsedMs: elapsed,
      remainingMs:
        mode === 'time-attack'
          ? status === 'FINISHED'
            ? 0
            : Math.max(0, TIME_ATTACK_MS - elapsed)
          : null,
    }
  }, [
    mode,
    startedAt,
    finishedAt,
    correctEvents,
    wrongEvents,
    typed,
    status,
    code,
    cursorIndex,
  ])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.isComposing) return

      const state = useStore.getState()
      if (e.key === 'Escape') {
        e.preventDefault()
        state.resetSession()
        if (window.matchMedia('(max-width: 767px)').matches) {
          state.setSidebarOpen(false)
        }
        return
      }
      if (isTypingTarget(e.target)) return
      if (state.session.status === 'FINISHED') return

      if (state.session.typed.length && e.key === 'Backspace') {
        e.preventDefault()
        state.backspace()
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        state.typeTab()
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        const result = state.typeChar('\n')
        if (result === 'correct') sound.playKey()
        else if (result === 'incorrect') sound.playError()
        else if (result === 'finished') sound.playFinish()
        return
      }
      if (e.key.length === 1) {
        e.preventDefault()
        const result = state.typeChar(e.key)
        if (result === 'correct') sound.playKey()
        else if (result === 'incorrect') sound.playError()
        else if (result === 'finished') sound.playFinish()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sound])

  useEffect(() => {
    if (mode !== 'time-attack') return
    const id = setInterval(() => {
      const before = useStore.getState().session.status
      useStore.getState().tick()
      const after = useStore.getState().session.status
      if (before === 'TYPING' && after === 'FINISHED') sound.playFinish()
    }, 250)
    return () => clearInterval(id)
  }, [mode, sound])

  return { charStates, cursorIndex, metrics }
}
