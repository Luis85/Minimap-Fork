/**
 * Azure DevOps in `npm run dev:web` (azure-devops/02, 03, 04): nicht verbunden, mit einem Vorschlag aus `origin`.
 * Verbinden und Abrufen gelingen nach kurzer Zeit und lassen sich abbrechen; ab dem zweiten Abruf fragt er nach zwei von
 * Hand geänderten Dateien. Nichts geht an einen Dienst.
 */
import type { AzureConnection } from '../../../src/shared/azure-devops/connection'
import type {
  BacklogState,
  FetchReport,
  OverwriteAnswer,
  OverwriteQuestion
} from '../../../src/shared/azure-devops/backlog'
import type { ConnectionState } from '../../../src/shared/azure-devops/state'
import { azureDevOps } from '../../../src/shared/contract/azure-devops'
import type { FakeTransport } from '../../support/fake-transport'
import type { PluginSample } from '../plugin-samples'

const none: ConnectionState = {
  kind: 'none',
  suggestion: { organization: 'nordlicht', project: 'Nordlicht App' }
}

const TOTAL = 142
const question: OverwriteQuestion = {
  id: 'frage',
  files: [
    { file: '4712.md', title: 'Export nach CSV', change: 'update' },
    { file: '4718.md', title: 'Import prüfen', change: 'remove' }
  ]
}
const report = (answer: OverwriteAnswer): FetchReport => ({
  incomplete: false,
  kept: answer === 'keep' ? question.files.map(({ file }) => ({ file, why: 'edited' })) : []
})

function sampleBacklog({ answer, emit }: FakeTransport): void {
  let state: BacklogState = { items: 0, edited: 0 }
  let cancelled = false
  let settle: ((answer?: OverwriteAnswer) => void) | undefined
  const show = (next: BacklogState): void => {
    state = next
    emit(azureDevOps.backlogChanged, next)
  }
  answer(azureDevOps.backlog, () => state)
  answer(azureDevOps.cancelFetch, () => {
    cancelled = true
    settle?.()
  })
  answer(azureDevOps.answerOverwrite, (input) => settle?.(input.answer))
  answer(azureDevOps.fetch, async () => {
    const { running: _, ...before } = state
    let answered: OverwriteAnswer | undefined = 'keep'
    cancelled = false
    for (let done = 0; done < TOTAL && !cancelled; done += 24) {
      show({ ...before, running: { done, total: TOTAL } })
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
    if (before.edited && !cancelled) {
      const asked = new Promise<OverwriteAnswer | undefined>((resolve) => (settle = resolve))
      show({ ...before, running: { done: TOTAL, total: TOTAL }, question })
      answered = await asked
    }
    if (cancelled || !answered) {
      show(before)
      return { reason: 'cancelled' }
    }
    const edited = answered === 'keep' ? question.files.length : 0
    show({ items: TOTAL, edited, fetched: { at: Date.now(), incomplete: false } })
    return { value: before.fetched ? report(answered) : { incomplete: false, kept: [] } }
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
