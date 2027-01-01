/**
 * Ein Pull Request zum Lesen für andere Teile (`shared/pull-request-view.ts`): Zeile und Einzelheiten, in der Größe
 * begrenzt. Was gekürzt ist, steht dabei. Rein; Lesen und Netz liegen bei `index.ts` und beim Anbieter der Fähigkeit.
 */
import { cappedPatch } from '../../shared/git/diff-lines'
import {
  isBlocked,
  isInReview,
  type PrCheckState,
  type PrFileView,
  type PrGlance,
  type PrView,
  type PrViewProblem,
  type ProjectCheckView
} from '../../shared/pull-request-view'
import { questionTexts } from '../../shared/autopilot/check-red'
import { handoverOf, mayHandOver } from '../../shared/pull-request-handover'
import type { PrInspection, PrMessage, PrReason, PrResult, PullRequest } from '../../shared/pull-requests'
import type { Ticket, WorkflowConfig } from '../../shared/workflow/model'
import { columnOf, isBuiltColumn } from '../../shared/workflow/board'
import { touchedBy, type CheckOutcome, type ProjectCheck, type PlatformCheck } from '../../shared/pr-checks'
import { startOf } from '../../shared/util/cut-text'
import { changedFiles, type ChangedFile } from './changed-files'
import { isRecorded } from './state'

export { prTickets } from './checks'

/** So viele Tickets liest und zeigt die Ansicht höchstens. */
export const MAX_TICKETS = 500
const MAX_NAME = 500
const MAX_DESCRIPTION = 20_000
const MAX_QUESTION = 4_000
const MAX_CHECKS = 300
/** So viele Teile eines Checks, mit so viel vom Ende ihrer Ausgabe. */
const MAX_PARTS = 20
const MAX_OUTPUT = 4_000
const MAX_COMMENTS = 100
const MAX_COMMENT = 4_000
const MAX_FILES = 300
const MAX_FILE_LINES = 400
const MAX_FILE_CHARS = 20_000
const MAX_DIFF_CHARS = 300_000
/** So viele Commits nennt der lokale Vergleich höchstens (`compare`). */
const LOCAL_COMMITS = 100
/** So viele nennt GitHub höchstens; dann kommen auch die Dateien von dort. */
const GITHUB_COMMITS = 250

const name = (text: string): string => startOf(text, MAX_NAME)

function damageOf({ damage }: PullRequest): Pick<PrGlance, 'damage'> {
  if (!damage) return {}
  if (damage.kind === 'newer-version' || damage.kind === 'copies') return { damage: damage.kind }
  return { damage: damage.unread ? 'unread' : 'unsavable' }
}

interface PrTicket {
  path: string
  ticket: Ticket | undefined
}

function isBuilt({ ticket }: PrTicket, config: WorkflowConfig): boolean {
  return !!ticket && isBuiltColumn(columnOf(ticket, config), config)
}
/** So viele Tickets hat er; gelesen sind höchstens `MAX_TICKETS` davon. */
const ticketCount = ({ tickets: named }: PullRequest, read: readonly PrTicket[]): number =>
  Math.max(named.length, read.length)
/** Was nicht gelesen ist, zählt als offen. */
function progressOf(pr: PullRequest, tickets: readonly PrTicket[], config: WorkflowConfig): Pick<PrGlance, 'progress'> {
  if (!tickets.length) return {}
  const built = tickets.filter((ticket) => isBuilt(ticket, config)).length
  return { progress: { built, total: ticketCount(pr, tickets) } }
}

/** Die jüngste Frage im ersten ungebauten Ticket, das eine hat: Der Autopilot baut der Reihe nach. */
export function questionIn(tickets: readonly PrTicket[], config: WorkflowConfig): string | undefined {
  for (const item of tickets) {
    const asked = !isBuilt(item, config) && questionTexts(item.ticket?.comments ?? '').at(-1)
    if (asked) return startOf(asked, MAX_QUESTION)
  }
  return undefined
}

/** Sagt die Plattform ein anderes Ziel als der Datensatz, gilt sie. */
const targetOf = ({ target, base }: PullRequest): string | null => target ?? base

/** Der Branch eines Forks fehlt: Er kann heißen wie einer von hier. */
function branchesOf(pr: PullRequest): Pick<PrGlance, 'branch' | 'base'> {
  const base = targetOf(pr)
  return { ...(pr.branch && !pr.platform?.fork && { branch: pr.branch }), ...(base && { base }) }
}

/** Wann er übernommen oder geschlossen wurde; ohne diese Angabe seine letzte Änderung. */
function endOf({ endedAt, mergedAt, updatedAt }: PullRequest): number | undefined {
  // Azure DevOps nennt die Zeit nur als Text.
  const merged = Date.parse(mergedAt ?? '')
  return endedAt ?? (Number.isNaN(merged) ? updatedAt : merged)
}
export const isSettled = ({ merged, closed }: PullRequest): boolean => merged || closed
/** Die neuesten zuerst; wovon keine Zeit bekannt ist, am Ende. */
export const lastDone = (items: readonly PullRequest[]): PullRequest[] =>
  items.filter(isSettled).toSorted((a, b) => (endOf(b) ?? 0) - (endOf(a) ?? 0))

/** Was von einem erledigten noch gilt: Was jemand tun müsste oder könnte, fehlt. */
function doneGlance(pr: PullRequest, open: PrGlance): PrGlance {
  const { id, number, platform, url, title, stage, branch, base, progress, damage } = open
  const at = endOf(pr)
  return {
    ...{ id, title, stage, draft: false, review: false, blocked: false, blockers: [] },
    done: pr.merged ? 'merged' : 'closed',
    ...(number !== undefined && { number }),
    ...(platform && { platform }),
    ...(url && { url }),
    ...(branch && { branch }),
    ...(base && { base }),
    ...(progress && { progress }),
    ...(damage && { damage }),
    ...(at !== undefined && { updatedAt: at })
  }
}

export function glanceOf(pr: PullRequest, tickets: readonly PrTicket[], config: WorkflowConfig): PrGlance {
  const open = openGlance(pr, tickets, config)
  return isSettled(pr) ? doneGlance(pr, open) : open
}

function openGlance(pr: PullRequest, tickets: readonly PrTicket[], config: WorkflowConfig): PrGlance {
  const { platform, updatedAt } = pr
  const { ci, conflict } = platform?.signals ?? {}
  const handover = handoverOf(pr)
  const { progress } = progressOf(pr, tickets, config)
  const question = handover === 'question' ? questionIn(tickets, config) : undefined
  // Alles gebaut und niemand mehr daran: Jetzt ist der Nutzer dran, auch wenn die Plattform noch einen Entwurf zeigt.
  const built = !!progress && progress.built === progress.total && !handover
  return {
    id: pr.id,
    ...(platform && { number: platform.number, platform: platform.kind }),
    ...(platform?.url.startsWith('https://') && { url: platform.url }),
    title: name(pr.title),
    stage: pr.stage,
    draft: platform?.draft ?? false,
    review: isInReview(pr) || built,
    blocked: isBlocked(pr),
    // Ohne Datensatz steht nur das Label da, nicht der Grund.
    blockers: pr.blockers
      .filter((ref) => ref !== 'blocked')
      .slice(0, 5)
      .map(name),
    ...(ci && ci !== 'unknown' && { ci }),
    ...(conflict !== undefined && { conflict }),
    ...branchesOf(pr),
    ...(progress && { progress }),
    ...(handover && { handover }),
    ...(question && { question }),
    ...(!built && mayHandOver(pr, tickets.length) && { ready: true }),
    ...damageOf(pr),
    ...(updatedAt !== undefined && { updatedAt })
  }
}

const STATES: Record<string, PrCheckState> = {
  success: 'passed',
  failure: 'failed',
  error: 'failed',
  timed_out: 'failed',
  startup_failure: 'failed',
  action_required: 'failed',
  queued: 'running',
  in_progress: 'running',
  pending: 'running',
  waiting: 'running',
  requested: 'running',
  skipped: 'skipped',
  neutral: 'skipped',
  cancelled: 'cancelled'
}

const TYPED: Record<PlatformCheck['state'], PrCheckState> = {
  passed: 'passed',
  failed: 'failed',
  running: 'running',
  cancelled: 'cancelled',
  stale: 'unknown',
  skipped: 'skipped',
  'not-applicable': 'skipped',
  unknown: 'unknown'
}

/** Ohne `runs` (Azure DevOps) die Checks selbst; fehlt davon etwas, darf der Rest nicht wie „alles bestanden“ aussehen. */
function typedChecks({ checks, checksPassed }: PrInspection): Pick<PrView, 'checks'> {
  const shown = checks.slice(0, MAX_CHECKS).map((check) => ({ name: name(check.name), state: TYPED[check.state] }))
  const open = shown.some(({ state }) => state !== 'passed' && state !== 'skipped')
  return checksPassed === undefined && !open ? {} : { checks: shown }
}

function checksOf(inspection: PrInspection): Pick<PrView, 'checks'> {
  const { runs } = inspection
  if (!runs) return typedChecks(inspection)
  return {
    checks: runs.slice(0, MAX_CHECKS).map(({ name: title, result, ms }) => ({
      name: name(title),
      state: STATES[result] ?? 'unknown',
      ...(ms !== undefined && { ms })
    }))
  }
}

/** Womit ihn das Handy einordnet: Kategorie, Labels und seine offene Gruppe (checks/18, 25). */
const placed = ({ name, category, labels, open, group }: ProjectCheck) => ({
  ...(category !== undefined && { category }),
  ...(labels && { labels }),
  ...(open && { open: name }),
  ...(group !== undefined && { group })
})

/** Die Checks des Projekts; `outcomes` sind die gelesenen Läufe nach ihrer Kennung. */
function projectChecksIn(
  { projectChecks = [], files, head }: PrInspection,
  outcomes: ReadonlyMap<string, CheckOutcome>
): Pick<PrView, 'projectChecks'> {
  if (!projectChecks.length) return {}
  const touching = new Set(projectChecks.filter((check) => touchedBy(check, files)))
  // Was diese Änderung betrifft, steht oben.
  const ordered = [...touching, ...projectChecks.filter((check) => !touching.has(check))]
  return {
    projectChecks: ordered.slice(0, MAX_CHECKS).map((check): ProjectCheckView => {
      const { required, manual, remote, state, because, commit, durationMs, run, own, does, revision } = check
      const parts = run === undefined ? undefined : outcomes.get(run)?.parts
      return {
        ...{ title: name(check.title), required, state },
        ...(because && { because }),
        ...(manual && { manual }),
        ...(remote !== undefined && { remote: name(remote) }),
        ...(own && { own }),
        ...(touching.has(check) && { touches: true as const }),
        ...(does && { does }),
        ...placed(check),
        ...(revision !== undefined && { edit: { name: check.name, revision } }),
        ...(does?.kind === 'document' && { document: { name: check.name, commit: head } }),
        ...(commit !== undefined && { commit: commit.slice(0, 7) }),
        ...(durationMs !== undefined && { ms: Math.round(durationMs) }),
        ...(parts && { parts: parts.slice(0, MAX_PARTS).map(shortPart) })
      }
    })
  }
}

function shortPart({ title, output, ...part }: CheckOutcome['parts'][number]): CheckOutcome['parts'][number] {
  if (output === undefined) return { ...part, title: name(title) }
  const long = output.length > MAX_OUTPUT
  return { ...part, title: name(title), output: long ? output.slice(-MAX_OUTPUT) : output, ...(long && { cut: true }) }
}

function commentsOf(messages: PrMessage[] | undefined): Pick<PrView, 'comments'> {
  if (!messages) return {}
  const items = [...messages]
    .sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
    .slice(-MAX_COMMENTS)
    .map(({ author, body, at, place }) => ({
      author: name(author),
      body: startOf(body, MAX_COMMENT),
      ...(body.length > MAX_COMMENT && { cut: true as const }),
      ...(at !== undefined && { at }),
      ...(place && { place: name(place) })
    }))
  return { comments: { items, total: messages.length } }
}

/** Höchstens so viele Zeilen und Zeichen, bis zum Ende der letzten ganzen Zeile. */
function shortPatch(patch: string): string {
  const lines = cappedPatch(patch, MAX_FILE_LINES).patch
  return lines.length > MAX_FILE_CHARS ? lines.slice(0, lines.lastIndexOf('\n', MAX_FILE_CHARS) + 1) : lines
}

function fileView({ path, added, removed, patch, complete }: ChangedFile, room: number): PrFileView {
  const file = { path: name(path), added, removed }
  if (!patch) return { ...file, patch, ...(!complete && { gap: 'none' as const }) }
  const shown = shortPatch(patch)
  if (shown.length > room) return { ...file, patch: '', gap: 'large' }
  return { ...file, patch: shown, ...((!complete || shown.length < patch.length) && { gap: 'cut' as const }) }
}

function filesOf({ diff, files }: PrInspection): Pick<PrView, 'files'> {
  const all = changedFiles(diff, files)
  const sum = (key: 'added' | 'removed') => all.reduce((total, file) => total + file[key], 0)
  let room = MAX_DIFF_CHARS
  const items = all.slice(0, MAX_FILES).map((file) => {
    const shown = fileView(file, room)
    room -= shown.patch.length
    return shown
  })
  return { files: { items, total: all.length, added: sum('added'), removed: sum('removed') } }
}

const NAMED: Partial<Record<PrReason, PrViewProblem>> = {
  offline: 'offline',
  'signed-out': 'signed-out',
  stale: 'stale',
  missing: 'missing',
  conflict: 'conflict',
  copies: 'conflict',
  busy: 'busy',
  unsupported: 'unsupported'
}

function inspected(result: PrResult<PrInspection>, outcomes: ReadonlyMap<string, CheckOutcome>): Partial<PrView> {
  if ('reason' in result) return { problem: NAMED[result.reason] ?? 'unavailable' }
  const { head, commits, files, remoteProblem, messages, diffMissing, apart, incomplete } = result.value
  // Genau so viele, wie GitHub höchstens nennt, sind nur dann mehr, wenn etwas fehlt.
  const isCapped = files ? !!incomplete && commits.length >= GITHUB_COMMITS : commits.length >= LOCAL_COMMITS
  return {
    ...(head && { head }),
    ...(!diffMissing && {
      commits: { count: commits.length, more: isCapped },
      ...filesOf(result.value)
    }),
    ...checksOf(result.value),
    ...projectChecksIn(result.value, outcomes),
    ...commentsOf(messages),
    ...(apart && { apart }),
    ...(remoteProblem && { problem: NAMED[remoteProblem] ?? 'unavailable' })
  }
}

/** `mehrere-konten/21 Konto je Projekt`; ohne lesbares Ticket der Name seiner Datei. */
function ticketView(read: PrTicket, config: WorkflowConfig): PrView['tickets']['items'][number] {
  const { path, ticket } = read
  if (!ticket) return { name: name(path.replace(/^.*?([^/]+)\/issues\/([^/]+)\.md$/, '$1/$2')), path, missing: true }
  const column = columnOf(ticket, config)
  return {
    name: name(`${ticket.feature}/${ticket.number} ${ticket.title}`),
    state: config.columns.find(({ id }) => id === column)?.title ?? column,
    path,
    ...(isBuilt(read, config) && { built: true as const })
  }
}

export function viewOf(
  pr: PullRequest,
  tickets: readonly PrTicket[],
  config: WorkflowConfig,
  result: PrResult<PrInspection>,
  outcomes: ReadonlyMap<string, CheckOutcome> = new Map()
): PrView {
  const { assignees, branch, platform } = pr
  // Die Liste der Plattform kann den Text kürzen; ohne eigenen Datensatz gilt der volle aus den Einzelheiten.
  const full = isRecorded(pr) || 'reason' in result ? undefined : result.value.description
  const description = full ?? pr.description
  return {
    description: startOf(description, MAX_DESCRIPTION),
    ...(description.length > MAX_DESCRIPTION && { descriptionCut: true as const }),
    author: name(platform?.author ?? ''),
    assignees: assignees.slice(0, 20).map(name),
    branch,
    base: targetOf(pr),
    tickets: {
      items: tickets.map((ticket) => ticketView(ticket, config)),
      total: ticketCount(pr, tickets)
    },
    ...inspected(result, outcomes),
    ...(pr.local && !isSettled(pr) && { ticketsOpen: true as const }),
    ...('value' in result && result.value.projectChecks && pr.local && !pr.closed && { checksOpen: true as const })
  }
}
