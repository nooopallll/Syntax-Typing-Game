import { useEffect, useMemo, useState } from 'react'
import { TIME_ATTACK_MS, useStore } from '../store/editor'
import {
  accuracy,
  charStatesOf,
  cursorIndexOf,
  durationMs,
  lineCol,
  netWpm,
} from '../lib/metrics'

export default function StatusBar() {
  const status = useStore((s) => s.session.status)
  const typed = useStore((s) => s.session.typed)
  const correctEvents = useStore((s) => s.session.correctEvents)
  const wrongEvents = useStore((s) => s.session.wrongEvents)
  const backspaces = useStore((s) => s.session.backspaces)
  const startedAt = useStore((s) => s.session.startedAt)
  const finishedAt = useStore((s) => s.session.finishedAt)
  const mode = useStore((s) => s.mode)
  const code = useStore(
    (s) => s.snippets.find((snip) => snip.id === s.activeId)?.code ?? '',
  )
  const language = useStore(
    (s) => s.snippets.find((snip) => snip.id === s.activeId)?.language ?? '',
  )

  const isRunningTimeAttack = mode === 'time-attack' && status === 'TYPING'
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!isRunningTimeAttack) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [isRunningTimeAttack])

  const position = useMemo(() => {
    const states = charStatesOf(code, typed)
    const cursor = cursorIndexOf(states, Array.from(typed).length)
    return lineCol(code, cursor)
  }, [code, typed])

  const elapsed = useMemo(() => {
    const cap = mode === 'time-attack' ? TIME_ATTACK_MS : Number.POSITIVE_INFINITY
    const end = mode === 'time-attack' && !finishedAt ? now : finishedAt
    return durationMs(startedAt, end ?? null, cap)
  }, [mode, startedAt, finishedAt, now])

  const speed = netWpm(correctEvents, elapsed)
  const acc = accuracy(correctEvents, wrongEvents)
  const remaining =
    mode !== 'time-attack'
      ? null
      : status === 'FINISHED'
        ? 0
        : Math.max(0, TIME_ATTACK_MS - elapsed)

  return (
    <footer
      className="flex items-center gap-3 bg-accent-deep px-2 text-[11px] text-white"
      aria-label="Status sesi"
    >
      <span className="font-semibold tracking-wide">{status}</span>

      <span aria-label={`Kesalahan ${wrongEvents}`}>err {wrongEvents}</span>
      <span className="hidden sm:inline" aria-label={`Backspace ${backspaces}`}>
        ⌫ {backspaces}
      </span>

      <span
        className="ml-auto tabular-nums"
        aria-label={`Kecepatan ${speed.toFixed(1)} kata per menit`}
      >
        {speed.toFixed(1)} wpm
      </span>
      <span
        className="tabular-nums"
        aria-label={`Akurasi ${acc.toFixed(1)} persen`}
      >
        {acc.toFixed(1)}%
      </span>
      <span
        className="hidden tabular-nums sm:inline"
        aria-label={`Baris ${position.line}, kolom ${position.col}`}
      >
        Ln {position.line}, Col {position.col}
      </span>
      {remaining !== null && (
        <span className="tabular-nums" aria-label="Sisa waktu">
          {Math.ceil(remaining / 1000)}s
        </span>
      )}
      <span className="hidden md:inline">{language}</span>
      <span className="hidden md:inline">UTF-8</span>
    </footer>
  )
}
