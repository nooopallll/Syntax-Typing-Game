import { ChevronDown, ChevronRight, FileCode2 } from 'lucide-react'
import { useStore } from '../store/editor'
import { LANGUAGES } from '../lib/languages'

export default function FileExplorer() {
  const snippets = useStore((s) => s.snippets)
  const sourceKind = useStore((s) => s.sourceKind)
  const sourceState = useStore((s) => s.sourceState)
  const loadSnippets = useStore((s) => s.loadSnippets)
  const activeId = useStore((s) => s.activeId)
  const selectSnippet = useStore((s) => s.selectSnippet)
  const collapsed = useStore((s) => s.collapsedFolders)
  const toggleFolder = useStore((s) => s.toggleFolder)

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-baseline justify-between px-3 py-2">
        <h2 className="text-[11px] font-semibold tracking-wide text-text">
          SNIPPETS
        </h2>
        {sourceKind === 'local' && sourceState === 'ready' ? (
          <button
            type="button"
            onClick={() => void loadSnippets()}
            data-typing-ignore
            className="tap px-1 py-0.5 text-[10px] text-accent hover:underline"
          >
            lokal · coba API
          </button>
        ) : (
          <span className="text-[10px] text-muted" title="Sumber data snippet">
            {sourceState === 'loading' ? 'memuat' : 'backend'}
          </span>
        )}
      </div>

      {sourceState === 'loading' && (
        <p role="status" className="px-3 py-2 text-xs text-muted">
          Memuat snippet...
        </p>
      )}

      {sourceState === 'ready' && snippets.length === 0 && (
        <p className="px-3 py-2 text-xs text-muted">
          Belum ada snippet. Jalankan seed backend atau muat ulang.
        </p>
      )}

      <ul className="min-h-0 flex-1 overflow-y-auto pb-2">
        {LANGUAGES.map(({ id: language, label }) => {
          const files = snippets.filter((s) => s.language === language)
          if (!files.length) return null
          const open = !collapsed[language]
          return (
            <li key={language}>
              <button
                type="button"
                onClick={() => toggleFolder(language)}
                aria-expanded={open}
                data-typing-ignore
                className="tap flex w-full items-center gap-1 px-2 py-1 text-left text-[12px] text-text hover:bg-raised"
              >
                {open ? (
                  <ChevronDown size={13} aria-hidden="true" />
                ) : (
                  <ChevronRight size={13} aria-hidden="true" />
                )}
                <span className="font-medium">{label}</span>
                <span className="ml-auto text-[10px] text-muted">
                  {files.length}
                </span>
              </button>

              {open && (
                <ul>
                  {files.map((file) => {
                    const current = file.id === activeId
                    return (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => selectSnippet(file.id)}
                          aria-current={current ? 'true' : undefined}
                          data-typing-ignore
                          className={`tap flex w-full items-center gap-1.5 py-1 pl-7 pr-2 text-left text-[12px] transition-colors ${
                            current
                              ? 'bg-tabline text-bright'
                              : 'text-muted hover:bg-raised hover:text-text'
                          }`}
                        >
                          <FileCode2
                            size={13}
                            aria-hidden="true"
                            className={current ? 'text-accent' : 'text-muted'}
                          />
                          <span className="truncate">{file.title}</span>
                          <span className="ml-auto shrink-0 text-[10px] text-muted">
                            {file.difficulty}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
