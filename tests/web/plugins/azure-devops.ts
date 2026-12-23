/**
 * Azure DevOps in `npm run dev:web` (azure-devops/02, 03): nicht verbunden, mit einem Vorschlag aus `origin`. Verbinden
 * und Abrufen gelingen nach kurzer Zeit und lassen sich abbrechen; nichts geht an einen Dienst.
 */
import type { AzureConnection } from '../../../src/shared/azure-devops/connection'
import type { BacklogState } from '../../../src/shared/azure-devops/backlog'
import type { ConnectionState } from '../../../src/shared/azure-devops/state'
import { azureDevOps } from '../../../src/shared/contract/azure-devops'
import type { FakeTransport } from '../../support/fake-transport'
import type { PluginSample } from '../plugin-samples'

const none: ConnectionState = {
  kind: 'none',
  suggestion: { organization: 'nordlicht', project: 'Nordlicht App' }
}

const TOTAL = 142

function sampleBacklog({ answer, emit }: FakeTransport): void {
  let state: BacklogState = { items: 0, edited: 0 }
  let cancelled = false
  const show = (next: BacklogState): void => {
    state = next
    emit(azureDevOps.backlogChanged, next)
  }
  answer(azureDevOps.backlog, () => state)
  answer(azureDevOps.cancelFetch, () => void (cancelled = true))
  answer(azureDevOps.fetch, async () => {
    const { running: _, ...before } = state
    cancelled = false
    for (let done = 0; done < TOTAL && !cancelled; done += 24) {
      show({ ...before, running: { done, total: TOTAL } })
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
    show(cancelled ? before : { items: TOTAL, edited: 1, fetched: { at: Date.now(), incomplete: false } })
    if (cancelled) return { reason: 'cancelled' }
    return { value: { incomplete: false, kept: [{ file: '4712.md', why: 'edited' }] } }
  })
}

function sampleAzure(transport: FakeTransport): void {
  const { answer } = transport
  sampleBacklog(transport)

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
  defaults: ({ answer }) => {
    answer(azureDevOps.state, () => ({ kind: 'none' }))
    answer(azureDevOps.backlog, () => ({ items: 0, edited: 0 }))
  }
}
