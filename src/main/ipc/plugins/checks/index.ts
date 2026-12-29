/**
 * Haupt-Teil der Kern-Erweiterung Checks (checks/04, ADR 0067): Er gibt der Bibliothek der Workflows die übersetzten
 * Checks (`workflowDefinitions`) und beantwortet die Operationen `checks.*`. Er startet, liest und bricht nichts selbst
 * ab; das tun die Operationen `workflows.*` hinter dem Tor.
 */
import { checksWithContract } from '../../../../shared/plugins/checks/contract'
import type { AbsolutePath } from '../../../../shared/brands'
import { measured } from '../../../../shared/checks/measurements'
import { checkResult } from '../../../../shared/checks/results'
import { createMeasurements, readProjectChecks } from '../../../checks'
import { checksPlugin } from '../../../../shared/plugins/checks'
import type { AgentApiGate } from '../../../agent-api'
import type { GitCheckout, GitWorkflow } from '../../../ports/git'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'
import { checkHandlers } from './operations'
import { projectStanding } from './standing'

interface ChecksCore {
  files: EnvironmentFiles
  git: {
    workflow: Pick<GitWorkflow, 'namesAt' | 'textAt' | 'tip' | 'remoteTip'>
    checkout: Pick<GitCheckout, 'state'>
  }
  extensionGate: AgentApiGate['forExtension']
}

type Context = CoreContext<ChecksCore>

/** Der Commit und ob noch etwas anderes im Ordner steht, bevor ein Check darin läuft; auch ohne Fenster. */
async function originIn({ git }: ChecksCore, environment: AbsolutePath) {
  const read = await git.checkout.state(environment, undefined).catch(() => undefined)
  if (!read || 'reason' in read || !read.value.head) return undefined
  const { head, status } = read.value
  return { commit: head, ...(status !== 'clean' && { uncommitted: true as const }) }
}

export const checksMain = defineMainPlugin(checksWithContract, {
  fields: {
    files: true,
    git: { workflow: { namesAt: true, textAt: true, tip: true, remoteTip: true }, checkout: { state: true } },
    extensionGate: true
  } satisfies CoreFields<ChecksCore>,
  provides(context: Context) {
    const { files, git, extensionGate } = context.core
    const measurements = createMeasurements(() => context.api.data)
    return {
      ...{ files, measurements },
      originOf: (environment: AbsolutePath) => originIn(context.core, environment),
      standing: projectStanding({
        ...{ files, measurements, git: git.workflow },
        gate: extensionGate(checksPlugin.id)
      })
    }
  },
  capabilities: { 'project-checks': ({ provided: { standing } }) => standing },
  routes: () => ({}),
  operations: ({ provided: { files, measurements, originOf } }) => checkHandlers(files, measurements, originOf),
  contributes: {
    workflowDefinitions: () => ({
      async of(files, environment) {
        const read = await readProjectChecks(files, environment)
        return 'reason' in read ? [] : read.checks.map(({ definition }) => definition)
      }
    }),
    // Das Journal behält beendete Läufe nur eine Zeit lang; ihre Zeiten bleiben hier.
    workflowRunEnded({ provided: { measurements } }, environment, report) {
      const result = checkResult(report, [], false)
      const one = result && measured(result)
      if (one) void measurements.add(environment, one)
    }
  }
})
