/**
 * Die Schnellabnahme, während Git den Worktree neu meldet (testarchitektur/113): Ein Klick auf „Abnehmen“ darf dabei
 * nicht verfallen, und die Leiste der Entscheidung bleibt stehen.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { workflow } from '@src/shared/contract/workflow'
import { git } from '@src/shared/contract/git'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import { useWorkflowRunsStore } from '@src/renderer/src/stores/workflow-runs'
import { useReviewSeriesStore } from '@src/renderer/src/stores/review-series'
import { useGuideStore } from '@src/renderer/src/stores/guide'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useViewStore } from '@src/renderer/src/stores/view'
import type { MonitoredRun } from '@src/shared/contract/workflow-runs'
import ReviewPage from '@src/renderer/src/components/workflow/ReviewPage.vue'
import { openBoard, ticket } from './workflow-fixture'

const FIRST = 'a'.repeat(40)
const SECOND = 'b'.repeat(40)
const next = ticket('03', { stage: 'verify' })
const item = ticket('02', {
  stage: 'verify',
  criteria: [
    {
      label: 'Farbe',
      checked: true,
      plan: { kind: 'standard', expectation: 'Blau', reference: { kind: 'workflow', id: 'check', version: 'v1' } }
    }
  ]
})
/** Ein Kriterium ohne Prüfplan: Es gilt erst, wenn der Mensch es bestätigt. */
const manual = { ...item, criteria: [{ label: 'Farbe', checked: true }] }
const tree = {
  path: '/wt',
  owner: { kind: 'ticket', feature: 'alpha', number: '02' },
  base: 'main',
  branch: 'x',
  since: 1,
  state: null
} as const

function proof(head: string) {
  const version = { id: 'check', version: 'v1' }
  return {
    run: {
      runId: 'lauf',
      review: { ...version, path: item.path, index: 0, head, hash: item.hash },
      approved: version,
      checkpoints: [{ state: { status: 'completed' } }]
    }
  } as unknown as MonitoredRun
}

let close: () => void
afterEach(() => {
  vi.useRealTimers()
  close?.()
})

/** Eine Antwort, die der Test festhält und einzeln freigibt. */
function gate() {
  const waiting: (() => void)[] = []
  let held = false
  return {
    hold: () => {
      held = true
    },
    pass: <T>(value: () => T) =>
      held ? new Promise<T>((resolve) => waiting.push(() => resolve(value()))) : Promise.resolve(value()),
    release: async () => {
      held = false
      for (const go of waiting.splice(0)) go()
      await flushPromises()
    }
  }
}

async function show(shownItem: typeof item | typeof manual = item) {
  const api = createFakeApi()
  let head = FIRST
  let files: { path: string; change: 'added'; from: null; added: number; deleted: number }[] = []
  const gates = { details: gate(), assignment: gate(), extras: gate(), notes: gate(), independent: gate() }
  api.answer(workflow.reviewNotes, () => gates.notes.pass(() => ({ notes: [], journal: [] })))
  api.answer(workflow.assignment, () => gates.assignment.pass(() => ({ original: null, current: null })))
  api.answer(workflow.extraChoices, () => gates.extras.pass(() => []))
  api.answer(workflow.independentReview, () =>
    gates.independent.pass(() => ({ enabled: false, head: null, state: 'idle' as const, report: null }))
  )
  api.answer(workflow.quickAccept, () => ({
    ticket: { ...item, status: 'resolved' },
    token: crypto.randomUUID(),
    expiresAt: Date.now() + 15000
  }))
  api.answer(workflow.undoQuick, () => ({ ticket: item }))
  api.answer(git.worktreeDetails, () =>
    gates.details.pass(() => ({
      ok: true,
      locked: false,
      head,
      ahead: 1,
      behind: 0,
      commits: [],
      files,
      fileCount: files.length,
      uncommitted: []
    }))
  )
  const { wrapper } = mountWithApp(ReviewPage, { api, attach: true })
  close = () => wrapper.unmount()
  const board = openBoard({ tickets: [shownItem, next] })
  useWorkflowRunsStore().items = [proof(FIRST)]
  const trees = useWorktreesStore()
  trees.worktrees = [{ ...tree }]
  useReviewSeriesStore().start([shownItem, next])
  await flushPromises()
  const view = useViewStore()
  return {
    api,
    wrapper,
    gates,
    shown: () => (view.view.kind === 'review' ? view.view.path : undefined),
    click: async (selector: string) => {
      await wrapper.get(selector).trigger('click')
      await flushPromises()
    },
    submit: async () => {
      await wrapper.get('dialog form').trigger('submit')
      await flushPromises()
    },
    /** Der nächste Stand bringt eine Datei mit, die niemandem zugeordnet ist. */
    addFile: () => {
      files = [{ path: 'fremd.ts', change: 'added', from: null, added: 1, deleted: 0 }]
    },
    dropFile: () => {
      files = []
    },
    busy: () => wrapper.find('.ticket-decisions').attributes('aria-busy'),
    accept: async () => {
      await wrapper.get('.accept-ticket').trigger('click')
      await flushPromises()
    },
    undo: async () => {
      await wrapper.get('.undo-quick').trigger('click')
      await flushPromises()
    },
    /** Der Wächter des Boards meldet das Ticket nach dem Schreiben noch einmal, mit derselben Fassung. */
    reread: async (fields: Partial<typeof item> = {}) => {
      const { snapshot } = board
      board.snapshot = { ...snapshot!, tickets: snapshot!.tickets.map((one) => ({ ...one, ...fields })) }
      await flushPromises()
    },
    /** Git meldet den Worktree neu, wie nach dem Zurückschreiben des Tickets; `to` ist der Commit danach. */
    report: async (to = head) => {
      head = to
      trees.worktrees = [{ ...tree }]
      await flushPromises()
    }
  }
}

it('lädt die Belege nicht neu, wenn das Board nach „Rückgängig“ dieselbe Fassung noch einmal meldet', async () => {
  const { api, wrapper, gates, shown, busy, accept, undo, reread } = await show()
  await accept()
  await undo()
  expect(shown()).toBe(item.path)
  const asked = api.workflow.extraChoices.mock.calls.length
  gates.extras.hold()
  await reread()
  expect(busy()).toBe('false')
  expect(api.workflow.extraChoices).toHaveBeenCalledTimes(asked)
  await accept()
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(shown()).toBe(next.path)
})

it.each(['details', 'assignment', 'extras'] as const)(
  'nimmt nach „Rückgängig“ ab, auch wenn beim Klick neu geladen wird und %s auf sich warten lässt',
  async (slow) => {
    const { api, wrapper, gates, shown, busy, accept, undo, report } = await show()
    await accept()
    expect(shown()).toBe(next.path)
    await undo()
    expect(shown()).toBe(item.path)
    expect(busy()).toBe('false')
    gates[slow].hold()
    await report()
    expect(busy()).toBe('true')
    await accept()
    expect(api.workflow.quickAccept).toHaveBeenCalledTimes(1)
    await gates[slow].release()
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(api.workflow.quickAccept).toHaveBeenCalledTimes(2)
    expect(shown()).toBe(next.path)
  }
)

it('verliert den Klick nicht, wenn das Neuladen erst danach beginnt', async () => {
  const { api, gates, shown, accept, report } = await show()
  gates.notes.hold()
  gates.details.hold()
  await accept()
  await report()
  await gates.notes.release()
  await gates.details.release()
  expect(api.workflow.quickAccept).toHaveBeenCalledTimes(1)
  expect(shown()).toBe(next.path)
})

it('fragt über den Dialog, wenn nach dem Neuladen ein anderer Stand gilt', async () => {
  const { api, wrapper, gates, shown, accept, report } = await show()
  gates.details.hold()
  await report(SECOND)
  useWorkflowRunsStore().items = [proof(SECOND)]
  await accept()
  await gates.details.release()
  expect(api.workflow.quickAccept).not.toHaveBeenCalled()
  expect(wrapper.find('dialog').exists()).toBe(true)
  expect(shown()).toBe(item.path)
})

it('lässt einen offenen Dialog der Entscheidung beim Neuladen stehen', async () => {
  const { wrapper, gates, report } = await show()
  await wrapper.get('.return-ticket').trigger('click')
  await flushPromises()
  await wrapper.get('textarea').setValue('Abstände')
  gates.details.hold()
  await report()
  expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('Abstände')
  await gates.details.release()
  expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('Abstände')
})

const BY_YOU = 'von dir bestätigt'
it.each(['assignment', 'extras'] as const)(
  'schreibt eine Bestätigung nicht dem neuen Commit zu, solange %s noch lädt',
  async (slow) => {
    const { api, wrapper, gates, click, accept, submit, report } = await show(manual)
    await click('.fulfil')
    gates[slow].hold()
    await report(SECOND)
    await accept()
    expect(wrapper.get('dialog').text()).not.toContain(BY_YOU)
    expect(wrapper.get('.confirm-decision').attributes('disabled')).toBeDefined()
    await submit()
    expect(api.workflow.decide).not.toHaveBeenCalled()
    await gates[slow].release()
    expect(wrapper.get('dialog').text()).toContain('1 Kriterium ohne Beleg')
    expect(wrapper.get('.confirm-decision').attributes('disabled')).toBeUndefined()
  }
)

it('übergibt aus einem schon offenen Dialog „Abnehmen“ keine Bestätigung des früheren Commits', async () => {
  const { api, wrapper, gates, click, submit, report } = await show(manual)
  await click('.fulfil')
  await click('.accept-ticket')
  expect(wrapper.get('dialog').text()).toContain(BY_YOU)
  gates.extras.hold()
  await report(SECOND)
  expect(wrapper.get('dialog').text()).not.toContain(BY_YOU)
  await submit()
  await submit()
  expect(api.workflow.decide).not.toHaveBeenCalled()
  await gates.extras.release()
  await submit()
  await submit()
  expect(api.workflow.decide).toHaveBeenCalledOnce()
  expect(api.workflow.decide.mock.calls[0]![0].confirmed).toEqual([])
})

it('gibt zurück, auch wenn nur die Entscheidungen noch laden, dann ohne Bestätigungen', async () => {
  const { api, wrapper, gates, click, submit, report } = await show(manual)
  await click('.fulfil')
  await click('.return-ticket')
  await wrapper.get('textarea').setValue('Abstände')
  gates.extras.hold()
  await report(SECOND)
  expect(wrapper.get('.confirm-decision').attributes('disabled')).toBeUndefined()
  // Der erste Versuch zeigt den neuen Stand, der zweite gilt ihm.
  await submit()
  expect(api.workflow.decide).not.toHaveBeenCalled()
  await submit()
  expect(api.workflow.decide).toHaveBeenCalledOnce()
  expect(api.workflow.decide.mock.calls[0]![0]).toMatchObject({ confirmed: [], review: { head: SECOND } })
})

it('gibt mit der Bestätigung zurück, wenn derselbe Commit noch einmal lädt', async () => {
  const { api, wrapper, gates, click, submit, report } = await show(manual)
  await click('.fulfil')
  await click('.return-ticket')
  await wrapper.get('textarea').setValue('Abstände')
  gates.extras.hold()
  await report()
  await submit()
  expect(api.workflow.decide.mock.calls[0]![0]).toMatchObject({ confirmed: [0], review: { head: FIRST } })
})

it('lässt eine Bestätigung beim Nachladen desselben Commits stehen und zeigt sie nie neben einem neuen', async () => {
  const { wrapper, gates, click, report } = await show(manual)
  await click('.fulfil')
  const mark = () => wrapper.get('.guide-summary li strong').text()
  const fulfilled = 'Erfüllt · manuell'
  expect(mark()).toBe(fulfilled)
  for (const slow of ['details', 'assignment', 'extras'] as const) {
    gates[slow].hold()
    await report()
    expect(mark(), slow).toBe(fulfilled)
    await gates[slow].release()
    expect(mark(), slow).toBe(fulfilled)
  }
  gates.extras.hold()
  await report(SECOND)
  expect(mark()).not.toBe(fulfilled)
  await gates.extras.release()
  expect(mark()).not.toBe(fulfilled)
})

it('sagt beim Warten bald, dass der Stand gelesen wird, und fragt nach einigen Sekunden über den Dialog', async () => {
  const { api, wrapper, gates, accept, report } = await show()
  gates.details.hold()
  await report()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await accept()
  expect(wrapper.text()).not.toContain('Stand wird gelesen …')
  await vi.advanceTimersByTimeAsync(1000)
  expect(wrapper.get('.ticket-decisions [role=status]').text()).toBe('Stand wird gelesen …')
  await vi.advanceTimersByTimeAsync(5000)
  expect(wrapper.find('dialog').exists()).toBe(true)
  expect(api.workflow.quickAccept).not.toHaveBeenCalled()
})

it('lässt „Zurückgeben“ während des Wartens zu und nimmt danach nichts mehr ab', async () => {
  const { api, wrapper, gates, accept, click, report } = await show()
  gates.details.hold()
  await report()
  await accept()
  expect(wrapper.get('.return-ticket').attributes('disabled')).toBeUndefined()
  await click('.return-ticket')
  expect(wrapper.find('dialog textarea').exists()).toBe(true)
  await gates.details.release()
  expect(wrapper.findAll('dialog')).toHaveLength(1)
  expect(api.workflow.quickAccept).not.toHaveBeenCalled()
})

it('sagt, dass nichts abgenommen wurde, wenn das Neuladen einen offenen Punkt bringt', async () => {
  const { api, wrapper, gates, shown, accept, addFile, report } = await show()
  addFile()
  gates.details.hold()
  await report()
  await accept()
  await gates.details.release()
  expect(shown()).toBe(item.path)
  expect(wrapper.find('.ticket-decisions').exists()).toBe(false)
  expect(wrapper.text()).toContain('Prüfstand geändert. Das Ticket wurde nicht abgenommen.')
  expect(api.workflow.quickAccept).not.toHaveBeenCalled()
})

const KEPT = 'Neuer offener Punkt. Dein Auftrag bleibt erhalten.'
it('behält den Auftrag, wenn ein neuer Punkt den Dialog „Zurückgeben“ wegnimmt (workflow-board/100)', async () => {
  const { wrapper, click, addFile, dropFile, report } = await show()
  await click('.return-ticket')
  await wrapper.get('textarea').setValue('Abstände')
  addFile()
  await report(SECOND)
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(wrapper.text()).toContain(KEPT)
  dropFile()
  await report(FIRST)
  expect(wrapper.text()).not.toContain(KEPT)
  await click('.return-ticket')
  expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('Abstände')
})

it('sagt nichts über einen Auftrag, wenn noch keiner geschrieben ist', async () => {
  const { wrapper, click, addFile, report } = await show()
  await click('.return-ticket')
  addFile()
  await report(SECOND)
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Neuer offener Punkt')
})

it('vergisst den Auftrag nach der Schnellabnahme, auch wenn sie zurückgenommen wird', async () => {
  const { wrapper, click, accept, undo, shown } = await show()
  await click('.return-ticket')
  await wrapper.get('textarea').setValue('Abstände')
  await click('.cancel-decision')
  await accept()
  expect(shown()).toBe(next.path)
  await undo()
  await click('.return-ticket')
  expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).not.toBe('Abstände')
})

const MISSED = 'Das Ticket wurde nicht abgenommen.'
it('sagt es auch, wenn der neue Punkt den schon offenen Dialog „Abnehmen“ wegnimmt', async () => {
  const { wrapper, gates, accept, addFile, report } = await show()
  addFile()
  gates.details.hold()
  await report()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await accept()
  await vi.advanceTimersByTimeAsync(5000)
  expect(wrapper.find('dialog').exists()).toBe(true)
  await gates.details.release()
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(wrapper.text()).toContain(MISSED)
})

it('sagt nichts, wenn der Mensch den Dialog „Abnehmen“ vorher schloss', async () => {
  const { wrapper, accept, addFile, click, report } = await show(manual)
  await click('.fulfil')
  await accept()
  await click('.cancel-decision')
  useGuideStore().of(manual.path).decision = false
  addFile()
  await report()
  expect(wrapper.find('.ticket-decisions').exists()).toBe(false)
  expect(wrapper.text()).not.toContain(MISSED)
})

it('meldet keinen geänderten Stand, wenn der Mensch beim Warten selbst zu einem Punkt zurückgeht', async () => {
  const { api, wrapper, gates, accept, click, reread } = await show()
  useGuideStore().of(item.path).decision = true
  gates.independent.hold()
  await reread({ hash: 'neu' })
  await accept()
  await click('.guide-prev')
  expect(wrapper.find('.ticket-decisions').exists()).toBe(false)
  expect(wrapper.text()).not.toContain(MISSED)
  await gates.independent.release()
  expect(api.workflow.quickAccept).not.toHaveBeenCalled()
})

it('löscht den Hinweis, sobald die Entscheidung wieder da ist, und beim erneuten Öffnen', async () => {
  const { wrapper, gates, accept, addFile, dropFile, report } = await show()
  const miss = async () => {
    addFile()
    gates.details.hold()
    await report()
    await accept()
    await gates.details.release()
    expect(wrapper.text()).toContain(MISSED)
  }
  await miss()
  dropFile()
  await report()
  expect(wrapper.find('.ticket-decisions').exists()).toBe(true)
  expect(wrapper.text()).not.toContain(MISSED)
  addFile()
  await report()
  expect(wrapper.text()).not.toContain(MISSED)
  dropFile()
  await report()
  await miss()
  // Über die Übersicht: Dort hängt keine andere Leiste, die den Hinweis schon löschte.
  useWorkflowNavigationStore().showFeatures()
  await flushPromises()
  useWorkflowNavigationStore().openReview(item.path)
  await flushPromises()
  expect(wrapper.find('.ticket-decisions').exists()).toBe(false)
  expect(wrapper.text()).not.toContain(MISSED)
})
