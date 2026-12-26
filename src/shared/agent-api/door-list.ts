/**
 * Die Frage nach den Operationen an der lokalen Tür (agenten-zugriff/24): welche der Aufrufer gerade sieht. Der Server
 * `minimap` über stdio und die Hilfe der CLI laufen außerhalb der App und wissen nicht, welche Erweiterung für ihren
 * Ordner an ist. Die Antwort nennt nur Kennungen; Schemas und Texte hat jede Seite aus ihrem eigenen Katalog.
 *
 * - **Anfrage:** `{ apiVersion, list: { known? }, tokens }`. Ohne `known` antwortet die App sofort. Mit `known`, der
 *   Liste des Fragenden, antwortet sie, sobald ihre Liste davon abweicht, spätestens nach `LIST_WAIT_MS`.
 * - **Antwort:** die Hülle mit `{ operations: [<kennung>, …], instructions? }`; `instructions` ist, was der Server
 *   `minimap` in seiner Anweisung sagt (agenten-zugriff/26, ab 1.3).
 * - **Ordner:** `minimap serve --folder` fragt mit `list: { folders }` einen Kern, der schon läuft, welche davon offen
 *   sind (agenten-zugriff/47). Die Antwort nennt sie zusätzlich in `open`, nie einen Ordner, den die Frage nicht nennt.
 *   Eine ältere App übergeht das Feld.
 * - Eine App vor 1.2 kennt die Frage nicht und antwortet `invalid-input`.
 * - Ohne Liste gilt für `tools/list` und die Hilfe der CLI der eigene Katalog ganz, denn beide können keinen Grund
 *   nennen. `search-catalog` nennt den Grund (agenten-zugriff/41).
 *
 * Die Frage legt nie eine Anfrage auf Zugriff an.
 */
import * as v from 'valibot'
import { AGENT_API_VERSION, type OperationCatalog } from './define-operation'
import type { DoorReply } from './door-frames'

/** So lange hält die App eine Frage mit `known` höchstens offen; danach antwortet sie mit derselben Liste. */
export const LIST_WAIT_MS = 5 * 60_000

const offeredSchema = v.object({ operations: v.array(v.string()), instructions: v.optional(v.string()) })
const openSchema = v.object({ open: v.array(v.string()) })

/** Der Rahmen der Frage; mit `known` wartet die App auf eine Änderung. */
export const doorListRequest = (
  tokens: { agent?: string | undefined; client?: string | undefined },
  known?: readonly string[]
): object => ({ apiVersion: AGENT_API_VERSION, list: known ? { known } : {}, tokens })

/** Der Rahmen der Frage, welche dieser Ordner offen sind; ohne Token. */
export const doorFoldersRequest = (folders: readonly string[]): object => ({
  apiVersion: AGENT_API_VERSION,
  list: { folders },
  tokens: {}
})

/** Die offenen unter den gefragten Ordnern; keiner, wenn die App es nicht sagt. */
export function openFoldersIn(reply: DoorReply): readonly string[] {
  const read = v.safeParse(openSchema, reply.ok ? reply.result : undefined)
  return read.success ? read.output.open : []
}

/** Die Kennungen der Operationen, die der Aufrufer sieht, oder warum es keine Liste gibt. */
export type Offered = readonly string[] | { readonly reason: string }

const noList = { reason: 'operation-failed' } as const

/** Die Kennungen aus der Antwort, oder der Grund, wenn die Gegenseite die Frage nicht beantwortet. */
export function offeredIn(reply: DoorReply): Offered {
  // `invalid-input` gilt dieser Frage, nicht der Eingabe des Aufrufers.
  if (!reply.ok) return reply.reason === 'invalid-input' ? noList : { reason: reply.reason }
  const read = v.safeParse(offeredSchema, reply.result)
  return read.success ? read.output.operations : noList
}

/** Die Anweisung aus der Antwort, wenn die App eine nennt. */
export function instructionsIn(reply: DoorReply): string | undefined {
  const read = v.safeParse(offeredSchema, reply.ok ? reply.result : undefined)
  return read.success ? read.output.instructions : undefined
}

export const idsOf = (catalog: OperationCatalog): string[] => catalog.map(({ id }) => id)

/** Nennen beide dieselben Operationen in derselben Folge? */
export const sameList = (one: readonly string[], other: readonly string[]): boolean =>
  one.length === other.length && one.every((id, index) => id === other[index])
