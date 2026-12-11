export default function Gutter({
  lineCount,
  activeLine,
}: {
  lineCount: number
  activeLine: number
}) {
  const lines = Array.from({ length: lineCount }, (_, i) => i + 1)

  return (
    <div
      aria-hidden="true"
      className="shrink-0 select-none border-r border-line/40 bg-editor py-3 pl-2 pr-2 text-right font-mono text-[13px] leading-[1.6] text-muted"
    >
      {lines.map((n) => (
        <div
          key={n}
          className={
            n === activeLine
              ? 'bg-raised/60 text-bright'
              : 'text-muted/70'
          }
        >
          {n}
        </div>
      ))}
    </div>
  )
}
