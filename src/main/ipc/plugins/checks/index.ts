/**
 * Haupt-Teil der Kern-Erweiterung Checks (checks/04, ADR 0067): Er gibt der Bibliothek der Workflows die übersetzten
 * Checks (`workflowDefinitions`) und beantwortet die Operationen `checks.*`. Er startet, liest und bricht nichts selbst
 * ab; das tun die Operationen `workflows.*` hinter dem Tor.
 */
import { checksWithContract } from '../../../../shared/plugins/checks/contract'
import { readProjectChecks } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'
import { checkHandlers } from './operations'

interface ChecksCore {
  files: EnvironmentFiles
}

export const checksMain = defineMainPlugin(checksWithContract, {
  fields: { files: true } satisfies CoreFields<ChecksCore>,
  provides: ({ core }: CoreContext<ChecksCore>) => ({ files: core.files }),
  routes: () => ({}),
  operations: ({ provided: { files } }) => checkHandlers(files),
  contributes: {
    workflowDefinitions: () => ({
      async of(files, environment) {
        const read = await readProjectChecks(files, environment)
        return 'reason' in read ? [] : read.checks.map(({ definition }) => definition)
      }
    })
  }
})
