/**
 * Pull Requests auf dem Handy (remote-control/12): was der Rechner schickt und die Handyseite mit diesen Schemas liest.
 * Zeiten sind Dauern statt Zeitpunkte, denn die Uhr des Handys kann anders gehen.
 */
import * as v from 'valibot'
import { handoverMoves, handoverRefusals } from '../pull-request-handover'
import { branchGlance, prGlance, prView, syncProblems } from '../pull-request-view'

const uuid = v.pipe(v.string(), v.uuid())
/** Ab welcher Stelle eine Seite des Erledigten beginnt. */
export const pastFrom = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(999_999_999))
const ago = v.optional(v.pipe(v.number(), v.minValue(0)))
const { updatedAt: _updatedAt, ...glance } = prGlance.entries

export const remotePull = v.object({
  ...glance,
  /** Name des offenen Projekts. */
  project: v.string(),
  /** Ein Chat dazu arbeitet, oder er wartet auf dich; wartet einer von mehreren, gilt das. */
  chat: v.exactOptional(v.picklist(['running', 'waiting'])),
  /** Unter wem er im eigenen Baum steht (remote-control/317): die Kennung eines anderen aus derselben Liste. */
  under: v.exactOptional(v.string()),
  /** Sein Platz in der eigenen Reihenfolge, von oben; fehlt, solange ihn niemand einordnete. */
  place: v.exactOptional(v.number()),
  /** So lange liegt seine letzte bekannte Änderung zurück, in Millisekunden. */
  quietMs: ago
})
export type RemotePull = v.InferOutput<typeof remotePull>

const { updatedAt: _branchAt, ...branch } = branchGlance.entries
const remoteBranch = v.object({ ...branch, project: v.string(), quietMs: ago })
export type RemoteBranch = v.InferOutput<typeof remoteBranch>

const tickets = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
/** Ein Feature des Backlogs (remote-control/325). Welche Arbeit dazugehört, steht an ihr (`RemotePull.features`). */
const remoteFeature = v.object({
  id: v.string(),
  project: v.string(),
  title: v.string(),
  /** Die Kennung eines Eintrags in `epics` desselben Projekts. */
  epic: v.exactOptional(v.string()),
  /** Der Anfang seiner Beschreibung. */
  text: v.exactOptional(v.string()),
  /** Seine Tickets, ohne geschlossene; jedes zählt einmal: offen, gebaut zur Prüfung, wartet auf einen Menschen. */
  tickets: v.object({ open: tickets, built: tickets, human: tickets }),
  /** Die Kennungen seiner letzten Chats, zuerst wartende und arbeitende. */
  chats: v.exactOptional(v.array(v.string())),
  /** Ein Chat daran, der zu keinem offenen Pull Request gehört, arbeitet oder wartet auf dich; wartet einer von mehreren, gilt das. */
  chat: v.exactOptional(v.picklist(['running', 'waiting'])),
  /** So lange wartet der älteste davon. */
  waitingMs: ago,
  /** So lange liegt die letzte Aktivität eines Chats daran zurück. */
  quietMs: ago
})
export type RemoteFeature = v.InferOutput<typeof remoteFeature>
const remoteEpic = v.object({
  id: v.string(),
  project: v.string(),
  title: v.string(),
  /** Es lässt sich nicht ordnen (327). */
  fixed: v.exactOptional(v.literal(true))
})
export type RemoteEpic = v.InferOutput<typeof remoteEpic>

export const remotePullList = v.object({
  rows: v.array(remotePull),
  /** Branches ohne Pull Request (remote-control/34). */
  branches: v.optional(v.array(remoteBranch), []),
  /** Epics und Features in der Rangfolge des Boards; nur, wenn das Handy sie verlangt. */
  epics: v.exactOptional(v.array(remoteEpic)),
  features: v.exactOptional(v.array(remoteFeature)),
  /** Je offenem Projekt, wie alt sein Abgleich mit der Plattform ist; ohne `syncedMs` gab es noch keinen. `problem`: warum kein neuerer da ist. `fetchedMs` und `fetchFailed`: dasselbe für den Git-Server. */
  projects: v.array(
    v.object({
      name: v.string(),
      syncedMs: ago,
      problem: v.optional(v.picklist(['busy', ...syncProblems])),
      fetchedMs: ago,
      fetchFailed: v.optional(v.literal(true)),
      /** Womit sich Epics und Features dieses Projekts ordnen lassen (327); nur mit ihnen zusammen. */
      ranking: v.exactOptional(v.object({ project: v.string(), revision: v.string() })),
      /** Nur bei Erledigtem: ab welcher Stelle es weitergeht; fehlt am Ende. */
      next: v.optional(pastFrom)
    })
  )
})
export type RemotePullList = v.InferOutput<typeof remotePullList>

const { comments: _comments, ...view } = prView.entries
const remoteComment = v.object({
  author: v.string(),
  body: v.string(),
  cut: v.optional(v.literal(true)),
  place: v.optional(v.string()),
  agoMs: ago
})
const remotePullView = v.object({
  row: remotePull,
  /** Die Kennung seines Projekts, für Aufträge an seine Checks (checks/23); fehlt, solange nur Bekanntes dasteht. */
  projectId: v.exactOptional(v.pipe(v.string(), v.uuid())),
  view: v.object({
    ...view,
    comments: v.optional(v.object({ items: v.array(remoteComment), total: v.number() }))
  }),
  /** So alt ist, was die Plattform hier nennt; fehlt, wenn es gerade gelesen ist. */
  agoMs: ago,
  /** Nur, was der Rechner schon hatte: Der volle Stand kann mehr nennen. */
  pending: v.optional(v.literal(true))
})
export type RemotePullView = v.InferOutput<typeof remotePullView>

/** Was die Regel „Braucht dich“ von einem Pull Request wissen muss. */
type Waitable = Pick<RemotePull, 'done' | 'handover' | 'chat' | 'ci' | 'conflict' | 'stage' | 'blocked' | 'draft'>

/**
 * Worauf er bei dir wartet (remote-control/316), der erste Grund in dieser Folge: `answer`: Autopilot oder Chat wartet auf
 * eine Antwort oder Freigabe. `ci` und `conflict`: CI rot oder Konflikt mit der Basis, und niemand arbeitet daran.
 * `review` und `merge`: fertig, als Entwurf oder nicht. Ein unbekannter Konflikt ist kein Grund, und „fertig“ gilt dann nicht.
 */
export function pullWaits(pull: Waitable): 'answer' | 'ci' | 'conflict' | 'review' | 'merge' | undefined {
  const { done, handover, chat, ci, conflict, stage, blocked, draft } = pull
  if (done) return undefined
  if (handover === 'question' || chat === 'waiting') return 'answer'
  if (handover || chat) return undefined
  if (ci === 'failed') return 'ci'
  if (conflict) return 'conflict'
  const finished = stage === 'in-review' && ci === 'passed' && conflict === false && !blocked
  if (!finished) return undefined
  return draft ? 'review' : 'merge'
}
/** Dieselbe Regel für die Zahl am Reiter, den Schalter und die Zeilen. */
export const pullNeedsYou = (pull: Waitable): boolean => pullWaits(pull) !== undefined

/** Die Kennungen der Pull Requests, die auf dich warten: `pulls`, an denen der Autopilot fragt (darüber kommt eine Meldung), und `others`. */
export const remoteWaiting = v.object({ pulls: v.array(v.string()), others: v.optional(v.array(v.string()), []) })
export type RemoteWaiting = v.InferOutput<typeof remoteWaiting>

/** Die laufenden Sessions eines Pull Requests als Kennungen aus der Liste der Sessions (`RemoteRow`). */
export const remotePullSessions = v.object({
  sessions: v.array(v.string()),
  /** Ob sein Branch auf dem Rechner in einem Worktree liegt; fehlt, wenn sich das gerade nicht lesen lässt. */
  worktree: v.optional(v.boolean()),
  /** Das Projekt (`RemoteProject`), in dem zu ihm eine neue Session beginnen kann, notfalls in einem neuen Worktree, wenn dieses Gerät starten darf. */
  startIn: v.optional(v.string())
})
export type RemotePullSessions = v.InferOutput<typeof remotePullSessions>

/** Dem Autopiloten übergeben, zurücknehmen (remote-control/23) oder ihn nach einer Antwort weiterarbeiten lassen (25). */
export const remoteHandover = v.strictObject({ pull: uuid, move: v.picklist(handoverMoves) })
export type RemoteHandover = v.InferOutput<typeof remoteHandover>
/** Ohne `reason` steht es auf GitHub. */
export const remoteHanded = v.object({ reason: v.optional(v.picklist(handoverRefusals)) })
export type RemoteHanded = v.InferOutput<typeof remoteHanded>

/**
 * Einen Pull Request im eigenen Baum an eine andere Stelle setzen. `seen`: alle, wie sie gerade dastehen, auch
 * zugeklappte; daraus bekommt einen Platz, wer noch keinen hat. Ohne `seen` bleibt die Reihenfolge, wie sie ist.
 */
export const remoteArrangement = v.strictObject({
  pull: uuid,
  spot: v.variant('how', [
    v.strictObject({ how: v.picklist(['before', 'after', 'into']), at: uuid }),
    v.strictObject({ how: v.literal('top') }),
    // Nimmt den letzten Schritt zurück, wenn es seiner war und seitdem niemand etwas änderte.
    v.strictObject({ how: v.literal('back') })
  ]),
  seen: v.optional(v.pipe(v.array(uuid), v.maxLength(500)), [])
})
export type RemoteArrangement = v.InferOutput<typeof remoteArrangement>
/**
 * Warum es blieb, wie es war. `within`: Er stünde unter sich selbst, etwa weil ein anderes Gerät schneller war. `changed`:
 * Seit dem Schritt, der zurück sollte, änderte sich die Ordnung.
 */
export const arrangementRefusals = ['gone', 'within', 'changed', 'failed'] as const
export type ArrangementRefusal = (typeof arrangementRefusals)[number]
/** Ohne `reason` ist es gespeichert. */
export const remoteArranged = v.object({ reason: v.optional(v.picklist(arrangementRefusals)) })
export type RemoteArranged = v.InferOutput<typeof remoteArranged>

/** Mit `reason` ließ sich der Pull Request gerade nicht lesen; seine Zeile aus der Liste gilt weiter. */
export const remotePullAnswer = v.union([remotePullView, v.object({ reason: v.picklist(['busy', 'unavailable']) })])
export type RemotePullAnswer = v.InferOutput<typeof remotePullAnswer>

/** Ein verknüpftes Ticket zum Lesen (remote-control/532); mit `reason` ließ es sich gerade nicht lesen. */
const remotePullTicket = v.object({ title: v.string(), text: v.string() })
export const remotePullTicketAnswer = v.union([remotePullTicket, v.object({ reason: v.literal('unavailable') })])
export type RemotePullTicketAnswer = v.InferOutput<typeof remotePullTicketAnswer>

/** Die Einzelansichten des Handys aus einer Antwort des Tors. */
export const remoteInspection = v.strictObject({
  ticket: v.optional(remotePullTicketAnswer),
  details: v.optional(remotePullAnswer),
  sessions: v.optional(remotePullSessions)
})
