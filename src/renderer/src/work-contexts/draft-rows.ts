/**
 * Die Sicherungsstände der Entwürfe, die ein Fenster kennt (105, 118, 120). Eine Bestätigung nimmt
 * nur die Zeile mit, die sie tatsächlich abdeckt. Das entscheidet die Folge der Fassungen im Fenster.
 */
import type { WorkContextDraftState } from '../../../shared/work-contexts/entries'
import type { createAncestry } from './ancestry'
import { withTitle, type LocalDraft } from './draft'
import { localDraftOf } from './editor'

export function createDraftRows({ inOrder, asSame, isUpTo, isFrom }: ReturnType<typeof createAncestry>) {
  /**
   * Je Entwurfs-ID der Sicherungsstand seiner Zeile, den dieses Fenster zuletzt kannte (P1-7). Sicherte
   * inzwischen ein anderes Fenster dieselbe Zeile, antwortet der Bestand `stale`; dann geht dieser
   * Entwurf unter eigener ID weiter und beide bleiben erhalten. `draft` ist, was darin steht.
   */
  const known = new Map<string, { saved: number; draft: LocalDraft }>()

  // Der Nachweis gehört zur gelesenen Fassung. Niemals mit einer neuen Eingabe wieder speichern.
  const titleAt = new WeakMap<WorkContextDraftState | LocalDraft, number>()
  function read({ confirmedTitleAt, ...draft }: WorkContextDraftState) {
    if (confirmedTitleAt !== undefined) titleAt.set(draft, confirmedTitleAt)
    return draft
  }

  /** Ein gesicherter Entwurf als offener: Sicherte ihn dieses Fenster selbst so, zählt er wie zuvor. */
  function opened(stored: WorkContextDraftState): LocalDraft {
    const draft = inOrder(localDraftOf(stored))
    const revision = titleAt.get(stored)
    if (revision !== undefined) titleAt.set(draft, revision)
    const own = known.get(stored.id)
    if (own?.saved === stored.saved) asSame(draft, own.draft)
    known.set(stored.id, { saved: stored.saved, draft })
    return draft
  }
  /** Der Sicherungsstand, den die Bestätigung von `draft` beendet; `undefined`: keiner. */
  function confirmed(draft: LocalDraft): number | undefined {
    const row = known.get(draft.id)
    return row && isUpTo(row.draft, draft) ? row.saved : undefined
  }

  /** Vermerkt eine beantwortete Sicherung nur, wenn die offene Fassung noch zu ihr gehört. */
  function saved(draft: LocalDraft, stamp: number, now: LocalDraft | undefined) {
    // Öffnete der Nutzer die Zeile inzwischen neu, würde ein Verwerfen sonst etwas Ungesehenes löschen.
    if (now?.id === draft.id && !isFrom(now, draft)) return
    // Überholte ein späteres Sichern diese Antwort, gilt dessen Stand.
    if ((known.get(draft.id)?.saved ?? 0) <= stamp) known.set(draft.id, { saved: stamp, draft })
  }

  /** Genau die Fassung beim Klick, mit ihrer eigenen Revision für den Titel und ihrer gesicherten Zeile. */
  function update(id: string, draft: LocalDraft) {
    const draftSaved = confirmed(draft)
    const { title, titleBase, changes, base, operationId } = draft
    return {
      id,
      operationId,
      base,
      changes,
      draftId: draft.id,
      ...(draftSaved !== undefined && { draftSaved }),
      ...(title !== undefined && { title }),
      ...(title !== undefined && titleBase !== undefined && titleBase !== base && { titleBase })
    }
  }

  /** Erst eine weitere Eingabe beginnt einen neuen Vorgang. Der alte Titel ist keine neue Umbenennung. */
  function edited(draft: LocalDraft): LocalDraft {
    const revision = titleAt.get(draft)
    if (revision === undefined) return draft
    const { title: _confirmed, ...rest } = draft
    return { ...rest, titleBase: revision, operationId: crypto.randomUUID() }
  }

  function renamed(draft: LocalDraft, title: string, base: number) {
    const revision = titleAt.get(draft)
    if (revision === undefined || title.trim() !== draft.title?.trim()) return withTitle(edited(draft), title, base)
    const same = withTitle(draft, title, draft.base)
    titleAt.set(same, revision)
    return same
  }

  return {
    renamed,
    read,
    edited,
    opened,
    saved,
    update,
    get: (id: string) => known.get(id),
    forget: (id: string) => known.delete(id)
  }
}
