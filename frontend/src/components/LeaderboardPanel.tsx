import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { fetchLeaderboard } from '../lib/api'
import { useStore } from '../store/editor'
import type { Run } from '../types'

const modeLabel: Record<string, string> = {
  snippet: 'Snippet',
  'time-attack': 'Time Attack',
}

export default function LeaderboardPanel() {
  const sourceKind = useStore((s) => s.sourceKind)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [runs, setRuns] = useState<Run[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setState('loading')
    setError('')
    try {
      setRuns(await fetchLeaderboard({ limit: 10 }))
      setState('ready')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat leaderboard.')
      setState('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-baseline justify-between px-3 py-2">
        <h2 className="text-[11px] font-semibold tracking-wide text-text">
          LEADERBOARD
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          disabled={state === 'loading'}
          data-typing-ignore
          className="tap flex items-center gap-1 px-1 py-0.5 text-[10px] text-muted hover:text-bright disabled:text-muted/60"
        >
          <RefreshCw
            size={11}
            aria-hidden="true"
            className={state === 'loading' ? 'animate-spin' : undefined}
          />
          Segarkan
        </button>
      </div>

      {state === 'loading' && (
        <p role="status" className="px-3 py-2 text-xs text-muted">
          Memuat skor...
        </p>
      )}

      {state === 'error' && (
        <div role="alert" className="px-3 py-2 text-xs">
          <p className="text-text">{error}</p>
          <p className="mt-1 text-muted">
            {sourceKind === 'local'
              ? 'Snippet dimuat dari data lokal, jadi skor tidak tersedia.'
              : 'Panel ini butuh backend SQL aktif.'}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            data-typing-ignore
            className="tap mt-2 border border-line px-2 py-1 text-text hover:bg-raised"
          >
            Coba lagi
          </button>
        </div>
      )}

      {state === 'ready' && runs.length === 0 && (
        <p className="px-3 py-2 text-xs text-muted">
          Belum ada skor tersimpan. Selesaikan satu snippet lalu simpan hasilnya.
        </p>
      )}

      {state === 'ready' && runs.length > 0 && (
        <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {runs.map((run, i) => (
            <li
              key={`${run.nickname}-${run.created_at}-${i}`}
              className="flex items-baseline gap-2 border-b border-line/60 px-1 py-1.5 text-[11px]"
            >
              <span className="w-4 shrink-0 text-muted tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-text">{run.nickname}</span>
                <span className="block truncate text-[10px] text-muted">
                  {run.language} · {modeLabel[run.mode] ?? run.mode}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-bright">
                {run.wpm.toFixed(1)}
              </span>
              <span className="w-11 shrink-0 text-right tabular-nums text-muted">
                {run.accuracy.toFixed(1)}%
              </span>
            </li>
          ))}
        </ol>
      )}

      <p className="border-t border-line px-3 py-2 text-[10px] text-muted">
        Data dari GET /api/leaderboard. Kolom kanan: WPM dan akurasi. Top 10
        semua bahasa dan mode.
      </p>
    </div>
  )
}
