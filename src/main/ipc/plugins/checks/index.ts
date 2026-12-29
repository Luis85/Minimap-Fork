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
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'
import { checkHandlers } from './operations'

interface ChecksCore {
  files: EnvironmentFiles
}

type Context = CoreContext<ChecksCore>

/** Der Commit und ob noch etwas anderes im Ordner steht, bevor ein Check darin läuft. */
async function originIn({ api }: Context, environment: AbsolutePath) {
  const state = await api.git.state(environment).catch(() => undefined)
  if (!state || 'reason' in state || !state.head) return undefined
  return { commit: state.head, ...(state.status !== 'clean' && { uncommitted: true as const }) }
}

export const checksMain = defineMainPlugin(checksWithContract, {
  fields: { files: true } satisfies CoreFields<ChecksCore>,
  provides: (context: Context) => ({
    files: context.core.files,
    measurements: createMeasurements(() => context.api.data),
    originOf: (environment: AbsolutePath) => originIn(context, environment)
  }),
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
