import { useStore } from '../store/editor'
import Breadcrumb from './Breadcrumb'
import CodeEditor from './CodeEditor'
import EditorTabs from './EditorTabs'
import Gutter from './Gutter'
import { lineCol } from '../lib/metrics'

export default function EditorArea() {
  const sourceState = useStore((s) => s.sourceState)
  const cellsState = useStore((s) => s.cellsState)
  const snippet = useStore((s) =>
    s.snippets.find((snip) => snip.id === s.activeId),
  )
  const session = useStore((s) => s.session)
  const selectSnippet = useStore((s) => s.selectSnippet)
  const snippets = useStore((s) => s.snippets)
  const pos = snippet
    ? lineCol(snippet.code, session.typed.length)
    : { line: 1, col: 1 }

  return (
    <section
      aria-label="Editor"
      className="flex min-h-0 min-w-0 flex-col bg-editor"
    >
      <EditorTabs />
      <Breadcrumb />

      {sourceState === 'loading' && (
        <p role="status" className="px-4 py-3 text-xs text-muted">
          Menyiapkan editor...
        </p>
      )}

      {sourceState === 'ready' && !snippet && (
        <div className="px-4 py-3 text-xs">
          <p className="text-text">Tidak ada file terbuka.</p>
          {snippets.length > 0 && (
            <button
              type="button"
              onClick={() => selectSnippet(snippets[0].id)}
              data-typing-ignore
              className="tap mt-2 border border-line px-2 py-1 text-text hover:bg-raised"
            >
              Buka {snippets[0].title}
            </button>
          )}
        </div>
      )}

      {snippet && (
        <div className="flex min-h-0 flex-1 flex-col">
          {cellsState === 'loading' && (
            <p role="status" className="px-4 py-2 text-xs text-muted">
              Menyorot sintaks...
            </p>
          )}
          <div className="min-h-0 flex-1 overflow-auto">
            <div className="flex min-w-max">
              <Gutter
                lineCount={snippet.code.split('\n').length}
                activeLine={pos.line}
              />
              <CodeEditor />
            </div>
          </div>
          <p className="border-t border-line px-3 py-1 text-[10px] text-muted">
            {cellsState === 'ready'
              ? 'Token warna dari Shiki (Dark+).'
              : cellsState === 'plain'
                ? 'Sorotan sintaks gagal dimuat; menampilkan teks polos.'
                : ''}
          </p>
        </div>
      )}
    </section>
  )
}
