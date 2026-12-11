import { Files, Settings, Trophy } from 'lucide-react'
import { useStore } from '../store/editor'
import type { View } from '../types'

const items: { id: View; label: string; Icon: typeof Files }[] = [
  { id: 'explorer', label: 'Explorer', Icon: Files },
  { id: 'leaderboard', label: 'Leaderboard', Icon: Trophy },
  { id: 'settings', label: 'Settings', Icon: Settings },
]

export default function ActivityBar() {
  const view = useStore((s) => s.view)
  const setView = useStore((s) => s.setView)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const setSidebarOpen = useStore((s) => s.setSidebarOpen)

  return (
    <nav
      aria-label="Panel aplikasi"
      className="flex flex-col items-center gap-1 border-r border-line bg-chrome py-2"
    >
      {items.map(({ id, label, Icon }) => {
        const active = view === id
        return (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            data-typing-ignore
            onClick={() => {
              if (active && sidebarOpen) setSidebarOpen(false)
              else setView(id)
            }}
            className={`tap relative grid h-10 w-10 place-items-center ${
              active ? 'text-bright' : 'text-muted hover:text-text'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute left-0 h-6 w-0.5 bg-accent ${
                active && sidebarOpen ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <Icon size={19} aria-hidden="true" strokeWidth={1.6} />
          </button>
        )
      })}
    </nav>
  )
}
