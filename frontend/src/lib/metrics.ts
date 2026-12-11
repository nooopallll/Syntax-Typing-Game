export type CharState = 'pending' | 'correct' | 'incorrect'

export function netWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs < 400) return 0
  return correctChars / 5 / (elapsedMs / 60000)
}

export function rawWpm(typedChars: number, elapsedMs: number): number {
  if (elapsedMs < 400) return 0
  return typedChars / 5 / (elapsedMs / 60000)
}

export function accuracy(correctChars: number, incorrectChars: number): number {
  const total = correctChars + incorrectChars
  if (total === 0) return 100
  return (correctChars / total) * 100
}

export function durationMs(
  startedAt: number | null,
  finishedAt: number | null,
  capMs = Number.POSITIVE_INFINITY,
): number {
  if (!startedAt) return 0
  const end = finishedAt ?? Date.now()
  return Math.min(end - startedAt, capMs)
}

export function lineCol(code: string, index: number): { line: number; col: number } {
  const clamped = Math.max(0, Math.min(index, code.length))
  const before = code.slice(0, clamped)
  const lines = before.split('\n')
  return { line: lines.length, col: lines[lines.length - 1].length + 1 }
}

export function charStatesOf(code: string, typed: string): CharState[] {
  const typedChars = Array.from(typed)
  return Array.from(code, (char, i) => {
    const typedChar = typedChars[i]
    if (typedChar === undefined) return 'pending'
    return typedChar === char ? 'correct' : 'incorrect'
  })
}

export function cursorIndexOf(states: CharState[], typedLength: number): number {
  const wrong = states.indexOf('incorrect')
  return wrong === -1 ? typedLength : wrong
}

const BG = '#1e1e1e'
const GHOST_GRAY = '#9d9d9d'
const LIFT = '#cccccc'

type RGB = [number, number, number]

function parseHex(hex: string): RGB | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: RGB): string {
  const part = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

function blend(base: RGB, over: RGB, t: number): RGB {
  return [
    base[0] * (1 - t) + over[0] * t,
    base[1] * (1 - t) + over[1] * t,
    base[2] * (1 - t) + over[2] * t,
  ]
}

function luminance([r, g, b]: RGB): number {
  const lin = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrast(a: RGB, b: RGB): number {
  const l1 = luminance(a)
  const l2 = luminance(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

const bgRgb = parseHex(BG)!
const grayRgb = parseHex(GHOST_GRAY)!
const liftRgb = parseHex(LIFT)!
const ghostCache = new Map<string, string>()

export function ghostColor(color: string | null | undefined): string | undefined {
  if (!color) return undefined
  const cached = ghostCache.get(color)
  if (cached) return cached
  const rgb = parseHex(color)
  if (!rgb) return color

  let result = blend(rgb, grayRgb, 0.55)
  for (let i = 0; i < 12 && contrast(result, bgRgb) < 4.6; i++) {
    result = blend(result, liftRgb, 0.15)
  }
  const hex = toHex(result)
  ghostCache.set(color, hex)
  return hex
}
