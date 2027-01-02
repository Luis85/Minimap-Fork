/** Der ungesendete Auftrag im Dialog „Zurückgeben“ überlebt, dass der Dialog verschwindet (workflow-board/100). */
import { afterEach, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { uid } from '@tests/fakes/inbox-snapshot'
import { workflow } from '@src/shared/contract/workflow'
import type { ReviewNote } from '@src/shared/workflow/review-notes'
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
  let shownNote: ReviewNote = note
  api.answer(workflow.reviewNotes, () => ({ notes: [shownNote], journal: [] }))
  api.answer(workflow.assignment, () => ({ original: null, current: null }))
  api.answer(workflow.pointEvidence, () => ({ entries: [] }))
  const { wrapper } = mountWithApp(ReviewPage, { api, attach: true })
  close = () => wrapper.unmount()
  const board = openBoard({ tickets: [item, other] })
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
    ...{ api, wrapper, go, click, board },
    task: () => (wrapper.get('dialog textarea').element as HTMLTextAreaElement).value,
    write: async (text: string) => {
      await click('.return-ticket')
      await wrapper.get('dialog textarea').setValue(text)
    },
    edit: (fields: Partial<ReviewNote>) => {
      shownNote = { ...shownNote, ...fields }
    },
    /** Das Board liest das Ticket mit anderen Angaben neu. */
    reread: async (fields: Partial<typeof item>) => {
      const { snapshot } = board
      const tickets = snapshot!.tickets.map((one) => (one.path === item.path ? { ...one, ...fields } : one))
      board.snapshot = { ...snapshot!, tickets }
      await flushPromises()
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

it('löscht den Entwurf auch nach „Abnehmen“', async () => {
  const { api, click, go, write, task, submit } = await show()
  await write('Abstände richten')
  await click('.cancel-decision')
  api.workflow.decide.mockResolvedValue({ write: { kind: 'saved', ticket: item }, handedOff: true })
  await click('.accept-ticket')
  await submit()
  await go(other.path)
  await go(item.path)
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})

it.each([true, false])(
  'wertet nach unklarem Ende die erste Meldung desselben Ordners aus (noch in Prüfung: %s)',
  async (stillInReview) => {
    const { api, click, write, task, submit, reread } = await show()
    await write('Abstände richten')
    api.workflow.decide.mockRejectedValueOnce(new Error('weg'))
    await submit()
    if (stillInReview) await reread({ title: 'Neuer Titel' })
    await click('.cancel-decision')
    await click('.return-ticket')
    expect(task()).toBe('Abstände richten')
    await click('.cancel-decision')
    await reread({ stage: 'build' })
    await reread({ stage: 'verify' })
    await click('.return-ticket')
    if (stillInReview) expect(task()).toBe('Abstände richten')
    else expect(task()).not.toBe('Abstände richten')
  }
)

it('übernimmt eine Wahl im Umfang nicht für eine neue Fassung der Notiz', async () => {
  const { wrapper, click, write, edit } = await show()
  await write('Abstände richten')
  const box = () => wrapper.get('dialog .choice-list input').element as HTMLInputElement
  const preselected = box().checked
  await wrapper.get('dialog .choice-list input').setValue(!preselected)
  await click('.cancel-decision')
  edit({ text: 'Rand oben prüfen', version: 2 })
  await click('.return-ticket')
  expect(box().checked).toBe(preselected)
})

it('schlägt nach einem geleerten Auftrag beim nächsten Öffnen wieder vor', async () => {
  const { wrapper, click, write, task, edit } = await show()
  edit({ kind: 'objection' })
  await click('.return-ticket')
  const proposed = task()
  expect(proposed).not.toBe('')
  await click('.cancel-decision')
  await write('  ')
  expect(task()).toBe('  ')
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).toBe(proposed)
  expect(wrapper.find('dialog').exists()).toBe(true)
})

it('gibt Entwurf und Knöpfe frei, auch wenn der Start der Session hängt', async () => {
  const { api, wrapper, click, write, task, submit, reread } = await show()
  await write('Abstände richten')
  api.workflow.decide.mockResolvedValue({
    write: { kind: 'saved', ticket: { ...item, stage: 'build' } },
    handedOff: true
  })
  api.newSession.choices.mockResolvedValue({ model: 'opus' } as never)
  let answer: (value: never) => void = () => undefined
  api.newSession.start.mockReturnValue(new Promise((resolve) => (answer = resolve)))
  await submit()
  expect(api.newSession.start).toHaveBeenCalledOnce()
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(wrapper.get('.rework-state').text()).toBe('Nacharbeit wird gestartet …')
  await reread({ stage: 'verify' })
  expect(wrapper.get('.accept-ticket').attributes('disabled')).toBeUndefined()
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
  // Die späte Antwort gehört zur vorigen Runde und nimmt die Knöpfe nicht wieder weg.
  answer({ ok: false, failure: { kind: 'cli-failed', message: 'Fehler' } } as never)
  await flushPromises()
  expect(wrapper.find('.ticket-decisions').exists()).toBe(true)
})

it.each([true, false])(
  'behält den Auftrag, wenn das Board das Ticket ohne eigene Entscheidung kurz woanders zeigt (Dialog offen: %s)',
  async (opened) => {
    const { click, write, task, reread } = await show()
    await write('Abstände richten')
    if (!opened) await click('.cancel-decision')
    await reread({ stage: 'build' })
    await reread({ stage: 'verify' })
    if (opened) await click('.cancel-decision')
    await click('.return-ticket')
    expect(task()).toBe('Abstände richten')
  }
)

/** Schreibt einen Auftrag und gibt mit unklarem Ende zurück; der Dialog bleibt offen. */
async function unclear() {
  const shown = await show()
  await shown.reread({ worktree: '/wt' })
  await shown.write('Abstände richten')
  shown.api.workflow.decide.mockRejectedValueOnce(new Error('weg'))
  await shown.submit()
  return shown
}

it('behält den Auftrag nach einem unklaren Ende, wenn die Fassung aus einem anderen Ordner kommt', async () => {
  const { click, task, reread } = await unclear()
  await reread({ stage: 'build', worktree: undefined })
  await reread({ stage: 'verify', worktree: '/wt' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
})

it('löscht den Auftrag nach einem unklaren Ende, wenn derselbe Ordner das Ticket außerhalb zeigt', async () => {
  const { click, task, reread } = await unclear()
  await reread({ stage: 'build' })
  await reread({ stage: 'verify' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})

it('wertet das lokale Speichern eines anderen Tickets nicht als Bestätigung der Prüfspalte', async () => {
  const { board, click, task, reread } = await unclear()
  board.replaceTicket({ ...other, title: 'Neuer Titel' })
  await reread({ stage: 'build' })
  await reread({ stage: 'verify' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})

it('wertet einen neuen Titel in einem anderen Ordner nicht als Bestätigung der Prüfspalte', async () => {
  const { click, task, reread } = await unclear()
  await reread({ title: 'Neuer Titel', worktree: undefined })
  await reread({ stage: 'build', worktree: '/wt' })
  await reread({ stage: 'verify' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})

it('löscht ihn auch, wenn das Board den neuen Stand schon vor dem unklaren Ende meldete', async () => {
  const { api, click, write, task, submit, reread } = await show()
  await write('Abstände richten')
  let fail: (reason: Error) => void = () => undefined
  api.workflow.decide.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)))
  await submit()
  await reread({ stage: 'build' })
  fail(new Error('weg'))
  await flushPromises()
  await reread({ stage: 'verify' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).not.toBe('Abstände richten')
})

it.each(['vorher', 'nachher'])(
  'behält, was nach einem unklaren Ende weitergeschrieben wurde (%s gemeldet)',
  async (order) => {
    const { wrapper, click, task, reread } = await unclear()
    if (order === 'vorher') await reread({ stage: 'build' })
    await wrapper.get('dialog textarea').setValue('Abstände und Rand')
    if (order === 'nachher') await reread({ stage: 'build' })
    await reread({ stage: 'verify' })
    await click('.cancel-decision')
    await click('.return-ticket')
    expect(task()).toBe('Abstände und Rand')
  }
)

it('behält den Auftrag, wenn nach dem unklaren Ende eine Entscheidung klar abgelehnt wird', async () => {
  const { api, click, task, submit, reread } = await unclear()
  api.workflow.decide.mockResolvedValueOnce({ write: { kind: 'refused', reason: 'gone' }, handedOff: false })
  await submit()
  await reread({ stage: 'build' })
  await reread({ stage: 'verify' })
  await click('.cancel-decision')
  await click('.return-ticket')
  expect(task()).toBe('Abstände richten')
})
