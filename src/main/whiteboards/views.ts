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
 * Ansicht ist `all`, `ungrouped` oder eine Gruppen-ID. Geschrieben wird die
 * Datei erst mit whiteboards/05; hier nur gelesen. Ungültige Ansichten fallen weg.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { WhiteboardScope, WhiteboardView } from '../../shared/contract/whiteboards'
import { MAX_PATH } from '../../shared/contract/values'
import { isRecord } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'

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
