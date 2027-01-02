/** Die Checks eines Pull Requests am Handy (checks/21): Filter und Formular. Rein. */
import { FORM_KINDS, type CheckFields, type FormKind } from '../../../../shared/pr-checks'
import type { ProjectCheckView } from '../../../../shared/pull-request-view'

type Tagged = Pick<ProjectCheckView, 'category' | 'labels'>

const wordsOf = ({ category, labels = [] }: Tagged): string[] =>
  category === undefined ? labels : [category, ...labels]
/** Womit sich filtern lässt: jede Kategorie und jedes Label einmal. */
export const filterWords = (checks: readonly Tagged[]): string[] =>
  [...new Set(checks.flatMap(wordsOf))].toSorted((a, b) => a.localeCompare(b))
export const fitsFilter = (check: Tagged, word: string | undefined): boolean =>
  word === undefined || wordsOf(check).includes(word)
export const tagLine = (check: Tagged): string => wordsOf(check).join(' · ')

/** Was im Formular steht; `kind` fehlt bei einem Skript oder einer Gruppe: Die ändert der Agent. */
interface CheckDraft {
  title: string
  kind: FormKind | undefined
  value: string
  category: string
  labels: string
  required: boolean
}
/** In einer Gruppe steht meist, was ein Mensch ansieht. */
export const emptyDraft = (kind: FormKind = 'command'): CheckDraft => ({
  ...{ title: '', kind, value: '', category: '', labels: '', required: false }
})
export const draftOf = ({ title, does, category = '', labels = [], required }: ProjectCheckView): CheckDraft => ({
  ...{ title, category, required, labels: labels.join(', ') },
  kind: FORM_KINDS.find((kind) => kind === does?.kind),
  value: does?.value ?? ''
})

/** Die Felder für den Rechner, oder welches Pflichtfeld noch leer ist. */
export function fieldsOf(draft: CheckDraft): { fields: CheckFields } | { missing: 'title' | 'value' } {
  const [title, value, category] = [draft.title.trim(), draft.value.trim(), draft.category.trim()]
  if (!title) return { missing: 'title' }
  if (draft.kind && !value) return { missing: 'value' }
  const labels = draft.labels.split(',').map((label) => label.trim())
  return {
    fields: {
      ...{ title, required: draft.required, labels: [...new Set(labels.filter(Boolean))] },
      ...(draft.kind && { does: { kind: draft.kind, value } }),
      ...(category && { category })
    }
  }
}
