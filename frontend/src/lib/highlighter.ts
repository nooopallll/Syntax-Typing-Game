import type { HighlighterCore } from 'shiki/core'
import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import type { Language } from '../types'
import { LANGUAGES, languageMeta } from './languages'

export interface CharCell {
  char: string
  color: string | null
}

type Token = { content: string; color?: string }

const eagerShikiIds = LANGUAGES.filter((l) => l.eager).map((l) => l.shiki) as string[]

const lazyLoaders: Record<string, () => Promise<unknown>> = {
  javascript: () => import('shiki/langs/javascript.mjs'),
  dockerfile: () => import('shiki/langs/dockerfile.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  rust: () => import('shiki/langs/rust.mjs'),
  java: () => import('shiki/langs/java.mjs'),
  c: () => import('shiki/langs/c.mjs'),
}

let highlighterPromise: Promise<HighlighterCore> | null = null

export function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [import('shiki/themes/dark-plus.mjs')],
      langs: [
        import('shiki/langs/go.mjs'),
        import('shiki/langs/typescript.mjs'),
        import('shiki/langs/python.mjs'),
        import('shiki/langs/sql.mjs'),
        import('shiki/langs/bash.mjs'),
      ],
      engine: createJavaScriptRegexEngine(),
    })
  }
  return highlighterPromise
}

async function ensureLanguage(highlighter: HighlighterCore, shikiId: string) {
  const loaded = highlighter.getLoadedLanguages()
  if (loaded.includes(shikiId)) return
  const loader = lazyLoaders[shikiId]
  if (!loader) return
  await highlighter.loadLanguage((await loader()) as never)
}

export function splitChars(code: string): CharCell[] {
  return Array.from(code).map((char) => ({ char, color: null }))
}

export async function tokenize(code: string, language: Language): Promise<CharCell[]> {
  const meta = languageMeta(language)
  if (!meta) return splitChars(code)

  const highlighter = await getHighlighter()
  await ensureLanguage(highlighter, meta.shiki)

  if (!highlighter.getLoadedLanguages().includes(meta.shiki)) {
    return splitChars(code)
  }

  const { tokens } = highlighter.codeToTokens(code, {
    lang: meta.shiki as never,
    theme: 'dark-plus',
  })

  const cells: CharCell[] = []
  tokens.forEach((line: Token[], lineIndex: number) => {
    if (lineIndex > 0) cells.push({ char: '\n', color: null })
    for (const token of line) {
      const color = token.color ?? null
      for (const char of Array.from(token.content)) {
        cells.push({ char, color })
      }
    }
  })
  return cells
}

export const eagerLanguages = eagerShikiIds
