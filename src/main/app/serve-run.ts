/** Was der Zusammenbau dem Kern ohne Fenster (`serve-core.ts`) meldet (agenten-zugriff/32). */
import type { AgentDoorState } from '../../shared/agent-api/door-state'

/** Der laufende Kern, sobald der Start durch ist. */
export interface RunningCore {
  /** Beendet ihn geordnet, wenn nichts läuft; `false`: Es läuft noch etwas, und nichts geschah. */
  stop(): boolean
  /** Der Schalter `mcpServerMinimap`; aus antwortet die Tür `server-disabled`. */
  serverOn: boolean
}

/**
 * Der Start mit `minimap serve`. Anders als der Autopilot (`HeadlessRun`) geht er durch alle Phasen: Tür, Routen und
 * Dienste entstehen wie mit Fenster. Es fehlen nur das Startfenster, der Tray (sein Klick öffnete eines) und jeder
 * Dialog beim Start.
 */
export interface ServeRun {
  /** Die Tür ist offen oder zu; kann vor `ready` kommen. */
  doorChanged(state: AgentDoorState): void
  ready(core: RunningCore): void
}
