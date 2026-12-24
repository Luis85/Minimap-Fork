/**
 * Die persönliche Priorisierung der Whiteboards (Entscheidung 9): Anheftungen
 * und manuelle Reihenfolge je Ansicht, nur im Profil, nie im Projektindex.
 * `whiteboard-views.json`:
 *
 * ```json
 * { "project": { "<Umgebung>": { "<Ansicht>": { "pinned": ["<id>"], "order": ["<id>"] } } },
 *   "personal": { "<Ansicht>": { "pinned": [], "order": [] } } }
 * ```
 *
 * Projektboards je Person und Umgebung, persönliche Boards je Person. Eine
 * Ansicht ist `all`, `ungrouped` oder eine Gruppen-ID. Ungültige Ansichten fallen
 * weg. Geschrieben wird nur diese Datei (whiteboards/05): Anheften und Sortieren
 * ändern weder den Projektindex noch sonst etwas im Arbeitsbaum. Die IDs sind die
 * der Bibliothek, für ein Board ohne Indexeintrag also sein Pfad; was es nicht mehr
 * gibt, lässt die Oberfläche beim nächsten Schreiben derselben Ansicht weg.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../../../shared/brands'
import type {
  WhiteboardMetaResult,
  WhiteboardScope,
  WhiteboardView
} from '../../../../../shared/contract/whiteboard-library'
import { MAX_PATH } from '../../../../../shared/contract/values'
import { fileProblem } from '../../../../../shared/file-problem'
import { asObject, isRecord } from '../../../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../../../ports/app-data'

/** So viele Ansichten und IDs je Ansicht liest die App höchstens. */
const MAX_VIEWS = 1_000
const MAX_IDS = 5_000

const ids = v.pipe(
  v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH))),
  v.transform((list) => [...new Set(list)].slice(0, MAX_IDS))
)
const viewSchema = v.object({ pinned: v.optional(ids, []), order: v.optional(ids, []) })

function readViews(value: unknown): Record<string, WhiteboardView> {
  if (!isRecord(value)) return {}
  const out: Record<string, WhiteboardView> = {}
  for (const [name, view] of Object.entries(value).slice(0, MAX_VIEWS)) {
    const parsed = v.safeParse(viewSchema, view)
    if (parsed.success) out[name] = parsed.output
  }
  return out
}

/** Die Ansichten eines Bereichs; im Projekt die der Umgebung. Ohne lesbare Datei keine. */
export function viewsOf(
  appData: AppData,
  scope: WhiteboardScope,
  environment: AbsolutePath | undefined
): Record<string, WhiteboardView> {
  try {
    const all = appData.read(APP_FILES.whiteboardViews)
    if (!isRecord(all)) return {}
    if (scope === 'personal') return readViews(all['personal'])
    const projects = all['project']
    return environment !== undefined && isRecord(projects) ? readViews(projects[environment]) : {}
  } catch {
    return {}
  }
}

/** Wessen Ansichten: die einer Umgebung im Projekt oder die persönlichen. */
type ViewsPlace = { scope: 'project'; environment: AbsolutePath } | { scope: 'personal' }

type Views = Record<string, WhiteboardView>

/** Ohne Anheftung und Reihenfolge fällt eine Ansicht aus der Datei. */
const withoutEmpty = (views: Views): Views =>
  Object.fromEntries(Object.entries(views).filter(([, view]) => view.pinned.length > 0 || view.order.length > 0))

/**
 * Ändert die Ansichten des Bereichs in einem Zug mit dem Schreiben; die Ansichten anderer
 * Umgebungen und des anderen Bereichs bleiben. Eine Datei einer neueren App oder eine kaputte
 * Datei bleibt stehen (`read-only`), ein Fehler beim Schreiben heißt `failed`.
 */
export function changeViews(
  appData: AppData,
  place: ViewsPlace,
  change: (views: Views) => Views
): WhiteboardMetaResult {
  const entry = APP_FILES.whiteboardViews
  const checked = appData.readChecked(entry)
  if (!checked.ok) return fileProblem(checked.reason === 'io' ? 'failed' : 'read-only', entry)
  try {
    appData.update(entry, (current) => {
      const all = asObject(current)
      if (place.scope === 'personal') return { ...all, personal: withoutEmpty(change(readViews(all['personal']))) }
      const projects = asObject(all['project'])
      const next = withoutEmpty(change(readViews(projects[place.environment])))
      const others = Object.fromEntries(Object.entries(projects).filter(([key]) => key !== place.environment))
      return { ...all, project: Object.keys(next).length > 0 ? { ...others, [place.environment]: next } : others }
    })
  } catch {
    return fileProblem('failed', entry)
  }
  return { ok: true }
}

/** Ersetzt Anheftungen und Reihenfolge einer Ansicht; leer fällt sie weg. */
export const setView = (
  appData: AppData,
  place: ViewsPlace,
  view: string,
  value: WhiteboardView
): WhiteboardMetaResult =>
  changeViews(appData, place, (views) => ({
    ...views,
    [view]: { pinned: [...new Set(value.pinned)], order: [...new Set(value.order)] }
  }))

const without = (list: readonly string[], gone: ReadonlySet<string>): string[] => list.filter((id) => !gone.has(id))

/**
 * Nimmt Boards aus Ansichten (whiteboards/05, Spec Entscheidung 14): `unpin` verlieren dort die
 * Anheftung, `unorder` zusätzlich ihren Platz; `drop` fallen ganz weg. Andere Ansichten bleiben.
 */
export function forgetInViews(
  appData: AppData,
  place: ViewsPlace,
  change: {
    boards: readonly string[]
    unpin?: readonly string[]
    unorder?: readonly string[]
    drop?: readonly string[]
  }
): WhiteboardMetaResult {
  const gone = new Set(change.boards)
  return changeViews(appData, place, (views) => {
    const next = { ...views }
    for (const name of change.drop ?? []) delete next[name]
    for (const name of new Set([...(change.unpin ?? []), ...(change.unorder ?? [])])) {
      const view = next[name]
      if (!view) continue
      const unorder = change.unorder?.includes(name) ?? false
      next[name] = { pinned: without(view.pinned, gone), order: unorder ? without(view.order, gone) : view.order }
    }
    return next
  })
}
