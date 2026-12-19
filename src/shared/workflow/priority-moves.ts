/**
 * Die Priorität ändern (workflow-board/61, Q104 in
 * `.scratch/always-on-agents/specs/rechneruebergreifend.md`): Epics und Features
 * im Feature Backlog per Ziehen oder Tastatur ordnen. Eine Bewegung schreibt
 * genau eine Liste der Konfiguration: `epics`, die `features` eines Eintrags
 * oder `looseFeatures`. Ein Epic ohne Eintrag (nur über `epic:` bekannt) hat
 * keine Liste und lässt sich nicht ordnen.
 */
import type { Feature, WorkflowConfig } from './model'
import { featuresInPriority, MAX_PRIORITY_FEATURES } from './priority'

/** Welche Liste eine Bewegung schreibt; `epic` leer für die Features ohne Epic. */
export type PriorityList = { kind: 'epics' } | { kind: 'features'; epic: string }

/**
 * Warum eine Bewegung nicht geschrieben wurde: noch keine Konfiguration, ein Epic
 * ohne Eintrag, die Datei hat sich seit dem Lesen geändert, die Konfiguration
 * taugt nicht, oder das Schreiben scheiterte.
 */
export type PriorityRefusal = 'not-ready' | 'unlisted' | 'changed' | 'invalid' | 'failed'

/** Die Liste mit `id` an Position `to`, in den Grenzen der Liste. */
export function moved(list: readonly string[], id: string, to: number): string[] {
  const rest = list.filter((one) => one !== id)
  const at = Math.max(0, Math.min(to, rest.length))
  return [...rest.slice(0, at), id, ...rest.slice(at)]
}

/** Eine Stelle nach oben (`-1`) oder unten (`1`); am Rand und ohne `id` bleibt die Liste. */
export function shifted(list: readonly string[], id: string, delta: -1 | 1): string[] {
  const from = list.indexOf(id)
  return from < 0 ? [...list] : moved(list, id, from + delta)
}

/**
 * Die gezeigte Folge (`shown`) in der ganzen Liste (`full`): Die Plätze der
 * gezeigten IDs bekommen die neue Folge, Ausgeblendete (eingestellte Features)
 * bleiben, wo sie stehen.
 */
export function placed(full: readonly string[], shown: readonly string[]): string[] {
  const visible = new Set(shown)
  const next = shown.filter((id) => full.includes(id))
  let at = 0
  return full.map((id) => (visible.has(id) ? (next[at++] ?? id) : id))
}

/** Neue Reihenfolge der Epics; unbekannte IDs zählen nicht, nicht genannte Einträge folgen in alter Folge. */
export function withEpicOrder(config: WorkflowConfig, next: readonly string[]): WorkflowConfig {
  const byId = new Map(config.epics.map((entry) => [entry.id, entry]))
  const named = [...new Set(next)].flatMap((id) => byId.get(id) ?? [])
  const rest = config.epics.filter((entry) => !named.includes(entry))
  return { ...config, epics: [...named, ...rest] }
}

/**
 * Neue Reihenfolge der Features eines Epics (`epic`) oder ohne Epic (`''`):
 * `shown` ist die gezeigte Folge; geschrieben wird die ganze Liste in der Folge
 * der Priorität, mit den ausgeblendeten Features an ihrem Platz.
 */
export function withFeatureOrder(
  config: WorkflowConfig,
  features: readonly Pick<Feature, 'id' | 'title' | 'epic'>[],
  epic: string,
  shown: readonly string[]
): { config: WorkflowConfig } | { reason: 'unlisted' } {
  if (epic && !config.epics.some((entry) => entry.id === epic)) return { reason: 'unlisted' }
  const full = featuresInPriority(features, epic, config).map(({ id }) => id)
  const list = placed(full, shown).slice(0, MAX_PRIORITY_FEATURES)
  if (!epic) return { config: { ...config, looseFeatures: list } }
  return {
    config: {
      ...config,
      epics: config.epics.map((entry) => (entry.id === epic ? { ...entry, features: list } : entry))
    }
  }
}
