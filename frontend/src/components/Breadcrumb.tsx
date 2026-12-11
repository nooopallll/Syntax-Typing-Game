import { ChevronRight } from 'lucide-react'
import { useStore } from '../store/editor'

export default function Breadcrumb() {
  const snippet = useStore((s) =>
    s.snippets.find((snip) => snip.id === s.activeId),
  )
  if (!snippet) return null

  const parts = ['snippets', snippet.language, snippet.title]

  return (
    <nav
      aria-label="Lokasi file"
      className="flex items-center gap-0.5 border-b border-line bg-editor px-3 py-1 text-[11px] text-muted"
    >
      {parts.map((part, i) => (
        <span key={part} className="flex items-center gap-0.5">
          {i > 0 && <ChevronRight size={11} aria-hidden="true" />}
          <span className={i === parts.length - 1 ? 'text-text' : undefined}>
            {part}
          </span>
        </span>
      ))}
      <span className="ml-2 border border-line px-1 text-[10px] text-muted">
        {snippet.difficulty}
      </span>
    </nav>
  )
}
