import useMediaQuery from '../lib/useMediaQuery'
import { useStore } from '../store/editor'
import FileExplorer from './FileExplorer'
import LeaderboardPanel from './LeaderboardPanel'
import SettingsPanel from './SettingsPanel'

const headings = {
  explorer: 'Explorer',
  leaderboard: 'Leaderboard',
  settings: 'Settings',
} as const

export default function Sidebar() {
  const view = useStore((s) => s.view)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const setSidebarOpen = useStore((s) => s.setSidebarOpen)
  const isDesktop = useMediaQuery('(min-width: 768px)')

  const content =
    view === 'explorer' ? (
      <FileExplorer />
    ) : view === 'leaderboard' ? (
      <LeaderboardPanel />
    ) : (
      <SettingsPanel />
    )

  if (isDesktop) {
    if (!sidebarOpen) return null
    return (
      <aside
        aria-label={headings[view]}
        className="flex w-64 min-h-0 flex-col border-r border-line bg-chrome"
      >
        {content}
      </aside>
    )
  }

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup panel samping"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-x-0 bottom-[22px] top-[57px] z-20 bg-black/60"
          data-typing-ignore
        />
      )}
      <aside
        aria-label={headings[view]}
        className={`fixed bottom-[22px] left-12 top-[57px] z-30 flex w-[min(18rem,calc(100vw-3rem))] flex-col border-r border-line bg-chrome transition-transform duration-150 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-[calc(100%+3rem)]'
        }`}
        inert={!sidebarOpen}
      >
        {content}
      </aside>
    </>
  )
}
