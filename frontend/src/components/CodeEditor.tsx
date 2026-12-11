import { useMemo } from 'react'
import { useStore } from '../store/editor'
import { charStatesOf, cursorIndexOf, ghostColor } from '../lib/metrics'

function wrongGlyph(char: string): string {
  if (char === ' ') return '\u00b7'
  if (char === '\n') return '\u21b5'
  return char
}

export default function CodeEditor() {
  const snippet = useStore((s) =>
    s.snippets.find((snip) => snip.id === s.activeId),
  )
  const cells = useStore((s) => s.cells)
  const cellsState = useStore((s) => s.cellsState)
  const typed = useStore((s) => s.session.typed)

  const code = snippet?.code ?? ''
  const target = useMemo(() => Array.from(code), [code])
  const typedChars = useMemo(() => Array.from(typed), [typed])
  const states = useMemo(() => charStatesOf(code, typed), [code, typed])
  const cursor = cursorIndexOf(states, typedChars.length)

  if (!snippet) return null

  return (
    <div
      id="code-panel"
      role="tabpanel"
      aria-label={`Kode ${snippet.title}`}
      className="min-w-0 flex-1 py-3 pl-4 pr-8 font-mono text-[13px] leading-[1.6]"
    >
      {cellsState === 'loading' ? (
        <p className="text-muted">Memuat token...</p>
      ) : (
        <pre className="whitespace-pre font-mono leading-[1.6]">
          <code>
            {target.map((char, i) => {
              const state = states[i]
              const tokenColor = cells[i]?.color
              const display =
                state === 'incorrect' ? wrongGlyph(typedChars[i]) : char

              return (
                <span
                  key={i}
                  style={
                    state === 'incorrect'
                      ? undefined
                      : { color: state === 'pending' ? ghostColor(tokenColor) : (tokenColor ?? undefined) }
                  }
                  className={
                    state === 'incorrect'
                      ? 'bg-error-bg text-error underline decoration-error decoration-wavy underline-offset-2'
                      : undefined
                  }
                >
                  {i === cursor && <span className="caret" aria-hidden="true" />}
                  {display}
                </span>
              )
            })}
          </code>
        </pre>
      )}
    </div>
  )
}
