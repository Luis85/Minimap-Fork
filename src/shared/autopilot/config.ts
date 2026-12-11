/**
 * Die Einstellungen des Autopilots (always-on-agents, Spec Q1, Q3, Q35), so
 * weit die Regeln des Wächters sie brauchen: Auslöserspalte und
 * Geltungsbereich. Gespeichert wird lokal je Rechner und Ordner (Q4,
 * always-on-agents/04); dort kommen Schalter, Gleichzeitigkeit, Vorlagen,
 * Modell, Effort und Berechtigungsmodus dazu. Reine Funktionen.
 */
import type { WorkflowConfig } from '../workflow/model'

/** Welche Features der Autopilot sieht (Q3): alle des Ordners oder die gewählten Features und die Features der gewählten Epics. */
export type AutopilotScope = { kind: 'all' } | { kind: 'picked'; features: string[]; epics: string[] }

export interface AutopilotConfig {
  /** Die ID der Auslöserspalte, wie eingestellt; welche gilt, sagt `triggerColumn`. */
  trigger: string
  scope: AutopilotScope
}

/** Ab Werk: aus „Bereit“, alle Features (Q1, Q3). */
export const DEFAULT_AUTOPILOT: AutopilotConfig = { trigger: 'ready', scope: { kind: 'all' } }

/** Die Spalte, auf die der Rückfall zuletzt schaut: die ID von „Bereit“ in der Vorgabe. */
const READY = 'ready'

const indexOf = (config: WorkflowConfig, id: string): number => config.columns.findIndex((column) => column.id === id)

/**
 * Taugt die Spalte als Auslöserspalte (Q35)? Nur links der Zielspalte
 * (`sessionTarget`), nie die geschlossene und keine Spalte von `needs-triage`
 * oder `needs-info`. Ohne Zielspalte keine: Ein abgeholtes Ticket verließe die
 * Auslöserspalte nie, und der Wächter startete es nach jeder Session neu (Q24).
 */
export function isTriggerColumn(column: string, config: WorkflowConfig): boolean {
  const target = config.sessionTarget ? indexOf(config, config.sessionTarget) : -1
  const at = indexOf(config, column)
  if (target < 0 || at < 0 || at >= target) return false
  const { mapping } = config
  return ![mapping.resolved, mapping['needs-triage'], mapping['needs-info']].includes(column)
}

/**
 * Die Auslöserspalte, die gilt (Q35): `set` die eingestellte; `fallback`, wenn
 * sie nicht taugt, die Spalte von `ready-for-agent`, sonst „Bereit“ (`ready`);
 * `none`, wenn es keine Zielspalte gibt (`no-target`) oder auch der Rückfall
 * nicht taugt (`no-fallback`). Dann holt der Wächter nichts.
 */
export type TriggerColumn =
  | { kind: 'set'; column: string }
  | { kind: 'fallback'; column: string }
  | { kind: 'none'; reason: 'no-target' | 'no-fallback' }

export function triggerColumn(wanted: string, config: WorkflowConfig): TriggerColumn {
  if (!config.sessionTarget || indexOf(config, config.sessionTarget) < 0) return { kind: 'none', reason: 'no-target' }
  if (isTriggerColumn(wanted, config)) return { kind: 'set', column: wanted }
  const fallback = [config.mapping['ready-for-agent'], READY].find((column) => isTriggerColumn(column, config))
  return fallback === undefined ? { kind: 'none', reason: 'no-fallback' } : { kind: 'fallback', column: fallback }
}
