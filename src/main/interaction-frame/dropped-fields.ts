/**
 * Feldnamen, die eine eigene Seite meldete und die nicht erlaubt sind (agent-driven-interactions/83): Ihr Wert kommt
 * nicht an, darum nennt der Rahmen sie dem Nutzer. Je Frage und Fassung steht jeder Name einmal da, wie oft die Seite
 * ihn auch meldet; eine neue Fassung beginnt leer. Die Namen schreibt eine fremde Seite: gekürzt, ohne Steuerzeichen,
 * höchstens `MAX_NAMES`, danach nur noch „weitere“.
 */
import type { DroppedFields } from '../../shared/interactions/frame'
import type { InteractionId } from '../../shared/interactions/ids'
import type { Interaction } from '../../shared/interactions/interaction'

/** Höchstens so viele Namen nennt der Rahmen je Frage. */
const MAX_NAMES = 8
/** So viele Zeichen eines Namens höchstens. */
const MAX_NAME = 40

/** Der Name zum Zeigen: Steuer- und Richtungszeichen ersetzt, ein langer mit Auslassung. */
function shownName(name: string): string {
  const signs = [...name.replace(/\p{C}/gu, '\uFFFD')]
  return signs.length > MAX_NAME ? `${signs.slice(0, MAX_NAME).join('')}…` : signs.join('')
}

export function createDroppedFields() {
  const kept = new Map<InteractionId, DroppedFields & { version: number }>()

  return {
    /** Merkt die Namen der Fassung; `changed` nur, wenn der Rahmen danach etwas Neues zeigt. */
    add(interaction: Interaction, fields: readonly string[], changed: (environmentId: string) => void): void {
      const { id, version, owner } = interaction
      const before = kept.get(id)
      const same: DroppedFields = before?.version === version ? before : { names: [] }
      const all = [...new Set([...same.names, ...fields.map(shownName)])]
      const more = same.more === true || all.length > MAX_NAMES
      const names = all.slice(0, MAX_NAMES)
      if (names.length === same.names.length && more === (same.more === true)) return
      kept.set(id, { version, names, ...(more && { more }) })
      changed(owner.environmentId)
    },
    /** Was der Rahmen zur gezeigten Fassung nennt; ohne nicht erlaubte Namen nichts. */
    partOf({ id, version }: Interaction): { dropped?: DroppedFields } {
      const found = kept.get(id)
      if (found?.version !== version) return {}
      return { dropped: { names: found.names, ...(found.more && { more: found.more }) } }
    },
    /** Eine neue Fassung: Was die alte Seite meldete, gilt nicht mehr. */
    settle(id: InteractionId, version: number): void {
      if (kept.get(id)?.version !== version) kept.delete(id)
    }
  }
}
