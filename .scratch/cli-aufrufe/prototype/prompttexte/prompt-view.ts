/**
 * Reine Logik des Reiters „Prompt-Texte“ (cli-aufrufe/24): Gruppen der Liste aus dem Präfix der Kennung, Filter,
 * Zustand je Text und Sprache und welche gesperrten Teile ein Entwurf noch trägt. Ohne Vue; beim Bau (25) nach
 * `src/renderer/src/workflow/prompt-texts.ts` mit Tests als `*.node.test.ts`.
 */
import type { Language } from '@src/shared/i18n'
import { placeholdersIn } from '@src/shared/prompts/catalogue'
import type { PromptTextView } from '@src/shared/prompts/prompt-file'
import type { PromptTextId } from '@src/shared/prompts/texts/ids'

/** Die Gruppen in der Folge der Liste; die Kennung bestimmt die Gruppe über ihr erstes Glied. */
export const GROUPS = [
  'block',
  'turn',
  'inbox',
  'review',
  'delivery',
  'studio',
  'assistant',
  'commit',
  'document-review',
  'mail',
  'ollama',
  'claude'
] as const

export const groupOf = (id: PromptTextId): string => id.split('.')[0]!

/** Ein Text mit beiden Sprachen, wie die Liste ihn zeigt. */
export interface PromptItem {
  id: PromptTextId
  views: Record<Language, PromptTextView>
}

export function itemsOf(views: readonly PromptTextView[]): PromptItem[] {
  const byId = new Map<PromptTextId, Partial<Record<Language, PromptTextView>>>()
  for (const view of views) byId.set(view.id, { ...byId.get(view.id), [view.language]: view })
  return [...byId].flatMap(([id, pair]) => (pair.de && pair.en ? [{ id, views: { de: pair.de, en: pair.en } }] : []))
}

/** Filtert nach Kennung und Text beider Sprachen, ohne Groß- und Kleinschreibung. */
export function filterItems(items: readonly PromptItem[], query: string): PromptItem[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return [...items]
  return items.filter((item) =>
    [item.id, item.views.de.text, item.views.en.text].some((text) => text.toLocaleLowerCase().includes(needle))
  )
}

export function groupItems(items: readonly PromptItem[]): { group: string; items: PromptItem[] }[] {
  return GROUPS.map((group) => ({ group, items: items.filter((item) => groupOf(item.id) === group) })).filter(
    (entry) => entry.items.length > 0
  )
}

/** Die erste Zeile eines Texts, für die Liste. */
export const firstLine = (text: string): string => text.split('\n')[0] ?? ''

export type ItemState = PromptTextView['state'] | 'fixed'

export const stateOf = (view: PromptTextView): ItemState => (view.fixed ? 'fixed' : view.state)

/** Was ein Entwurf von den Sperren des Texts noch trägt: je Platzhalter und gesperrtem Teil, ob er da ist. */
export function lockStatus(view: PromptTextView, draft: string): { text: string; present: boolean }[] {
  const names = placeholdersIn(draft)
  return [
    ...view.placeholders.map((name) => ({ text: `{{${name}}}`, present: names.includes(name) })),
    ...view.locked.map((part) => ({ text: part, present: draft.includes(part) }))
  ]
}

/** Platzhalter, die der Entwurf nennt, der Text aber nicht kennt. */
export function unknownPlaceholders(view: PromptTextView, draft: string): string[] {
  const allowed = [...view.placeholders, ...view.variables]
  return placeholdersIn(draft)
    .filter((name) => !allowed.includes(name))
    .map((name) => `{{${name}}}`)
}

export const key = (id: PromptTextId, language: Language): string => `${id}@${language}`
