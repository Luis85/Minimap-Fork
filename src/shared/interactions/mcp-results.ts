/**
 * Die Ergebnisse der Kernwerkzeuge (vertrag.md, Kernwerkzeuge), wie sie in
 * `structuredContent` stehen. Jeder Controller baut sie mit diesen Funktionen,
 * damit Fake und echter Controller dieselbe Form liefern. `create_interaction`
 * und `wait_for_response` geben eine `InteractionView` aus `delivery.ts`.
 */
import { CONTRACT_VERSION, type InteractionEvent } from './events'
import type { InteractionId } from './ids'
import { INTERACTION_TOOLS, INTERACTIONS_SERVER } from './mcp'
import { MAX_WAIT_MS, type Interaction, type InteractionState } from './interaction'
import { LEVELS, PURPOSES, WAIT_MODES, type Level, type Purpose, type WaitMode } from './purposes'
import { CLOSE_REASONS } from './reasons'

/** get_state, update_interaction und close_interaction: der freigegebene Stand ohne Inhalt und Entwürfe. */
interface StateView {
  interactionId: InteractionId
  version: number
  revision: number
  state: InteractionState
  purpose: Purpose
  mode: WaitMode
  level: Level
  title?: string
  /** ISO-Zeitpunkt des Ablaufs, falls gesetzt. */
  expiresAt?: string
  /** Letzte freigegebene Sequenz. */
  sequence: number
  acknowledged: number
}

export function stateView(interaction: Interaction): StateView {
  return {
    interactionId: interaction.id,
    version: interaction.version,
    revision: interaction.revision,
    state: interaction.state,
    purpose: interaction.purpose,
    mode: interaction.mode,
    level: interaction.level,
    ...(interaction.title !== undefined && { title: interaction.title }),
    ...(interaction.expiresAt !== undefined && { expiresAt: new Date(interaction.expiresAt).toISOString() }),
    sequence: interaction.events.length,
    acknowledged: interaction.acknowledged
  }
}

/** get_response: Ereignisse nach `afterSequence`, der nächste Cursor und der bestätigte Stand. */
export interface ResponsePage {
  interactionId: InteractionId
  events: readonly InteractionEvent[]
  cursor: number
  acknowledged: number
}

/** list_interactions: eigene Interaktionen einer Seite; `next` ist der Cursor der Folgeseite. */
export interface ListPage {
  interactions: readonly StateView[]
  next?: string
}

/** So viele Interaktionen hat eine Seite von list_interactions höchstens. */
export const LIST_PAGE_SIZE = 50

/** get_capabilities: was dieser Server kann; dieselben Werte für jeden Controller. */
export function interactionCapabilities() {
  return {
    contract: CONTRACT_VERSION,
    server: INTERACTIONS_SERVER,
    tools: [...INTERACTION_TOOLS],
    purposes: [...PURPOSES],
    modes: [...WAIT_MODES],
    levels: [...LEVELS],
    closeReasons: [...CLOSE_REASONS],
    limits: { maxWaitMs: MAX_WAIT_MS, listPageSize: LIST_PAGE_SIZE }
  }
}
