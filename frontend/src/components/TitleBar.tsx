import { PanelLeft, RotateCcw } from 'lucide-react'
import { useStore } from '../store/editor'
import type { GameMode } from '../types'

const modes: { id: GameMode; label: string }[] = [
  { id: 'snippet', label: 'Snippet' },
  { id: 'time-attack', label: 'Time Attack' },
]

export default function TitleBar() {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const resetSession = useStore((s) => s.resetSession)
  const setSidebarOpen = useStore((s) => s.setSidebarOpen)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const active = useStore((s) =>
    s.snippets.find((snip) => snip.id === s.activeId),
  )

  return (
    <header className="flex items-center gap-2 border-b border-line bg-chrome px-2 md:px-3">
      <button
        type="button"
        className="tap grid place-items-center p-1 text-muted hover:text-bright md:hidden"
        aria-label={sidebarOpen ? 'Tutup panel samping' : 'Buka panel samping'}
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        data-typing-ignore
      >
        <PanelLeft size={16} aria-hidden="true" />
      </button>

      <p className="truncate text-[13px] text-bright">
        typinggame
        <span className="px-1.5 text-muted" aria-hidden="true">
          /
        </span>
        <span className="text-muted">{active?.title ?? 'memuat'}</span>
      </p>

      <div className="ml-auto flex items-center gap-1.5">
        <div
          className="flex rounded-sm border border-line"
          role="group"
          aria-label="Mode permainan"
        >
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              data-typing-ignore
              className={`tap px-2 py-0.5 text-[11px] transition-colors ${
                mode === m.id
                  ? 'bg-raised text-bright'
                  : 'text-muted hover:text-text'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={resetSession}
          data-typing-ignore
          className="tap flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-muted hover:text-bright"
        >
          <RotateCcw size={12} aria-hidden="true" />
          Reset
        </button>
      </div>
    </header>
  )
}
