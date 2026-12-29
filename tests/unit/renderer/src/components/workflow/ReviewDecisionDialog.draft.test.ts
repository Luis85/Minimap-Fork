/** Der ungesendete Auftrag im Dialog „Zurückgeben“ überlebt, dass der Dialog verschwindet (workflow-board/100). */
import { afterEach, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { uid } from '@tests/fakes/inbox-snapshot'
import { workflow } from '@src/shared/contract/workflow'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import ReviewPage from '@src/renderer/src/components/workflow/ReviewPage.vue'
import { openBoard, ticket } from './workflow-fixture'

const item = ticket('02', { stage: 'verify' })
const other = ticket('03', { stage: 'verify' })
const note = {
  id: uid(1),
  kind: 'note',
  text: 'Rand prüfen',
  revision: 'abc',
  status: 'open',
  version: 1,
  anchor: { kind: 'ticket' }
} as const

let close: () => void
afterEach(() => close?.())

async function show() {
  const api = createFakeApi()
  api.answer(workflow.reviewNotes, () => ({ notes: [note], journal: [] }))
  api.answer(workflow.assignment, () => ({ original: null, current: null }))
  api.answer(workflow.pointEvidence, () => ({ entries: [] }))
  const { wrapper } = mountWithApp(ReviewPage, { api, attach: true })
  close = () => wrapper.unmount()
  openBoard({ tickets: [item, other] })
  useEnvironmentStore().environment = { name: 'eins', path: '/eins' }
  const go = async (path: string) => {
    useWorkflowNavigationStore().openReview(path)
    await flushPromises()
  }
  await go(item.path)
  const click = async (selector: string) => {
    await wrapper.get(selector).trigger('click')
    await flushPromises()
  }
  return {
    ...{ api, wrapper, go, click },
    task: () => (wrapper.get('dialog textarea').element as HTMLTextAreaElement).value,
    write: async (text: string) => {
      await click('.return-ticket')
      await wrapper.get('dialog textarea').setValue(text)
    },
    submit: async () => {
      await wrapper.get('dialog form').trigger('submit')
      await flushPromises()
    }
  }
}

it('behält Auftrag, Umfang und den Start der Session nach „Abbrechen“ und nach einem Wechsel des Tickets', async () => {
  const { wrapper, click, go, write, task } = await show()
  await write('Abstände richten')
  const checked = () => (wrapper.get('dialog .choice-list input').element as HTMLInputElement).checked
  const before = checked()
  await wrapper.get('dialog .choice-list input').setValue(!before)
  await wrapper.get('.start-rework').setValue(false)
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
  expect(checked()).toBe(!before)
  expect((wrapper.get('.start-rework').element as HTMLInputElement).checked).toBe(false)
  await click('.cancel-decision')
  await go(other.path)
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
  await click('.cancel-decision')
  await go(item.path)
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
})

it('hält den Entwurf je Umgebung', async () => {
  const { click, write, task } = await show()
  await write('Abstände richten')
  await click('.cancel-decision')
  useEnvironmentStore().environment = { name: 'zwei', path: '/zwei' }
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
  await click('.cancel-decision')
  useEnvironmentStore().environment = { name: 'eins', path: '/eins' }
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
})

it('behält den Entwurf nach einem Fehlschlag und löscht ihn erst nach dem Zurückgeben', async () => {
  const { api, wrapper, click, go, write, task, submit } = await show()
  await write('Abstände richten')
  await wrapper.get('.start-rework').setValue(false)
  api.workflow.decide.mockRejectedValueOnce(new Error('weg'))
  await submit()
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
  // Das Ticket bleibt in der Prüfspalte, damit sich der Dialog danach noch einmal öffnen lässt.
  api.workflow.decide.mockResolvedValue({ write: { kind: 'saved', ticket: item }, handedOff: true })
  await submit()
  expect(wrapper.find('dialog').exists()).toBe(false)
  await go(other.path)
  await go(item.path)
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})
