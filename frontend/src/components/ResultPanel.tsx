import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useStore } from '../store/editor'
import { accuracy, durationMs, netWpm, rawWpm } from '../lib/metrics'
import { submitRun } from '../lib/api'
import type { RunInput } from '../types'

const NICKNAME_PATTERN = /^[A-Za-z0-9_.-]{2,30}$/
const DEFAULT_NICKNAME = 'guest_coder'

function loadNickname(): string {
  try {
    return localStorage.getItem('typinggame.nickname') ?? DEFAULT_NICKNAME
  } catch {
    return DEFAULT_NICKNAME
  }
}

function saveNickname(name: string) {
  try {
    localStorage.setItem('typinggame.nickname', name)
  } catch {
    // localStorage diblokir; nickname hanya berlaku untuk sesi ini
  }
}

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'error'; message: string }

export default function ResultPanel() {
  const status = useStore((s) => s.session.status)
  const snippet = useStore((s) => s.snippets.find((snip) => snip.id === s.activeId))
  const session = useStore((s) => s.session)
  const mode = useStore((s) => s.mode)
  const resetSession = useStore((s) => s.resetSession)
  const next = useStore((s) => s.nextSnippet)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const [nickname, setNickname] = useState(loadNickname)
  const [state, setState] = useState<SaveState>({ kind: 'idle' })
  const [touched, setTouched] = useState(false)

  const open = status === 'FINISHED' && Boolean(snippet)

  const result = useMemo(() => {
    if (!snippet) return null
    const elapsed = durationMs(session.startedAt, session.finishedAt)
    const typedCount = session.correctEvents + session.wrongEvents
    return {
      elapsed,
      net: netWpm(session.correctEvents, elapsed),
      raw: rawWpm(typedCount, elapsed),
      accuracy: accuracy(session.correctEvents, session.wrongEvents),
    }
  }, [snippet, session])

  const nicknameValid = NICKNAME_PATTERN.test(nickname)
  const canSave = result !== null && result.elapsed >= 1000

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) {
      setState({ kind: 'idle' })
      setTouched(false)
    }
  }, [open])

  const close = useCallback(() => {
    resetSession()
  }, [resetSession])

  async function handleSave() {
    if (!snippet || !result) return
    setTouched(true)
    if (!nicknameValid || nickname.length < 2) return
    const payload: RunInput = {
      nickname,
      snippet_id: snippet.id,
      language: snippet.language,
      mode,
      duration_ms: Math.round(result.elapsed),
      correct_chars: session.correctEvents,
      incorrect_chars: session.wrongEvents,
      backspace_count: session.backspaces,
      wpm: Math.round(result.net * 100) / 100,
      accuracy: Math.round(result.accuracy * 100) / 100,
    }
    setState({ kind: 'saving' })
    try {
      await submitRun(payload)
      saveNickname(nickname)
      setState({ kind: 'saved' })
    } catch (error) {
      setState({
        kind: 'error',
        message: error instanceof Error ? error.message : 'Gagal menyimpan skor.',
      })
    }
  }

  if (!snippet || !result) return null

  const stats = [
    { label: 'Net WPM', value: result.net.toFixed(1) },
    { label: 'Raw WPM', value: result.raw.toFixed(1) },
    { label: 'Akurasi', value: `${result.accuracy.toFixed(1)}%` },
    { label: 'Durasi', value: formatDuration(result.elapsed) },
    { label: 'Error', value: String(session.wrongEvents) },
    { label: 'Backspace', value: String(session.backspaces) },
  ]

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClose={() => {
        if (status === 'FINISHED') close()
      }}
      aria-labelledby="result-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] border border-line bg-chrome p-0 text-text backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h2 id="result-title" className="text-[13px] text-bright">
          Sesi selesai
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label="Tutup hasil"
          className="tap grid place-items-center p-1 text-muted hover:text-bright"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      <p className="border-b border-line px-4 py-2 text-[11px] text-muted">
        {snippet.title} · {snippet.language} ·{' '}
        {mode === 'snippet' ? 'Snippet' : 'Time Attack'} · {snippet.difficulty}
      </p>

      <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-chrome px-4 py-2.5">
            <dt className="text-[10px] text-muted">{stat.label}</dt>
            <dd className="font-mono text-[15px] tabular-nums text-bright">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-line px-4 py-3">
        <label htmlFor="nickname" className="block text-[11px] text-text">
          Nickname untuk leaderboard
        </label>
        <p id="nickname-hint" className="mb-1.5 text-[10px] text-muted">
          Opsional. 2-30 karakter: huruf, angka, titik, garis bawah, strip.
        </p>
        <div className="flex gap-1.5">
          <input
            id="nickname"
            name="nickname"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value)
              if (state.kind !== 'idle') setState({ kind: 'idle' })
            }}
            onBlur={() => setTouched(true)}
            aria-describedby="nickname-hint nickname-error"
            aria-invalid={touched && !nicknameValid}
            autoComplete="off"
            spellCheck={false}
            maxLength={30}
            className="min-w-0 flex-1 border border-line bg-editor px-2 py-1 font-mono text-[12px] text-bright"
          />
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={!canSave || state.kind === 'saving' || state.kind === 'saved'}
            className="tap shrink-0 border border-accent bg-accent-deep px-2.5 py-1 text-[11px] text-white disabled:cursor-not-allowed disabled:border-line disabled:bg-raised disabled:text-muted"
          >
            {state.kind === 'saving'
              ? 'Menyimpan...'
              : state.kind === 'saved'
                ? 'Tersimpan'
                : 'Simpan skor'}
          </button>
        </div>

        <p id="nickname-error" className="mt-1.5 min-h-4 text-[10px]">
          {touched && !nicknameValid && (
            <span className="text-error">
              Nickname tidak valid. Gunakan 2-30 karakter yang diizinkan.
            </span>
          )}
          {!canSave && (
            <span className="text-muted">
              Durasi minimal 1 detik agar skor bisa disimpan.
            </span>
          )}
          {state.kind === 'saved' && (
            <span className="text-text">Skor tersimpan di leaderboard.</span>
          )}
          {state.kind === 'error' && (
            <span role="alert" className="text-error">
              {state.message}
            </span>
          )}
        </p>

        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            onClick={close}
            className="tap flex-1 border border-line px-2 py-1.5 text-[12px] text-text hover:bg-raised"
          >
            Ulangi
          </button>
          <button
            type="button"
            onClick={next}
            className="tap flex-1 border border-line px-2 py-1.5 text-[12px] text-text hover:bg-raised"
          >
            Snippet berikutnya
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="visually-hidden">
        {state.kind === 'saved'
          ? 'Skor tersimpan'
          : state.kind === 'saving'
            ? 'Menyimpan skor'
            : ''}
      </p>
    </dialog>
  )
}
