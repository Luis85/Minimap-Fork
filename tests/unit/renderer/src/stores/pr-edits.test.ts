/** Eine alte Speicherzusage darf nach einem Ordnerwechsel nur den dazugehörigen Entwurf fortschreiben. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import type { PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { flushPromises } from '@vue/test-utils'
import { conflictOf } from '@src/renderer/src/pull-requests/edits'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { fakeApi } from '@tests/unit/api-module'
import { usePrEdits } from '@src/renderer/src/composables/use-pr-edits'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePrEditsStore } from '@src/renderer/src/stores/pr-edits'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { deferred } from '@tests/support/deferred'

const record: PullRequest = {
  ...{ id: 'pr-csv', title: 'CSV', description: 'Export', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: [], favorite: false, approval: null, local: true, notes: [] }
}
const fields = ['description'] as const
const edit = (description: string) => ({
  kind: 'edit' as const,
  id: record.id,
  title: record.title,
  description,
  tickets: []
})
function folder(name: string) {
  useEnvironmentStore().environment = { name, path: '/' + name }
}
beforeEach(() => {
  setActivePinia(createPinia())
  folder('A')
  usePrEditsStore().open(record, fields)
})

it.each(['erste', 'zweite'])('ordnet nach Rückkehr die Antworten zu, zuerst die %s', (first) => {
  const drafts = usePrEditsStore()
  drafts.input(record, 'description', 'Eins')
  const one = drafts.beginSave(record.id, fields, edit('Eins'))
  folder('B')
  folder('A')
  drafts.input(record, 'description', 'Zwei')
  const two = drafts.beginSave(record.id, fields, edit('Zwei'))
  drafts.input(record, 'description', 'Drei')
  if (first === 'erste') {
    expect(one()).toBe(true)
    expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Eins', to: 'Drei' })
  }
  expect(two()).toBe(true)
  if (first === 'zweite') expect(one()).toBe(false)
  expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Zwei', to: 'Drei' })
})

it('beachtet eine jüngere Wahl bei einer verspäteten Zusage', () => {
  const drafts = usePrEditsStore()
  drafts.input(record, 'description', 'Eins')
  const done = drafts.beginSave(record.id, fields, edit('Eins'))
  drafts.input(record, 'description', 'Entwurf')
  drafts.keep(record.id, 'description', 'Neu')
  expect(done()).toBe(false)
  expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Neu', to: 'Entwurf' })
})

it('bucht die Zusage in A, ohne nach der Rückkehr das Formular zu schließen', async () => {
  const ack = deferred<boolean>()
  const requests = usePullRequestsStore()
  const form = usePrEdits(
    () => record,
    () => ack.promise
  )
  form.input('description', 'Eins')
  const saving = form.save(fields, edit('Eins'), null)
  folder('B')
  folder('A')
  requests.snapshot = {
    items: [{ ...record, description: 'Eins' }],
    revision: 2,
    syncedAt: null,
    invalid: 0,
    login: 'Kim'
  }
  ack.resolve(true)
  expect(await saving).toBe(false)
  expect(usePrEditsStore().editsOf(record.id).description).toMatchObject({ from: 'Eins', to: 'Eins' })
})

it.each(['keep', 'take'] as const)('bestätigt trotz späterer Wahl (%s) nur die noch passenden Felder', (choice) => {
  const drafts = usePrEditsStore()
  drafts.open(record, ['title'])
  drafts.input(record, 'title', 'Titel 1')
  drafts.input(record, 'description', 'Eins')
  const done = drafts.beginSave(record.id, ['title', 'description'], { ...edit('Eins'), title: 'Titel 1' })
  folder('B')
  folder('A')
  drafts.input(record, 'title', 'Titel 2')
  drafts.input(record, 'description', 'Mein Entwurf')
  drafts[choice](record.id, 'description', 'Fremd')
  const chosen = drafts.editsOf(record.id).description
  expect(chosen).toMatchObject({ from: 'Fremd', to: choice === 'take' ? 'Fremd' : 'Mein Entwurf' })
  expect(done()).toBe(false)
  const current = drafts.editsOf(record.id)
  expect(current.description).toBe(chosen)
  expect(current.title).toMatchObject({ from: 'Titel 1', to: 'Titel 2' })
})

const snapshot = (revision: number, description = record.description): PrSnapshot => ({
  items: [{ ...record, description }],
  revision,
  syncedAt: null,
  invalid: 0,
  login: null
})

async function conflicting() {
  const api = fakeApi()
  const requests = usePullRequestsStore()
  requests.snapshot = snapshot(1)
  requests.open(record.id)
  const drafts = usePrEditsStore()
  const current = () => requests.selected!
  const conflict = () => conflictOf(drafts.editsOf(record.id), 'description', current())
  const form = usePrEdits(current, requests.change)
  const ack = deferred<PrResult<PrSnapshot>>()
  const fresh = Promise.withResolvers<PrResult<PrSnapshot>>()
  let writes = 0
  api.answer(pullRequests.change, () => {
    writes++
    return ack.promise
  })
  api.answer(pullRequests.inspect, () => ({ reason: 'offline' }))
  api.answer(pullRequests.list, () => ({ value: snapshot(99) }))
  form.input('description', 'Gesendet')
  let settled = false
  const saving = form.save(fields, edit('Gesendet'), null).then((value) => {
    settled = true
    return value
  })
  await requests.load()
  api.answer(pullRequests.list, () => fresh.promise)
  ack.resolve({ value: snapshot(8, 'Gesendet') })
  await flushPromises()
  return { api, requests, drafts, conflict, form, saving, fresh, settled: () => settled, writes: () => writes }
}

it('schließt erst nach der Nachlese und zeigt den alten Stand nicht als fremd an', async () => {
  const { requests, conflict, saving, fresh, settled } = await conflicting()
  expect(requests.loading).toBe(true)
  expect(requests.selected?.description).toBe(record.description)
  expect(conflict()).toBeUndefined()
  expect(settled()).toBe(false)
  fresh.resolve({ value: snapshot(8, 'Gesendet') })
  expect(await saving).toBe(true)
  expect(conflict()).toBeUndefined()
})

it.each(['Ablehnung', 'Fehler'])(
  'lässt nach ausgefallener Nachlese nur frisch gelesene Fassungen zur Wahl: %s',
  async (kind) => {
    const { api, requests, drafts, conflict, form, saving, fresh, writes } = await conflicting()
    form.input('description', 'Weiter')
    if (kind === 'Fehler') fresh.reject(new Error('Liste'))
    else fresh.resolve({ reason: 'offline' })
    expect(await saving).toBe(false)
    await flushPromises()
    expect(requests.problem).toBe(kind === 'Fehler' ? 'unavailable' : 'offline')
    expect(requests.selected?.description).toBe(record.description)
    expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Gesendet', to: 'Weiter' })
    expect(conflict()).toBeUndefined()
    expect(await form.save(fields, edit('Weiter'), null)).toBe(false)
    expect(writes()).toBe(1)
    api.answer(pullRequests.list, () => ({ value: snapshot(99) }))
    await requests.load()
    expect(conflict()).toEqual({ base: 'Gesendet', own: 'Weiter', other: record.description })
  }
)

it('beendet nach der Nachlese keine neu geöffnete gleichnamige Akte', async () => {
  const { requests, drafts, saving, fresh } = await conflicting()
  folder('B')
  folder('A')
  requests.snapshot = snapshot(22, 'Inzwischen')
  requests.open(record.id)
  fresh.resolve({ value: snapshot(8, 'Gesendet') })
  expect(await saving).toBe(false)
  await flushPromises()
  expect(requests.selected?.description).toBe('Inzwischen')
  expect(drafts.editsOf(record.id).description?.from).toBe('Gesendet')
})

it('bestätigt die Eingabe vor der noch offenen Liste und erhält das Weitergetippte', async () => {
  const api = fakeApi()
  const requests = usePullRequestsStore()
  requests.snapshot = snapshot(1)
  requests.open(record.id)
  const drafts = usePrEditsStore()
  const form = usePrEdits(() => requests.selected!, requests.change)
  const first = deferred<PrResult<PrSnapshot>>()
  const fresh = deferred<PrResult<PrSnapshot>>()
  api.answer(pullRequests.change, () => ({ value: snapshot(8, 'Gesendet') }))
  api.answer(pullRequests.inspect, () => ({ reason: 'offline' }))
  api.answer(pullRequests.list, () => first.promise)
  form.input('description', 'Gesendet')
  const saving = form.save(fields, edit('Gesendet'), null)
  form.input('description', 'Weiter')
  const loading = requests.load()
  await flushPromises()
  const conflict = () => conflictOf(drafts.editsOf(record.id), 'description', requests.selected!)
  expect(conflict()).toBeUndefined()
  expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Gesendet', to: 'Weiter' })
  api.answer(pullRequests.list, () => fresh.promise)
  first.resolve({ value: snapshot(99, 'Extern') })
  await flushPromises()
  fresh.resolve({ value: snapshot(4, 'Frisch') })
  await loading
  expect(await saving).toBe(false)
  expect(conflict()).toEqual({ base: 'Gesendet', own: 'Weiter', other: 'Frisch' })
})

it('schließt beim Ende der Nachlese kein abgebrochenes und neu geöffnetes Formular', async () => {
  const { requests, drafts, saving, fresh } = await conflicting()
  drafts.drop(record.id, fields)
  drafts.open(requests.selected!, fields)
  drafts.input(requests.selected!, 'description', 'Gesendet')
  fresh.resolve({ value: snapshot(8, 'Gesendet') })
  expect(await saving).toBe(false)
  expect(drafts.editsOf(record.id).description?.from).toBe(record.description)
})
