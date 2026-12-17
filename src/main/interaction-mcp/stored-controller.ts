/**
 * Der Controller v1 im Hauptprozess (agent-driven-interactions/04,
 * architektur.md Schritt 4): das Buch aus 01 über dem Interaktionsspeicher aus
 * 06. Anlage, neue Fassung und Schließen schreibt `save`; eine bestätigte
 * Antwort aus dem App-Rahmen schreibt `commit` (Ereignis, Revision und
 * Zustellauftrag in einem Zug); nur `ackThrough` setzt über `acknowledge`
 * Aufträge auf „Zugestellt“. Ein Ergebnis von wait_for_response mit Ereignis
 * zählt nur als Zustellversuch.
 *
 * Umgesetzt ist genau eine Custom-Seite mit einer Auswahl für eine Entscheidung
 * (`custom-page.ts`); alles andere ist `unsupported` und fehlt in
 * get_capabilities. Die gemerkten requestKeys leben im Speicher des Prozesses:
 * Nach einem Neustart legt derselbe Schlüssel eine neue Interaktion an.
 */
import { EMPTY_VIEW } from '../../shared/interactions/checkpoint'
import { readCustomPage } from '../../shared/interactions/custom-page'
import type { Interaction } from '../../shared/interactions/interaction'
import type { CapabilityScope } from '../../shared/interactions/mcp-results'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import type { InteractionStore, InteractionStoreReason } from '../ports/interaction-store'
import { createBookController, type BookKeeping } from './book-controller'

/** Was v1 umsetzt: eine Entscheidung als Custom-Seite, blockierend oder nicht blockierend. */
export const V1_SCOPE: CapabilityScope = {
  purposes: ['decision'],
  modes: ['blocking', 'non-blocking'],
  levels: ['custom']
}

/** Ein Grund des Speichers als Grund des Vertrags: veraltet bleibt `conflict`, alles andere `unavailable`. */
const reasonOf = ({ reason }: { reason: InteractionStoreReason }): Refusal<'conflict' | 'unavailable'> =>
  reason === 'conflict' ? refuse('conflict') : refuse('unavailable')

/** Ein Grund, warum v1 eine Interaktion nicht umsetzt, mit dem Feld. */
export function outOfScope(interaction: Interaction): Refusal | undefined {
  if (!V1_SCOPE.purposes.includes(interaction.purpose)) return refuse('unsupported', '/purpose')
  if (!V1_SCOPE.modes.includes(interaction.mode)) return refuse('unsupported', '/mode')
  if (!V1_SCOPE.levels.includes(interaction.level)) return refuse('unsupported', '/level')
  const page = readCustomPage(interaction.content)
  return 'reason' in page ? page : undefined
}

/** Der Empfänger einer Antwort: der Principal in seiner Session. */
const recipientOf = (interaction: Interaction): string =>
  `${interaction.owner.principal}:${interaction.owner.sessionId}`

export function storeKeeping(store: InteractionStore): BookKeeping {
  return {
    scope: V1_SCOPE,
    refuses: outOfScope,
    restore(environmentId) {
      const loaded = store.load(environmentId)
      return 'reason' in loaded ? undefined : loaded.interactions.map((restored) => restored.interaction)
    },
    save(before, after) {
      const base = before?.revision ?? 0
      const saved = store.save(after.owner.environmentId, { interaction: after, view: EMPTY_VIEW, base })
      return 'reason' in saved ? reasonOf(saved) : undefined
    },
    commit(before, { interaction, event }) {
      const write = { interaction, event, view: EMPTY_VIEW, base: before.revision, recipient: recipientOf(interaction) }
      const committed = store.commit(interaction.owner.environmentId, write)
      return 'reason' in committed ? reasonOf(committed) : undefined
    },
    acknowledge(interaction, through) {
      const acked = store.acknowledge(interaction.owner.environmentId, interaction.id, through)
      return 'reason' in acked ? reasonOf(acked) : acked.interaction
    },
    offered(interaction, event) {
      // Nur Antworten haben einen Auftrag; `closed` oder `expired` meldet der Speicher als `missing`.
      store.markAttempt(interaction.owner.environmentId, interaction.id, event.eventId)
    }
  }
}

type ControllerParts = Parameters<typeof createBookController>[0]

/** Der echte Controller über dem Speicher. */
export function createStoredController(parts: ControllerParts, store: InteractionStore) {
  return createBookController(parts, storeKeeping(store))
}

export type StoredController = ReturnType<typeof createStoredController>
