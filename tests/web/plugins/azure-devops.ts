/**
 * Azure DevOps in `npm run dev:web` (azure-devops/02): nicht verbunden, mit einem Vorschlag aus `origin`. Verbinden
 * gelingt nach kurzer Prüfung und lässt sich abbrechen; nichts geht an einen Dienst.
 */
import type { AzureConnection } from '../../../src/shared/azure-devops/connection'
import type { ConnectionState } from '../../../src/shared/azure-devops/state'
import { azureDevOps } from '../../../src/shared/contract/azure-devops'
import type { FakeTransport } from '../../support/fake-transport'
import type { PluginSample } from '../plugin-samples'

const none: ConnectionState = {
  kind: 'none',
  suggestion: { organization: 'nordlicht', project: 'Nordlicht App' }
}

function sampleAzure({ answer }: FakeTransport): void {
  let connection: AzureConnection | undefined
  let stop: (() => void) | undefined
  const state = (): ConnectionState => (connection ? { kind: 'connected', connection } : none)
  answer(azureDevOps.state, state)
  answer(azureDevOps.connect, async (input) => {
    const cancelled = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 2_500)
      stop = () => {
        clearTimeout(timer)
        resolve(true)
      }
    })
    if (cancelled) return { reason: 'cancelled' }
    connection = input
    return { value: state() }
  })
  answer(azureDevOps.cancel, () => stop?.())
  answer(azureDevOps.disconnect, () => {
    connection = undefined
    return { value: state() }
  })
}

export const sample: PluginSample = {
  plugin: 'azure-devops',
  sample: sampleAzure,
  defaults: ({ answer }) => answer(azureDevOps.state, () => ({ kind: 'none' }))
}
