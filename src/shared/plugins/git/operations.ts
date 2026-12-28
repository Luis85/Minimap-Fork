/**
 * Anwendungsfall „Git lesen“ (git/08): Arbeitsstand, Verlauf, Commits, Diffs, Stashes, Branches und der Vergleich zweier
 * Stände im Hauptordner der Umgebung, dazu Installation und Repository als Strom. Beigetragen von der festen
 * Kern-Erweiterung Git (E146); die Handler stehen in `src/main/ipc/plugins/git/operations.ts`.
 *
 * Getrennt von `./index.ts` und über `./contract.ts` an die Daten gehängt, damit die Schemas nicht im Einstieg der
 * Oberfläche landen (`npm run budget`).
 */
import * as v from 'valibot'
import { COMMON_REASONS, CREDENTIAL_WORDS, defineOperation } from '../../agent-api/define-operation'
import { discardProof, discardSelection, folderSessions } from '../../contract/git-actions'
import {
  branchesInfo,
  commitDetails,
  commitQuery,
  comparisonResult,
  gitDiffTarget,
  history,
  historyQuery,
  inspectionText,
  patchText,
  stash,
  stashFiles,
  stashQuery,
  syncInfo,
  workingState
} from '../../contract/git-bar'
import { comparison, inspection } from '../../git/explore'
import { gitRequirement, requirementQuery, type GitRequirementStream } from '../../git/git-requirement'

const read = { useCase: 'read-git', access: 'see', effect: 'read', needsApp: true } as const
const nothing = v.strictObject({})
/** Warum Git nichts sagt; `not-found` nur, wo die Eingabe etwas nennt. */
const git = { 'git-missing': 'absent', 'no-repository': 'absent', 'git-failed': 'other' } as const
const named = { ...git, 'not-found': COMMON_REASONS['not-found'] } as const
const GIT_WORDS =
  'git-missing: no usable Git. no-repository: the environment belongs to no repository. git-failed: Git gave no ' +
  'readable answer. '
const PATHS = 'Paths are relative to the top folder of the checkout. '
/** Was für den Aufrufer zu ist, fehlt ohne Hinweis: Schon dass es fehlt, sagte etwas darüber. */
const SHUT = 'outside-scope: the path is outside of this environment or only for the human. '
const HASH = '3f9a1c0e5b7d2a4f6c8e0b1d3a5f7c9e2b4d6f80'

export const gitWorkingState = defineOperation({
  ...read,
  id: 'git.working-state',
  input: nothing,
  output: workingState,
  reasons: git,
  description:
    'The working tree of the main folder: current branch, commit, upstream and every changed file, staged, ' +
    `unstaged or untracked, with its added and deleted lines. ${PATHS}${GIT_WORDS}`
})

export const gitHistory = defineOperation({
  ...read,
  id: 'git.history',
  input: v.strictObject(historyQuery.entries),
  output: history,
  reasons: git,
  description:
    'The log: the first "count" commits of the current branch, each merge with the commits it brought in. "scope" ' +
    'filters instead by ref ("all" or a full ref name), author, subject, path and date (YYYY-MM-DD); leave a field ' +
    `empty for no filter. "more": there are older commits. ${SHUT}${GIT_WORDS}`,
  example: { count: 20 }
})

export const gitShowCommit = defineOperation({
  ...read,
  id: 'git.show-commit',
  input: v.strictObject(commitQuery.entries),
  output: commitDetails,
  reasons: git,
  description:
    'One commit: message, author, time, parents and its changed files, against its first parent. "hash" is the full ' +
    `hash from git.history. ${PATHS}Read the patch of a file with git.diff. ${GIT_WORDS}`,
  example: { hash: HASH }
})

export const gitDiff = defineOperation({
  ...read,
  id: 'git.diff',
  input: v.strictObject({ target: gitDiffTarget }),
  output: patchText,
  reasons: named,
  description:
    'The patch of one file. "target.kind": commit (with "hash"), staged, unstaged, untracked or stash (with "hash" ' +
    'and "index" from git.stashes). "from" is the old path of a renamed file as the lists name it, else null. ' +
    `"truncated": the patch was too long. ${PATHS}not-found: that file did not change there. ${SHUT}${CREDENTIAL_WORDS}${GIT_WORDS}`,
  example: { target: { kind: 'commit', hash: HASH, path: 'src/main.ts', from: null } }
})

export const gitCompare = defineOperation({
  ...read,
  id: 'git.compare',
  input: v.strictObject(comparison.entries),
  output: comparisonResult,
  reasons: named,
  description:
    'Compares two states of the repository: the files that differ, and with "path" the patch of that file. "base" ' +
    'and "tip" are HEAD, a commit hash or a full ref name such as refs/heads/main. ' +
    `${PATHS}not-found: no such state, or that file does not differ. ${SHUT}${CREDENTIAL_WORDS}${GIT_WORDS}`,
  example: { base: 'refs/heads/main', tip: 'HEAD' }
})

export const gitInspect = defineOperation({
  ...read,
  id: 'git.inspect',
  input: v.strictObject({ query: inspection }),
  output: inspectionText,
  reasons: named,
  description:
    'One question about the repository, answered as text. "query.kind": file (its content in the commit "hash"), ' +
    'index, working, blame, unmerged (all with "path"), tree (the paths of a commit, separated by NUL), ignored ' +
    '(likewise), refs, reflog, tagObject, published, mergeBase or address (the URL of a remote). "truncated": the ' +
    `text was too long. ${PATHS}not-found: no such file, or not a text. ${SHUT}${CREDENTIAL_WORDS}${GIT_WORDS}`,
  example: { query: { kind: 'file', hash: HASH, path: 'src/main.ts' } }
})

export const gitStashes = defineOperation({
  ...read,
  id: 'git.stashes',
  input: nothing,
  output: v.object({ stashes: v.array(stash) }),
  reasons: git,
  description: `The stashes, newest first, with branch, message and time. List the files of one with git.stash-files. ${GIT_WORDS}`
})

export const gitStashFiles = defineOperation({
  ...read,
  id: 'git.stash-files',
  input: v.strictObject(stashQuery.entries),
  output: stashFiles,
  reasons: git,
  description:
    'The files of a stash. "hash" and "untracked" come from git.stashes; "untracked" is the commit with its new ' +
    `files, or null. ${PATHS}${GIT_WORDS}`,
  example: { hash: HASH, untracked: null }
})

export const gitSyncInfo = defineOperation({
  ...read,
  id: 'git.sync-info',
  input: nothing,
  output: syncInfo,
  reasons: git,
  description:
    'When the last fetch was (milliseconds, null: never), the names of the remotes, and whether the clone is ' +
    `shallow. Contacts no remote. ${GIT_WORDS}`
})

export const gitBranches = defineOperation({
  ...read,
  id: 'git.branches',
  input: nothing,
  output: branchesInfo,
  reasons: git,
  description:
    'The local branches with their upstream, how far ahead and behind they are and the worktree that holds them, and ' +
    `the branches on origin as of the last fetch. ${GIT_WORDS}`
})

export const gitDiscardPreview = defineOperation({
  ...read,
  id: 'git.discard-preview',
  input: v.strictObject(discardSelection.entries),
  output: v.object({ proof: discardProof }),
  reasons: {},
  description:
    'The proof that a selection of changed files still is what was looked at, needed to discard them later. Changes ' +
    'nothing. "untracked" names at least one new file. "proof" is null if the selection cannot be discarded like ' +
    `this. ${PATHS}${SHUT}`,
  example: { tracked: ['src/main.ts'], untracked: ['notes.txt'] }
})

export const gitSessionsInFolder = defineOperation({
  ...read,
  id: 'git.sessions-in-folder',
  input: nothing,
  output: v.object({ sessions: v.nullable(folderSessions) }),
  reasons: { 'preview-unavailable': 'other' },
  description:
    'The agent sessions that work in the main folder right now, not in a worktree: ask before you change the working ' +
    'tree. "sessions" is null if Minimap does not know where a running session works; that is not an empty list. ' +
    'preview-unavailable: the sessions could not be read.'
})

export const gitWatchRequirement = defineOperation({
  ...read,
  id: 'git.watch-requirement',
  kind: 'stream',
  // Die Startseite fragt ohne Umgebung nach der Installation; das Repository ist dann `unchecked`.
  wholeProfile: true,
  input: requirementQuery,
  snapshot: gitRequirement,
  change: gitRequirement,
  reasons: {},
  description:
    'Whether Git is installed in a version Minimap can use, and whether the environment is a repository with commits; ' +
    'then again whenever the installation changes. "refresh" looks for Git anew first. ' +
    `${SHUT}`
}) satisfies GitRequirementStream

export const gitOperations = [
  gitWorkingState,
  gitHistory,
  gitShowCommit,
  gitDiff,
  gitCompare,
  gitInspect,
  gitStashes,
  gitStashFiles,
  gitSyncInfo,
  gitBranches,
  gitDiscardPreview,
  gitSessionsInFolder,
  gitWatchRequirement
] as const
