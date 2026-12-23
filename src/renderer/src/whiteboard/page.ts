/**
 * Zu welcher Seite der App ein Whiteboard gehört (app-whiteboards/02, 06, Festlegungen im Plan). Der Schlüssel übersteht
 * einen Neustart: ohne den Unterschied zwischen Terminal und Leseansicht, mit der ID, die eine Session heute hat.
 */
import type { SessionId } from '../../../shared/brands'
import type { StoredWindowTab } from '../../../shared/contract/stored-tabs'
import { isRecord } from '../../../shared/util/as-object'
import type { Content } from '../frame/layout'
import { fromStored, storable, toStored } from '../frame/layout-memory'
import { restoredPage, storedPage } from '../frame/tab-memory'
import { contentsOf, type View } from '../frame/view-history'

/** Die Ansicht eines Tabs; ein gespeicherter Workspace zählt nach seiner ID. */
export interface Page {
  view: View
  workspaceId?: string | undefined
}

/** Die heutige ID einer Session; nach `/bg` hat sie eine neue. */
type Today = (id: SessionId) => SessionId

/** JSON mit sortierten Schlüsseln: Wer das Objekt baute, zählt nicht. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, part: unknown) =>
    isRecord(part) ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))) : part
  )

const contentKey = (content: Content, today: Today): string =>
  canonical(content.kind === 'session' ? { kind: content.kind, id: today(content.id) } : content)

/**
 * Woran eine Seite wiederzuerkennen ist: ein gespeicherter Workspace an seiner ID, eine Anordnung an ihren Inhalten
 * (Session, Datei …), nicht an Teilung oder aktivem Feld, ein Board an seinem Feature, alles andere an seiner Ansicht.
 */
export function pageKey({ view, workspaceId }: Page, today: Today = (id) => id): string {
  if (workspaceId !== undefined) return `workspace:${workspaceId}`
  if (view.kind === 'open')
    return canonical(
      contentsOf(view)
        .map((content) => contentKey(content, today))
        .sort()
    )
  // Das Epic ist nur der Rückweg.
  return canonical(view.kind === 'board' ? { kind: view.kind, feature: view.feature } : view)
}

/**
 * Die Seite, wie die Datei sie nennt. `undefined`, wenn sie einen Neustart nicht übersteht: ein Terminal, dessen Nummer
 * die nächste App neu vergibt, ein Diff, eine Worktree-Kopie, ein leerer Workspace oder der Start einer Session.
 */
export function pageToStored({ view, workspaceId }: Page): StoredWindowTab | undefined {
  if (workspaceId !== undefined) return { kind: 'saved', workspace: workspaceId }
  if (view.kind !== 'open') {
    const page = storedPage(view)
    return page && { kind: 'kept', view: { kind: 'page', page } }
  }
  const contents = contentsOf(view)
  if (!contents.length || !contents.every((content) => storable(content) && content.kind !== 'shell')) return undefined
  const layout = toStored(view.layout, false)
  return layout && { kind: 'kept', view: { kind: 'layout', layout } }
}

/** Die Seite aus der Datei, ohne zu prüfen, ob es sie noch gibt. */
export function pageFromStored(stored: StoredWindowTab): Page | undefined {
  // Der Workspace allein bestimmt den Schlüssel; seine Anordnung kennt die Bibliothek.
  if (stored.kind === 'saved') return { view: { kind: 'grid' }, workspaceId: stored.workspace }
  if (stored.kind === 'workspace') return undefined
  if (stored.view.kind === 'page') {
    const view = restoredPage(stored.view.page)
    return view && { view }
  }
  const layout = fromStored(stored.view.layout, 1, (content) => content)
  return layout && { view: { kind: 'open', layout } }
}
