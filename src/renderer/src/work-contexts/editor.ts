/**
 * Was der Editor eines Arbeitsstands zeigt (M15, Ticket 53): der bestätigte Inhalt mit dem
 * offenen Entwurf darüber, nach Abschnitten. Reine Logik ohne Vue und ohne eigenen Textstand:
 * Was der Editor zeigt, folgt allein aus Stand und Entwurf (`work-context-drafts.ts`). So bleibt
 * die Bearbeitung beim Wechsel zwischen Ständen und Fenstern erhalten.
 */
import type { WorkContextDraftState, WorkContextEntry } from '../../../shared/work-contexts/entries'
import type { WorkContext } from '../../../shared/work-contexts/model'
import type { LocalDraft } from './draft'

/** Der Abschnitt neuer Einträge, bis Vorlagen (Ticket 54) weitere anlegen. */
export const DEFAULT_SECTION = 'notes'

interface EditorEntry extends WorkContextEntry {
  /** Im Entwurf geändert oder neu, noch nicht bestätigt. */
  changed: boolean
}

export interface EditorSection {
  key: string
  entries: EditorEntry[]
  /** Der Name aus der Struktur (Ticket 54); ohne ihn der aus dem Katalog. */
  name?: string | undefined
}

interface EditorView {
  title: string
  titleChanged: boolean
  sections: EditorSection[]
}

/** Die Reiter des Editors (Ticket 54, 58, 64, 67, 76); nur der Inhalt ändert den Inhalt. */
export const WORK_CONTEXT_VIEWS = [
  'content',
  'structure',
  'rights',
  'sessions',
  'reviews',
  'derivations',
  'exchange'
] as const
export type WorkContextView = (typeof WORK_CONTEXT_VIEWS)[number]

/** Einträge nach Abschnitten, in der Folge ihres ersten Eintrags. */
export function bySection<T extends { section: string }>(items: readonly T[]): { key: string; entries: T[] }[] {
  const sections: { key: string; entries: T[] }[] = []
  for (const item of items) {
    const section = sections.find(({ key }) => key === item.section)
    if (section) section.entries.push(item)
    else sections.push({ key: item.section, entries: [item] })
  }
  return sections
}

/** Inhalt und Titel, wie sie mit dem Entwurf aussehen; Abschnitte in der Folge ihres ersten Eintrags. */
export function editorView(context: Pick<WorkContext, 'title' | 'entries'>, draft?: LocalDraft): EditorView {
  const changes = draft?.changes ?? []
  const entries: EditorEntry[] = []
  for (const entry of context.entries) {
    const change = changes.find((item) => item.kind !== 'add' && item.id === entry.id)
    if (change?.kind === 'remove') continue
    entries.push(
      change?.kind === 'edit' ? { ...entry, text: change.text, changed: true } : { ...entry, changed: false }
    )
  }
  for (const change of changes) if (change.kind === 'add') entries.push({ ...change.entry, changed: true })
  const sections: EditorSection[] = bySection(entries)
  const titleChanged = draft?.title !== undefined && draft.title !== context.title
  return { title: titleChanged ? draft.title! : context.title, titleChanged, sections }
}

/** Ein gesicherter Entwurf als offener Entwurf dieses Fensters. */
export function localDraftOf({ saved: _saved, title, titleBase, ...rest }: WorkContextDraftState): LocalDraft {
  return {
    ...rest,
    changes: [...rest.changes],
    ...(title !== undefined && { title }),
    ...(titleBase !== undefined && { titleBase })
  }
}

/**
 * Die gesicherten Entwürfe anderer Fenster oder früherer Sitzungen: alle außer dem eigenen
 * offenen, neueste zuerst (aus Ticket 50 blieb nur der neueste erreichbar).
 */
export function otherDrafts(stored: readonly WorkContextDraftState[], own: string | undefined) {
  return stored.filter(({ id }) => id !== own).sort((a, b) => b.saved - a.saved)
}
