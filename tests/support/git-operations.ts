/**
 * Die Operationen `git.*` mit ihren echten Handlern an einem echten Tor (git/08, git/12), über den Adaptern eines Tests: für die
 * Routen der Git-Leiste, den Vergleich von Fenster und CLI und die Probe des Datenordners.
 */
import { createAgentApiGate, type AccessRegister } from '@src/main/agent-api'
import { jsonReviews } from '@src/main/adapters/app-data/review-profile'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { createBranchWatch } from '@src/main/git/branch-watch'
import { createCheckoutWatch } from '@src/main/git/checkout-watch'
import { createGitReading, type GitReadingParts } from '@src/main/git/git-reading'
import { createGitStreams } from '@src/main/git/git-streams'
import { createWorktreeReading, type WorktreeReadingParts } from '@src/main/git/worktree-reading'
import { createWorktrees, type Worktrees } from '@src/main/git/worktree-watch'
import { showHandlers } from '@src/main/ipc/plugins/git/show-operations'
import { worktreeHandlers } from '@src/main/ipc/plugins/git/worktree-operations'
import type { GitCli } from '@src/main/ports/git-cli'
import type { PreviewFields } from '@src/main/ports/preview-fields'
import { gitShowOperations } from '@src/shared/plugins/git/show-operations'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { memoryAppData } from '../fakes/app-data'
import { fakeWorktreeFiles } from '../fakes/worktree-files'
import { gitHandlers } from '@src/main/ipc/plugins/git/operations'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { GitInstallation } from '@src/shared/git/git-requirement'
import { gitOperations } from '@src/shared/plugins/git/operations'

export const READY: GitInstallation = { state: 'ready', file: '/usr/bin/git', version: '2.45.0' }

type GivenParts = Pick<GitReadingParts, 'cli' | 'files'> &
  Partial<GitReadingParts> & {
    /** Die Worktrees, sonst die echten über `cli` und `files`. */
    trees?: Partial<Worktrees>
    reviews?: WorktreeReadingParts['reviews']
    approvals?: WorktreeReadingParts['approvals']
    /** Die Felder der Fenster; ohne sie gibt es keins (`no-window`). */
    previewFields?: PreviewFields
  }

const noFields: PreviewFields = { field: () => ({ reason: 'no-window' }) }

/** Die Fragen über diesen Adaptern; was ein Test nicht nennt, ist leer und bereit. */
export const gitReadings = (parts: GivenParts) =>
  createGitReading({
    platform: 'posix',
    installation: async () => READY,
    onInstallation: () => ({ dispose: () => {} }),
    sessions: async () => [],
    worktrees: { follow: () => ({ dispose: () => {} }), looked: async () => {} },
    ...parts
  })

/** Die Fragen und Ströme zu Worktrees, Branch und Checkout über diesen Adaptern (git/12). */
export function worktreeReadings({ cli: given, files: raw, platform = 'posix', ...parts }: GivenParts) {
  const cli = given as GitCli
  const files = { ...fakeWorktreeFiles([]), ...raw } as WorktreeReadingParts['files']
  const profile = memoryAppData().appData
  const worktrees = {
    ...createWorktrees({
      ...{ cli, files, platform, log: { error: () => {} }, rootsChanged: () => {} },
      worktreeProfile: jsonWorktrees(profile)
    }),
    ...parts.trees
  }
  const checkouts = createCheckoutWatch({ cli, files })
  const branches = createBranchWatch(files, checkouts)
  const read = { cli, files, platform, worktrees }
  return {
    ...{ checkouts, branches, worktrees },
    streams: createGitStreams({ ...read, checkouts, branches }),
    worktreeReading: createWorktreeReading({
      ...read,
      reviews: parts.reviews ?? jsonReviews(profile).files,
      approvals: parts.approvals ?? { commandsOf: () => undefined }
    })
  }
}

/** Das Tor über diesen Adaptern; ohne Register hat jeder jede Stufe. */
export const gateOfGit = (
  parts: GivenParts,
  access: Pick<AccessRegister, 'check' | 'peek' | 'onChange'> = {
    check: () => ({ ok: true, level: 'control' }),
    peek: () => ({ ok: true, level: 'control' }),
    onChange: () => ({ dispose: () => {} })
  },
  readings = worktreeReadings(parts)
) =>
  createAgentApiGate({
    operations: [...gitOperations, ...gitWorktreeOperations, ...gitShowOperations],
    handlers: {
      ...gitHandlers(gitReadings(parts)),
      ...worktreeHandlers(readings),
      ...showHandlers({ ...readings, previewFields: parts.previewFields ?? noFields })
    },
    access
  })

/** Was eine Route der Git-Leiste bekommt, um für ihr Fenster zu fragen. */
export const gitWindowOperations = (
  parts: GivenParts,
  registry: AgentOperationParts['registry'],
  scopeOf: AgentOperationParts['scopeOf'] = createConnectionScopes(() => {}).scopeOf
): AgentOperationParts => ({ gate: gateOfGit(parts).forWindow, registry, scopeOf })
