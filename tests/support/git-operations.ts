/**
 * Die Operationen `git.*` mit ihren echten Handlern an einem echten Tor (git/08), über den Adaptern eines Tests: für die
 * Routen der Git-Leiste, den Vergleich von Fenster und CLI und die Probe des Datenordners.
 */
import { createAgentApiGate, type AccessRegister } from '@src/main/agent-api'
import { createGitReading, type GitReadingParts } from '@src/main/git/git-reading'
import { gitHandlers } from '@src/main/ipc/plugins/git/operations'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { GitInstallation } from '@src/shared/git/git-requirement'
import { gitOperations } from '@src/shared/plugins/git/operations'

export const READY: GitInstallation = { state: 'ready', file: '/usr/bin/git', version: '2.45.0' }

type GivenParts = Pick<GitReadingParts, 'cli' | 'files'> & Partial<GitReadingParts>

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

/** Das Tor über diesen Adaptern; ohne Register hat jeder jede Stufe. */
export const gateOfGit = (
  parts: GivenParts,
  access: Pick<AccessRegister, 'check' | 'peek' | 'onChange'> = {
    check: () => ({ ok: true, level: 'control' }),
    peek: () => ({ ok: true, level: 'control' }),
    onChange: () => ({ dispose: () => {} })
  }
) => createAgentApiGate({ operations: gitOperations, handlers: gitHandlers(gitReadings(parts)), access })

/** Was eine Route der Git-Leiste bekommt, um für ihr Fenster zu fragen. */
export const gitWindowOperations = (
  parts: GivenParts,
  registry: AgentOperationParts['registry'],
  scopeOf: AgentOperationParts['scopeOf'] = createConnectionScopes(() => {}).scopeOf
): AgentOperationParts => ({ gate: gateOfGit(parts).forWindow, registry, scopeOf })
