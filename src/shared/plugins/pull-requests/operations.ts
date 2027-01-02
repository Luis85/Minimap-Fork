/**
 * Anwendungsfall „Pull Requests lesen“ (git/14): die Liste der Umgebung, die Einzelheiten eines Pull Requests, seine
 * CI-Läufe mit Protokollen und, was Minimap für die Autopiloten von GitHub weiß. Beigetragen von der Kern-Erweiterung
 * Pull Requests (E146); die Handler stehen in `src/main/ipc/plugins/pull-requests/operations.ts`. Rein.
 *
 * Getrennt von `./index.ts` und über `./contract.ts` an die Daten gehängt, damit die Schemas nicht im Einstieg der
 * Oberfläche landen (`npm run budget`).
 */
import * as v from 'valibot'
import { defineOperation } from '../../agent-api/define-operation'
import { FULL_HASH } from '../../git/history'
import { workflowRun } from '../../pr-actions'
import { claimStands, claimTarget, pullClaimSchema, type ClaimStream } from '../../pull-request-claim'
import { prWatchStateSchema, type PrWatchStream } from '../../pull-request-watch'
import { MAX_LINK_PULLS, MAX_LINK_TICKETS, ticketLinkOrders, ticketLinkResult } from '../../pull-request-ticket-links'
import { prInspectionSchema, prSnapshotSchema } from '../../pull-requests'

const read = { useCase: 'read-pull-requests', access: 'see', effect: 'read', needsApp: true } as const
const nothing = v.strictObject({})
const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(512))
const counter = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const EXAMPLE_ID = 'pr-2026-12-26-export-a1b2'

/** Warum ein Pull Request gar nicht erst gefragt wird. */
const onePullRequest = {
  missing: 'absent',
  damaged: 'other',
  copies: 'other',
  unavailable: 'other',
  cancelled: 'other'
} as const
/** Warum GitHub oder das Konto dort nicht antwortet. */
const account = { offline: 'other', 'signed-out': 'other' } as const

const ID = '"id" comes from pull-requests.list. '
const RECORD_WORDS =
  'missing: no such pull request, or its branch is gone. damaged, copies: its record needs repair by the human first. ' +
  'unavailable: it could not be read. '
const LIMIT_WORDS = 'rate-limit: GitHub takes no more requests for now; wait before you ask again. '
const ACCOUNT_WORDS = 'offline, signed-out: GitHub cannot be reached, or nobody is signed in. '
/** Was für den Aufrufer zu ist, fehlt ohne Hinweis. */
const SHUT = 'outside-scope: the folder is only for the human. '

export const pullRequestsList = defineOperation({
  ...read,
  id: 'pull-requests.list',
  input: nothing,
  output: prSnapshotSchema,
  reasons: { unavailable: onePullRequest.unavailable },
  description:
    'The pull requests of your environment (merge requests, PRs): those with a record in the project and those of its ' +
    'platform, open and closed, with branch, stage, tickets, blockers and labels. Asks no platform: it shows what the ' +
    'last sync brought, "syncedAt" is its time (milliseconds, null: never). "platform.kind" of a pull request is ' +
    'github or azure-devops, with repository and number as that platform writes them; null: it is only local. The ' +
    '"platform" beside "items" is the one the remote origin belongs to; without it there is none. ' +
    `unavailable: the project could not be read. ${SHUT}`
})

export const pullRequestsInspect = defineOperation({
  ...read,
  id: 'pull-requests.inspect',
  input: v.strictObject({
    id,
    /** Nur der Vergleich aus lokalen Commits, ohne die Plattform zu fragen. */
    local: v.optional(v.boolean())
  }),
  output: prInspectionSchema,
  reasons: {
    ...onePullRequest,
    ...account,
    invalid: 'other',
    busy: 'other',
    stale: 'conflict',
    unsupported: 'other',
    'no-diff': 'absent',
    'switched-off': 'other',
    'program-missing': 'other',
    'extension-missing': 'other',
    'not-found-or-denied': 'absent',
    timeout: 'other',
    'not-connected': 'other',
    'other-project': 'other'
  },
  description:
    'One pull request in detail: commits, diff, checks with name and state, comments and whether it was reviewed. ' +
    'Reads its platform once, GitHub or Azure DevOps, and changes nothing there. With "local": true it only compares ' +
    'local commits and asks no platform. If the platform does not answer but the commits are here, you get the local ' +
    'comparison with the reason in "remoteProblem"; otherwise the reason itself. ' +
    `${ID}${RECORD_WORDS}${ACCOUNT_WORDS}not-connected, switched-off, other-project: Azure DevOps is not connected for ` +
    'this folder on this computer, its extension is off, or origin belongs to another project; only the human can ' +
    'change that. program-missing, extension-missing: the az CLI or its extension is not installed. timeout, ' +
    'not-found-or-denied: Azure DevOps gave no answer, or no access. stale: the pull request moved meanwhile, read it ' +
    'again. no-diff: its commits are not here. busy: its branch is checked out in a way Minimap cannot read. invalid: ' +
    'it has no valid branches. unsupported: origin belongs to another platform. "credentialFiles": files with ' +
    'credentials, such as .env; "diff" and "files" only name them, and comments on them are missing. ' +
    SHUT.trim(),
  example: { id: EXAMPLE_ID }
})

/** Welcher Stand gemeint ist: So fällt auf, wenn der Pull Request weiterging oder ein anderes Konto aktiv ist. */
const target = {
  id,
  head: v.optional(v.pipe(v.string(), v.regex(FULL_HASH))),
  login: v.optional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(512)))
}
const runReasons = {
  ...onePullRequest,
  ...account,
  'rate-limit': 'other',
  unsupported: 'other',
  forbidden: 'other',
  stale: 'conflict'
} as const
const TARGET =
  `${ID}"head" is the commit you mean, from pull-requests.inspect; without it the one of the last sync. "login" is ` +
  'the GitHub account you expect, if it matters. unsupported: not a pull request on GitHub; Minimap reads no CI runs ' +
  'elsewhere. forbidden: origin is another repository, or another account is signed in. stale: "head" is no longer ' +
  `the commit of the pull request. ${RECORD_WORDS}${ACCOUNT_WORDS}${LIMIT_WORDS}${SHUT}`

export const pullRequestsWorkflowRuns = defineOperation({
  ...read,
  id: 'pull-requests.workflow-runs',
  input: v.strictObject(target),
  output: v.object({ runs: v.array(workflowRun), more: v.boolean() }),
  reasons: runReasons,
  description:
    'The CI runs (GitHub Actions) of the current commit of a pull request on GitHub, read from GitHub now: name, ' +
    '"status", "conclusion", "id" and "run_attempt". "more": there are further ones. Read what failed with ' +
    `pull-requests.workflow-logs. ${TARGET}`,
  example: { id: EXAMPLE_ID }
})

export const pullRequestsWorkflowLogs = defineOperation({
  ...read,
  id: 'pull-requests.workflow-logs',
  input: v.strictObject({ ...target, run: counter, attempt: counter }),
  output: v.object({ text: v.string(), truncated: v.boolean() }),
  reasons: { ...runReasons, busy: 'other' },
  description:
    'The log of the failed steps of one finished CI run of a pull request on GitHub. "run" and "attempt" are "id" and ' +
    '"run_attempt" from pull-requests.workflow-runs. "truncated": only the end is here. Known tokens and keys are ' +
    'masked, but the content of a file with credentials that a step prints is not recognized. ' +
    `busy: the run has not finished. ${TARGET}`,
  example: { id: EXAMPLE_ID, run: 12345678, attempt: 1 }
})

export const pullRequestsClaim = defineOperation({
  ...read,
  id: 'pull-requests.claim',
  input: v.strictObject(claimTarget.entries),
  output: v.object({ claim: v.nullable(pullClaimSchema) }),
  reasons: {
    ...account,
    'rate-limit': 'other',
    'no-repository': 'absent',
    unavailable: onePullRequest.unavailable,
    forbidden: 'other'
  },
  description:
    'Which computer has claimed a pull request on GitHub for its autopilots, read from GitHub now; "claim" is null if ' +
    'none has. "repository" and "number" are those of the pull request in pull-requests.list. "own": this computer. ' +
    'no-repository: origin is not this repository on GitHub. ' +
    `forbidden, unavailable: no access, or no readable answer. ${ACCOUNT_WORDS}${LIMIT_WORDS}${SHUT}`,
  example: { repository: 'acme/shop', number: 12 }
})

export const pullRequestsLinkTickets = defineOperation({
  id: 'pull-requests.link-tickets',
  useCase: 'link-tickets-with-pull-requests',
  access: 'control',
  effect: 'write',
  needsApp: true,
  input: v.strictObject({ changes: ticketLinkOrders }),
  output: v.strictObject({ results: v.array(ticketLinkResult) }),
  reasons: { unavailable: onePullRequest.unavailable },
  description:
    'Links tickets to pull requests and unlinks them, several of both in one call. The list stands in the record of the ' +
    'pull request on this computer, and its progress counts these tickets; nothing goes to GitHub, and no ticket moves. ' +
    'Each entry of "changes" has "pull", the "id" from pull-requests.list or its number such as "#428", and the tickets ' +
    'to "link" and to "unlink", as path or "<area>/<number>". ' +
    `At most ${MAX_LINK_PULLS} pull requests and ${MAX_LINK_TICKETS} tickets per call. ` +
    '"results" has one entry per change, in the same order; one that fails does not stop the others. Success: "changed", ' +
    '"tickets" with "path" and "outcome" (linked, unlinked, unchanged) and "total", the number of tickets linked now. ' +
    'Otherwise "reason", and nothing changed at that pull request. tickets: "problems" names them; unknown: no such ' +
    'ticket here, ambiguous: the number exists more than once, use one of "paths", both: linked and unlinked at once. ' +
    'missing: no such pull request. no-record: it is only on its platform, without a record here. closed: it is merged ' +
    'or closed. damaged, copies: its record needs repair by the human first. stale, busy: somebody else is writing it, ' +
    'try again. The first change also takes over the tickets that the description lists under "## Tickets"; from then on ' +
    `only the record counts. unavailable: the project could not be read. ${SHUT}`,
  example: { changes: [{ pull: EXAMPLE_ID, link: ['shop/12', 'shop/13'] }] }
})

const pullRequestsWatchState = defineOperation({
  ...read,
  id: 'pull-requests.watch-state',
  kind: 'stream',
  input: nothing,
  snapshot: prWatchStateSchema,
  change: prWatchStateSchema,
  reasons: {},
  description:
    'Whether Minimap keeps reading the pull requests of your environment from GitHub for its autopilots ("on"), when it ' +
    'last succeeded ("at", milliseconds) and why the last attempt failed ("reason"); then again whenever that changes.'
}) satisfies PrWatchStream

const pullRequestsWatchClaims = defineOperation({
  ...read,
  id: 'pull-requests.watch-claims',
  kind: 'stream',
  input: nothing,
  snapshot: claimStands,
  change: claimStands,
  reasons: {},
  description:
    'Which open pull requests of your environment a computer has claimed for its autopilots, and which are fastlane, as ' +
    'Minimap last read it from GitHub; then again whenever that changes. Empty while no autopilot listens to pull ' +
    'requests. Other folders of this computer are not in it.'
}) satisfies ClaimStream

export const pullRequestOperations = [
  pullRequestsList,
  pullRequestsInspect,
  pullRequestsWorkflowRuns,
  pullRequestsWorkflowLogs,
  pullRequestsClaim,
  pullRequestsLinkTickets,
  pullRequestsWatchState,
  pullRequestsWatchClaims
] as const
