import type * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { branchName, commitHash } from '../../shared/git/checkout-ids'
import type { CHECK_RESULTS, labelName, PrWatchReason, REVIEW_VERDICTS } from '../../shared/pull-request-watch'

type BranchName = v.InferOutput<typeof branchName>
type Commit = v.InferOutput<typeof commitHash>
type Verdict = (typeof REVIEW_VERDICTS)[number]

/** Ein Kommentar oder eine angefragte Review, nur als Kennung und Zeit. */
export interface PullNote {
  id: string
  /** In Millisekunden seit 1970. */
  at: number
  /** Ein Kommentar von jemandem, der im Repository schreiben darf; nur für neue bekannt. */
  writer?: boolean
}

/** Ein Pull Request, soweit die Ereignisse ihn brauchen (workflows/71): ohne Titel, Beschreibung und Kommentare. */
export interface WatchedPull {
  number: number
  branch: BranchName
  base: BranchName
  /** Der Kopf des Pull Requests. */
  commit: Commit
  draft: boolean
  open: boolean
  merged: boolean
  /** Aus einem anderen Repository, oder die Herkunft ist nicht bekannt. */
  fork: boolean
  labels: v.InferOutput<typeof labelName>[]
  /** Wann ein Label zuletzt gesetzt wurde, in Millisekunden seit 1970; was GitHub nicht nennt, fehlt. */
  labeledAt: ReadonlyMap<string, number>
  /** Der Stand der Prüfungen auf `commit`; `null` ohne Prüfungen. */
  checks: 'running' | (typeof CHECK_RESULTS)[number] | null
  /** Eine Prüfung auf `commit` ist gescheitert, auch wenn andere noch laufen. */
  failing: boolean
  /** Abgegebene Reviews mit ihrem Commit, die älteste zuerst; eine verworfene hat kein Urteil mehr. */
  reviews: { id: string; verdict: Verdict | null; commit: string | null }[]
  /** Die jüngsten Kommentare, auch die im Code, und die jüngsten Bitten um ein Review. */
  comments: PullNote[]
  reviewRequests: PullNote[]
  /** Ein Konflikt mit dem Zielbranch; `null`, solange GitHub es noch nicht weiß. */
  conflict: boolean | null
  /** Die GitHub-Logins der Zugewiesenen (workflows/74); `null`, wenn sie sich nicht vollständig lesen ließen. */
  assignees: string[] | null
  /** Wann er angelegt wurde, in Millisekunden seit 1970. */
  createdAt: number
}

/** Was das vorige Lesen schon kennt. */
export interface KnownPulls {
  repository: string
  /** Die höchste Nummer; ein neuer Pull Request hat eine höhere. */
  highest: number
  /** Die Nummern, die offen waren, und geschlossene, auf die noch ein Autopilot wartet: Sie werden einzeln gelesen. */
  open: number[]
  /** Die Kommentare, die schon bekannt sind; ohne sie gilt keiner als neu. */
  comments?: ReadonlySet<string> | undefined
}

/** Ein Branch auf GitHub, auf dessen Commits jemand hört (remote-control/236), mit seinem zuletzt gelesenen Kopf. */
export interface KnownBranch {
  branch: BranchName
  commit?: Commit | null | undefined
}

export interface BranchHead {
  branch: BranchName
  /** `null`: Es gibt ihn nicht. */
  commit: Commit | null
  /** Wie viele Commits seit dem bekannten Kopf dazukamen; fehlt, wenn GitHub es nicht sagt. */
  commits?: number
  /** Der bekannte Kopf gehört nicht mehr zum Verlauf. */
  rewritten?: boolean
}

/**
 * Der gelesene Stand: jeder offene Pull Request; mit `KnownPulls` dazu jeder, der seither geschlossen wurde, auch einer, der
 * dazwischen erst entstand.
 */
export interface PullsRead {
  repository: string
  highest: number
  /** Der angemeldete Login; `null`, wenn GitHub ihn nicht nennt. */
  login: string | null
  pulls: WatchedPull[]
  /** Fehlt, wo niemand auf Branches hört. */
  branches?: BranchHead[]
}
export type PullsReply = { value: PullsRead } | { reason: PrWatchReason }

/** Der gespeicherte Stand je Umgebung. Die Fassung des Werts prüft der Dienst. */
export interface PullRequestWatchStore {
  /** Eine beschädigte Datei zählt als kein Stand; `unavailable`, wenn sie gerade nicht lesbar ist. */
  read(environment: AbsolutePath): { value: unknown } | { reason: 'unavailable' }
  /** `undefined` entfernt den Stand. Falsch heißt: nichts geschrieben. */
  write(environment: AbsolutePath, state: Record<string, unknown> | undefined): boolean
}
