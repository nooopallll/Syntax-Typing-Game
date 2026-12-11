export const LANGUAGES = [
  { id: 'go', label: 'go', shiki: 'go', eager: true },
  { id: 'typescript', label: 'typescript', shiki: 'typescript', eager: true },
  { id: 'python', label: 'python', shiki: 'python', eager: true },
  { id: 'sql', label: 'sql', shiki: 'sql', eager: true },
  { id: 'bash', label: 'bash', shiki: 'bash', eager: true },
  { id: 'javascript', label: 'javascript', shiki: 'javascript', eager: false },
  { id: 'dockerfile', label: 'dockerfile', shiki: 'dockerfile', eager: false },
  { id: 'yaml', label: 'yaml', shiki: 'yaml', eager: false },
  { id: 'json', label: 'json', shiki: 'json', eager: false },
  { id: 'html', label: 'html', shiki: 'html', eager: false },
  { id: 'css', label: 'css', shiki: 'css', eager: false },
  { id: 'rust', label: 'rust', shiki: 'rust', eager: false },
  { id: 'java', label: 'java', shiki: 'java', eager: false },
  { id: 'c', label: 'c', shiki: 'c', eager: false },
] as const

export type LanguageId = (typeof LANGUAGES)[number]['id']

export type LanguageMeta = (typeof LANGUAGES)[number]

export const LANGUAGE_IDS: LanguageId[] = LANGUAGES.map((l) => l.id)

export function languageMeta(id: string): LanguageMeta | undefined {
  return LANGUAGES.find((l) => l.id === id)
}

export function languageLabel(id: string): string {
  return languageMeta(id)?.label ?? id
}
