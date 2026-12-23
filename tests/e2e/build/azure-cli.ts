/**
 * Azure DevOps im Testbuild (azure-devops/03): der Adapter der App mit dem Ersatz für `az` als Programm. Das echte `az`
 * startet nie; ohne Antworten im Testprofil (`azure-cli/az.json`, `tests/e2e/support/azure-cli.mjs`) gilt es als nicht
 * installiert.
 */
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { azureCliOn } from '../../../src/main/adapters/azure-cli'
import { fixtureRoot, platform } from '../../fakes/platform'

const home = join(fixtureRoot, 'azure-cli')
const standIn = resolve(import.meta.dirname, '../../tests/fakes/azure-cli.mjs')

export const azureDevOpsE2E = (appFiles: { file(name: string): string }) =>
  azureCliOn(platform.id, {
    bodyFolder: appFiles.file('azure-devops'),
    home,
    program() {
      const node = process.env['MINIMAP_E2E_NODE']
      return node && existsSync(join(home, 'az.json')) ? { file: node, before: [standIn] } : undefined
    }
  })
