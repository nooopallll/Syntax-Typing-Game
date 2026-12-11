import { FileCode2, X } from 'lucide-react'
import { useStore } from '../store/editor'

export default function EditorTabs() {
  const snippet = useStore((s) =>
    s.snippets.find((snip) => snip.id === s.activeId),
  )
  const status = useStore((s) => s.session.status)
  const resetSession = useStore((s) => s.resetSession)
  const unfinished = status !== 'FINISHED'

  if (!snippet) return null

  return (
    <div
      role="tablist"
      aria-label="File terbuka"
      className="flex items-stretch border-b border-line bg-chrome"
    >
      <div
        role="tab"
        aria-selected="true"
        aria-controls="code-panel"
        className="flex items-center gap-1.5 border-t border-r border-line border-t-accent bg-editor px-2.5 py-1.5 text-[12px] text-bright"
      >
        <FileCode2 size={13} aria-hidden="true" className="text-accent" />
        <span>{snippet.title}</span>
        {unfinished && (
          <span className="text-accent" aria-label="Belum selesai">
            ●
          </span>
        )}
        <button
          type="button"
          onClick={resetSession}
          aria-label={`Ulangi ${snippet.title}`}
          data-typing-ignore
          className="tap ml-1 grid place-items-center p-0.5 text-muted hover:text-bright"
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
