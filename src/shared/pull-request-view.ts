/**
 * Was andere Teile von einem Pull Request zu sehen bekommen (remote-control/12): eine Zeile und die Einzelheiten zum
 * Lesen, mit begrenzter Größe und ohne Pfade des Rechners. Die Erweiterung Pull Requests baut beides, die Fernsteuerung
 * reicht es ans Handy.
 */
import * as v from 'valibot'
import { checkOutcomeSchema, projectCheckSchema } from './pr-checks'
import { prPlatformSchema } from './pr-platform'
import { handovers } from './pull-request-handover'
import { prApartSchema, prStages } from './pull-requests'
import type { PullRequest } from './pull-requests'

const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))

/** Warum sich der Stand nicht mit GitHub abgleichen ließ. `limited`: Das Kontingent der Abfragen ist verbraucht. */
export const syncProblems = ['offline', 'signed-out', 'limited', 'unsupported', 'unavailable'] as const
export type SyncProblem = (typeof syncProblems)[number]

export const prGlance = v.object({
  id: v.string(),
  /** Fehlt, solange der PR nur auf dem Rechner liegt. */
  number: v.exactOptional(count),
  /** Seine Seite bei der Plattform. */
  url: v.exactOptional(v.pipe(v.string(), v.startsWith('https://'))),
  /** Wo er liegt; bestimmt, wie die Nummer aussieht. Ältere Fassungen schicken es nicht. */
  platform: v.exactOptional(prPlatformSchema.entries.kind),
  title: v.string(),
  stage: v.nullable(v.picklist(prStages)),
  draft: v.boolean(),
  /** Übernommen oder ohne das geschlossen; fehlt, solange er offen ist. */
  done: v.exactOptional(v.picklist(['merged', 'closed'])),
  review: v.boolean(),
  blocked: v.boolean(),
  /** Worauf er wartet, etwa `#12`. Leer, wenn nur das Label ihn als blockiert nennt. */
  blockers: v.array(v.string()),
  ci: v.exactOptional(v.picklist(['failed', 'pending', 'passed'])),
  /** Ob er mit seiner Basis im Konflikt steht; fehlt, wenn es unbekannt ist. */
  conflict: v.exactOptional(v.boolean()),
  /** Sein Quell-Branch; fehlt, wenn er in einem Fork liegt oder unbekannt ist. */
  branch: v.exactOptional(v.string()),
  /** Der Branch, in den er geht. */
  base: v.exactOptional(v.string()),
  /** Tickets in der Prüfspalte oder geschlossen, von allen. Fehlt ohne Tickets. */
  progress: v.exactOptional(v.object({ built: count, total: count })),
  /** Zu welchen Features er gehört (`Feature.id`), auch solche, die es nicht gibt; fehlt ohne eines. */
  features: v.exactOptional(v.array(v.string())),
  /** Wie weit der Autopilot mit ihm ist, wenn er ihm übergeben wurde. */
  handover: v.exactOptional(v.picklist(handovers)),
  /** Was der Autopilot wissen will, wie es im Ticket steht; fehlt, wenn dort nichts steht. */
  question: v.exactOptional(v.string()),
  /** Er lässt sich dem Autopiloten übergeben (`mayHandOver`). */
  ready: v.exactOptional(v.literal(true)),
  /**
   * Warum sich an seiner Akte nichts speichern lässt: `unsavable` sonst lesbar, `unread` als Ganzes nicht, bei
   * `newer-version` ist sie in Ordnung und Minimap zu alt, bei `copies` offen, welche von zwei Fassungen gilt. Datei und Ordner nennt nur der Rechner.
   */
  damage: v.exactOptional(v.picklist(['unsavable', 'unread', 'newer-version', 'copies'])),
  updatedAt: v.exactOptional(v.number())
})
export type PrGlance = v.InferOutput<typeof prGlance>

/** Ein Branch ohne Pull Request (remote-control/34): sein letzter Commit und sein Abstand zu main. */
export const branchGlance = v.object({ name: v.string(), updatedAt: v.number(), ahead: count, behind: count })
export type BranchGlance = v.InferOutput<typeof branchGlance>

const checkStates = ['passed', 'failed', 'running', 'skipped', 'cancelled', 'unknown'] as const
export type PrCheckState = (typeof checkStates)[number]

/** Warum Angaben fehlen. */
const problems = [
  'offline',
  'signed-out',
  'unavailable',
  'stale',
  'missing',
  'conflict',
  'busy',
  'unsupported'
] as const
export type PrViewProblem = (typeof problems)[number]

/** `none`: kein Diff (Bild, bei der Plattform zu groß). `cut`: gekürzt. `large`: weggelassen, weil es insgesamt zu viel ist. */
const prFileView = v.object({
  path: v.string(),
  added: count,
  removed: count,
  patch: v.string(),
  gap: v.exactOptional(v.picklist(['none', 'cut', 'large']))
})
export type PrFileView = v.InferOutput<typeof prFileView>

const comment = v.object({
  author: v.string(),
  body: v.string(),
  cut: v.exactOptional(v.literal(true)),
  at: v.exactOptional(v.number()),
  place: v.exactOptional(v.string())
})

const projectCheckView = v.object({
  title: v.string(),
  required: v.boolean(),
  state: projectCheckSchema.entries.state,
  because: projectCheckSchema.entries.because,
  manual: projectCheckSchema.entries.manual,
  remote: projectCheckSchema.entries.remote,
  own: projectCheckSchema.entries.own,
  /** Eine offene Gruppe (checks/25): der Name, den ihre Checks unter `group` nennen. */
  open: v.exactOptional(v.string()),
  group: v.exactOptional(v.string()),
  does: projectCheckSchema.entries.does,
  category: projectCheckSchema.entries.category,
  labels: projectCheckSchema.entries.labels,
  /** Er ist für eine der geänderten Dateien wesentlich (checks/22). */
  touches: v.exactOptional(v.literal(true)),
  /** Womit ihn das Handy ändert (checks/21); fehlt, wo das nicht geht. */
  edit: v.exactOptional(v.object({ name: v.string(), revision: v.string() })),
  /** Womit das Handy sein Dokument liest (checks/24): in dem Commit, der gerade zu sehen ist. */
  document: v.exactOptional(v.object({ name: v.string(), commit: v.string() })),
  commit: v.exactOptional(v.string()),
  ms: v.exactOptional(count),
  parts: v.exactOptional(checkOutcomeSchema.entries.parts)
})
export type ProjectCheckView = v.InferOutput<typeof projectCheckView>

export const prView = v.object({
  description: v.string(),
  descriptionCut: v.exactOptional(v.literal(true)),
  author: v.string(),
  assignees: v.array(v.string()),
  branch: v.nullable(v.string()),
  base: v.nullable(v.string()),
  /** `state`: der Titel der Spalte; fehlt, wenn sich das Ticket auf dem Rechner nicht lesen lässt. */
  tickets: v.object({
    items: v.array(
      v.object({
        name: v.string(),
        state: v.exactOptional(v.string()),
        /** Sein Pfad im Projekt; damit lässt es sich öffnen und lösen. Eine ältere Fassung schickt ihn nicht. */
        path: v.exactOptional(v.string()),
        /** Zählt im Fortschritt als gebaut. */
        built: v.exactOptional(v.literal(true)),
        /** Auf dem Rechner gibt es keine lesbare Datei dazu. */
        missing: v.exactOptional(v.literal(true))
      })
    ),
    total: count
  }),
  problem: v.exactOptional(v.picklist(problems)),
  /** Was der Rechner anders hat; gezeigt wird der Stand der Plattform. */
  apart: v.exactOptional(prApartSchema),
  /** Der Commit, den Änderungen und Prüfungen zeigen; fehlt, wenn sich beides nicht lesen ließ. */
  head: v.exactOptional(v.string()),
  /** `more`: Es sind mindestens so viele. */
  commits: v.exactOptional(v.object({ count, more: v.boolean() })),
  /** Fehlt, wenn sich kein Diff lesen ließ. `total`, `added` und `removed` zählen auch, was in `items` fehlt. */
  files: v.exactOptional(v.object({ items: v.array(prFileView), total: count, added: count, removed: count })),
  /** Fehlt ohne Stand der Plattform, ebenso `comments`. */
  checks: v.exactOptional(
    v.array(v.object({ name: v.string(), state: v.picklist(checkStates), ms: v.exactOptional(count) }))
  ),
  /** Die Checks des Projekts auf dem Rechner (checks/06), `parts` mit dem Ende der Ausgaben; fehlt ohne solche. */
  projectChecks: v.exactOptional(v.array(projectCheckView)),
  /** Hier lassen sich eigene Checks anlegen (checks/21): Er ist offen, und sein Branch liegt auf dem Rechner. */
  checksOpen: v.exactOptional(v.literal(true)),
  /** Hier lassen sich Tickets verknüpfen (remote-control/530): Er ist offen, und seine Akte liegt auf dem Rechner. */
  ticketsOpen: v.exactOptional(v.literal(true)),
  /** Die jüngsten; `total` zählt alle. */
  comments: v.exactOptional(v.object({ items: v.array(comment), total: count }))
})
export type PrView = v.InferOutput<typeof prView>

type Ownable = Pick<PullRequest, 'assignees' | 'platform' | 'stage' | 'blockers'>

export const isMine = (pr: Ownable, login: string | null): boolean =>
  login !== null && (pr.assignees.includes(login) || (pr.platform?.own ?? pr.platform?.author === login))
export const isInReview = (pr: Ownable): boolean =>
  pr.stage === 'in-review' || !!pr.platform?.labels.includes('ready-for-feedback')
export const isBlocked = (pr: Ownable): boolean => pr.blockers.length > 0 || !!pr.platform?.labels.includes('blocked')
