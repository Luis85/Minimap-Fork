/** Abgleich und Details im Fenster (azure-devops/12): abbrechbar, und keiner sperrt die übrigen PRs. */
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type {
  PrAction,
  PrChangeDamage,
  PrInspection,
  PrReason,
  PrResult,
  PrSnapshot,
  PullRequest
} from '@src/shared/pull-requests'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '../../../api-module'

const snapshot = (revision: number): PrSnapshot => ({ items: [], revision, syncedAt: null, invalid: 0, login: null })
const info: PrInspection = { head: 'a', base: 'b', dirty: false, diff: '', commits: [], checks: [], comments: [] }
/** Nur lokal, noch bei keiner Plattform. */
const local: PullRequest = {
  ...{ id: 'lokal', title: 'CSV', description: '', stage: null, assignees: [], branch: 'feature/csv', base: 'main' },
  ...{ worktree: null, contextId: null, platform: null, merged: false, closed: false, blockers: [], tickets: [] },
  ...{ favorite: false, notes: [], approval: null, local: true }
}

function setup() {
  const api = fakeApi()
  const synced = deferred<PrResult<PrSnapshot>>()
  const cancel = vi.fn(() => undefined)
  const inspect = vi.fn(
    (_input: { id: string; call?: number; local?: boolean }): Promise<PrResult<PrInspection>> => new Promise(() => {})
  )
  api.answer(pullRequests.sync, () => synced.promise)
  api.answer(pullRequests.cancel, cancel)
  api.answer(pullRequests.inspect, inspect)
  api.answer(pullRequests.change, () => ({ value: snapshot(2) }))
  const store = usePullRequestsStore()
  store.snapshot = snapshot(1)
  return { api, store, synced, cancel, inspect }
}
beforeEach(() => setActivePinia(createPinia()))

it('ändert während des Abgleichs weiter und übernimmt danach dessen Stand', async () => {
  const { store, synced } = setup()
  const sync = store.sync()
  expect(store.syncing).toBe(true)
  expect(await store.change({ kind: 'favorite', id: 'a' })).toBe(true)
  expect(store.snapshot?.revision).toBe(2)
  synced.resolve({ value: snapshot(3) })
  await sync
  expect(store.snapshot?.revision).toBe(3)
  expect(store.syncing).toBe(false)
})
it('zeigt einen eigenen Abbruch nicht als Problem, einen veralteten Stand schon', async () => {
  const { api, store, synced, cancel } = setup()
  const sync = store.sync()
  store.cancelSync()
  expect(cancel).toHaveBeenCalledWith({ read: 'sync' })
  synced.resolve({ reason: 'cancelled' })
  await sync
  expect(store.problem).toBeUndefined()
  api.answer(pullRequests.sync, () => ({ reason: 'stale' }))
  await store.sync()
  expect(store.problem).toBe('stale')
})
it('bricht den Abruf der Details beim Wechsel des PRs ab', async () => {
  const { store, cancel, inspect } = setup()
  store.open('eins')
  void store.inspect()
  expect(cancel).not.toHaveBeenCalled()
  store.open('zwei')
  expect(cancel).toHaveBeenCalledExactlyOnceWith({ read: 'inspect', call: inspect.mock.calls[0]?.[0].call })
  inspect.mockResolvedValueOnce({ value: info })
  await store.inspect()
  await flushPromises()
  expect(store.inspection).toEqual(info)
})
it.each([
  ['azure-devops', [undefined, true]],
  ['github', [undefined]]
] as const)(
  'zeigt einen unveröffentlichten PR bei %s: erst lokal, wo das Konto dauern kann',
  async (platform, asked) => {
    const { store, inspect } = setup()
    store.snapshot = { ...snapshot(1), platform, items: [local] }
    inspect.mockImplementation(async (input) => (input.local ? { value: info } : new Promise(() => {})))
    store.open(local.id)
    void store.inspect()
    await flushPromises()
    expect(inspect.mock.calls.map(([input]) => input.local).toSorted()).toEqual([...asked].toSorted())
    expect(store.inspection).toEqual(asked.length > 1 ? info : undefined)
    expect(store.inspecting).toBe(true)
    store.cancelInspection()
    expect(store.inspection).toEqual(asked.length > 1 ? info : undefined)
  }
)
it('lässt eine Liste, die beim Ändern noch unterwegs war, den neuen Stand nicht überschreiben', async () => {
  const { api, store } = setup()
  const listed = deferred<PrResult<PrSnapshot>>()
  const changed = deferred<PrResult<PrSnapshot>>()
  api.answer(pullRequests.list, () => listed.promise)
  api.answer(pullRequests.change, () => changed.promise)
  const change = store.change({ kind: 'favorite', id: 'a' })
  const load = store.load()
  changed.resolve({ value: snapshot(2) })
  await change
  listed.resolve({ value: snapshot(1) })
  await load
  expect(store.snapshot?.revision).toBe(2)
  expect(store.loading).toBe(false)
})

const edit = { kind: 'edit', id: local.id, title: 'Aus A', description: 'Neu', tickets: [] } satisfies PrAction
const packageEdit: PrAction = { ...edit, copyPackageTickets: [] }
const dependencies: PrAction = { kind: 'dependencies', id: local.id, request: { op: 'blockers', refs: ['#1'] } }
const reply: PrAction = { kind: 'reply', id: local.id, index: 0, text: 'Notiz' }
const record = (title: string) => ({ ...snapshot(1), items: [{ ...local, title }] })
const folder = (name: string) => {
  useEnvironmentStore().environment = { name, path: '/' + name }
}

/** Beide Ordner enthalten dieselbe Kennung und können dieselbe Revision haben. */
function opened() {
  folder('A')
  const view = setup()
  const { store, api } = view
  const change = deferred<PrResult<PrSnapshot>>()
  api.answer(pullRequests.change, () => change.promise)
  store.snapshot = record('Vorher')
  store.open(local.id)
  const switchTo = (name: string) => {
    folder(name)
    store.snapshot = record('Jetzt')
    store.open(local.id)
  }
  return { ...view, change, switchTo }
}

describe('Wechsel der Umgebung bei offenen Pull Requests', () => {
  it('behält beim ersten Bekanntwerden des Ordners und bei gleichem Pfad das laufende Laden', async () => {
    const { api, store } = setup()
    const list = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.list, () => list.promise)
    const here = store.staysHere()
    const loading = store.load()
    folder('A')
    useEnvironmentStore().environment = { path: '/A', name: 'Umbenannt' }
    expect(here()).toBe(true)
    expect(store.loading).toBe(true)
    list.resolve({ value: record('A') })
    await loading
    expect(store.items[0]?.title).toBe('A')
  })

  it('trennt Liste, Auswahl, Meldung, Filter und Notizen beider Ordner', () => {
    const { store } = opened()
    store.problem = 'invalid'
    store.inspectionProblem = 'stale'
    store.inspection = info
    store.query = 'CSV'
    store.context = 'work'
    store.tab = 'discussion'
    store.creating = true
    store.drafts.set(local.id, 'Notiz A')
    const selected = store.selection
    folder('B')
    expect(store.selected).toBeUndefined()
    expect(store.snapshot).toBeUndefined()
    expect(store.id).toBeUndefined()
    expect(store.selection).toBeGreaterThan(selected)
    expect(store.problem).toBeUndefined()
    expect(store.inspection).toBeUndefined()
    expect(store.inspectionProblem).toBeUndefined()
    expect([store.query, store.context, store.tab, store.creating]).toEqual(['', '', 'overview', false])
    expect(store.drafts.has(local.id)).toBe(false)
    store.drafts.set(local.id, 'Notiz B')
    folder('A')
    expect(store.drafts.get(local.id)).toBe('Notiz A')
    folder('B')
    expect(store.drafts.get(local.id)).toBe('Notiz B')
  })

  it.each([
    ['Bearbeiten', edit, true],
    ['Blocker', dependencies, true],
    ['Notiz', reply, false],
    ['Paket', packageEdit, false]
  ] as const)(
    'bestätigt %s nur für den ursprünglichen Entwurf und startet keine Abfrage in B',
    async (_label, action, accepted) => {
      const { store, change, inspect, switchTo } = opened()
      const saving = store.change(action)
      switchTo('B')
      change.resolve({ value: record('Alt') })
      expect(await saving).toBe(accepted)
      expect(store.selected?.title).toBe('Jetzt')
      expect(inspect).not.toHaveBeenCalled()
    }
  )

  it('lässt nach der Rückkehr in A einen neuen Schreibvorgang in Ruhe', async () => {
    const { store, api, change, switchTo } = opened()
    const here = store.staysHere()
    const first = store.change(edit)
    switchTo('B')
    switchTo('A')
    expect(here()).toBe(false)
    const later = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.change, () => later.promise)
    const second = store.change(edit)
    change.resolve({ value: record('Erstes Schreiben') })
    expect(await first).toBe(true)
    expect(store.selected?.title).toBe('Jetzt')
    expect(store.saving).toBe(true)
    later.resolve({ value: record('Zweites Schreiben') })
    expect(await second).toBe(true)
    expect(store.selected?.title).toBe('Zweites Schreiben')
    expect(store.saving).toBe(false)
  })

  it.each(['stale', 'damaged', 'Fehler'] as const)('zeigt keine alte Ablehnung in B: %s', async (kind) => {
    const { store, api, switchTo } = opened()
    const pending = Promise.withResolvers<PrResult<PrSnapshot>>()
    api.answer(pullRequests.change, () => pending.promise)
    const place = ref<PrReason>()
    const detail = ref<PrChangeDamage>()
    const first = store.change(edit, place, detail)
    switchTo('B')
    store.problem = 'busy'
    place.value = 'blocked'
    if (kind === 'Fehler') pending.reject(new Error('A'))
    else if (kind === 'damaged')
      pending.resolve({ reason: kind, damage: { kind: 'syntax', file: '.minimap/pull-requests/lokal.md' } })
    else pending.resolve({ reason: kind })
    expect(await first).toBe(false)
    expect(place.value).toBe('blocked')
    expect(detail.value).toBeUndefined()
    expect(store.problem).toBe('busy')
    expect(store.changeDamage).toBeUndefined()
  })

  it('verwirft eine alte Liste und unterbricht das Laden in B nicht durch die Schreibantwort', async () => {
    const { store, api, switchTo, change } = opened()
    const saving = store.change(edit)
    const earlier = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.list, () => earlier.promise)
    const old = store.load()
    switchTo('B')
    earlier.resolve({ value: record('Alte Liste') })
    await old
    expect(store.selected?.title).toBe('Jetzt')
    const current = deferred<PrResult<PrSnapshot>>()
    api.answer(pullRequests.list, () => current.promise)
    const fresh = store.load()
    change.resolve({ value: record('Altes Schreiben') })
    await saving
    expect(store.loading).toBe(true)
    current.resolve({ value: record('Neue Liste') })
    await fresh
    expect(store.selected?.title).toBe('Neue Liste')
  })

  it('lässt neue Meldungen nach Abbruch alter Abrufe stehen', async () => {
    const { api, store, switchTo } = opened()
    const oldSync = Promise.withResolvers<PrResult<PrSnapshot>>()
    const oldFetch = Promise.withResolvers<PrResult<true>>()
    api.answer(pullRequests.sync, () => oldSync.promise)
    api.answer(pullRequests.fetchCommits, () => oldFetch.promise)
    const loading = [store.sync(), store.fetchCommits()]
    switchTo('B')
    switchTo('A')
    store.problem = 'invalid'
    store.inspectionProblem = 'stale'
    oldSync.reject(new Error('Abgleich'))
    oldFetch.reject(new Error('Git'))
    await Promise.all(loading)
    expect(store.problem).toBe('invalid')
    expect(store.inspectionProblem).toBe('stale')
  })

  it('hält Abgleich, Git und Details des neuen Ordners getrennt, auch bei gleicher Kennung', async () => {
    const { store, api, synced, inspect, switchTo } = opened()
    const oldFetch = deferred<PrResult<true>>()
    const oldInfo = deferred<PrResult<PrInspection>>()
    api.answer(pullRequests.fetchCommits, () => oldFetch.promise)
    inspect.mockImplementationOnce(() => oldInfo.promise)
    const old = [store.sync(), store.fetchCommits(), store.inspect()]
    switchTo('B')
    const newSync = deferred<PrResult<PrSnapshot>>()
    const newFetch = deferred<PrResult<true>>()
    const newInfo = deferred<PrResult<PrInspection>>()
    api.answer(pullRequests.sync, () => newSync.promise)
    api.answer(pullRequests.fetchCommits, () => newFetch.promise)
    inspect.mockImplementationOnce(() => newInfo.promise)
    const current = [store.sync(), store.fetchCommits(), store.inspect()]
    oldFetch.resolve({ value: true })
    oldInfo.resolve({ value: info })
    synced.resolve({ value: record('Alter Abgleich') })
    await Promise.all(old)
    expect(store.selected?.title).toBe('Jetzt')
    expect(store.inspection).toBeUndefined()
    expect(inspect).toHaveBeenCalledTimes(2)
    expect([store.syncing, store.fetching, store.inspecting]).toEqual([true, true, true])
    newSync.resolve({ reason: 'stale' })
    newFetch.resolve({ reason: 'offline' })
    newInfo.resolve({ value: { ...info, head: 'B' } })
    await Promise.all(current)
    expect(store.problem).toBe('stale')
    expect(store.inspectionProblem).toBe('offline')
    expect(store.inspection?.head).toBe('B')
    expect([store.syncing, store.fetching, store.inspecting]).toEqual([false, false, false])
  })
})

describe('Git-Abruf und Auswahl des Pull Requests', () => {
  it.each(['Ablehnung', 'Fehler', 'Erfolg'])('verwirft nach der Rückkehr zur selben Kennung: %s', async (outcome) => {
    const { api, store, inspect } = opened()
    const old = Promise.withResolvers<PrResult<true>>()
    api.answer(pullRequests.fetchCommits, () => old.promise)
    const first = store.fetchCommits()
    store.open('anderer-pr')
    store.open(local.id)
    inspect.mockResolvedValue({ value: info })
    await store.inspect()
    expect(store.inspectionProblem).toBeUndefined()
    if (outcome === 'Fehler') old.reject(new Error('Git'))
    else if (outcome === 'Ablehnung') old.resolve({ reason: 'dirty' })
    else old.resolve({ value: true })
    await first
    expect(store.inspectionProblem).toBeUndefined()
    expect(inspect).toHaveBeenCalledOnce()
    expect(store.inspection).toEqual(info)
    expect(store.fetching).toBe(false)
  })

  it('lässt den neuen Abruf nach der Rückkehr weiterlaufen', async () => {
    const { api, store, inspect } = opened()
    const old = deferred<PrResult<true>>()
    const current = deferred<PrResult<true>>()
    api.answer(pullRequests.fetchCommits, () => old.promise)
    const first = store.fetchCommits()
    store.open('anderer-pr')
    store.open(local.id)
    const fetch = vi.fn(() => current.promise)
    api.answer(pullRequests.fetchCommits, fetch)
    const second = store.fetchCommits()
    expect(fetch).toHaveBeenCalledOnce()
    old.resolve({ value: true })
    await first
    expect(store.fetching).toBe(true)
    expect(inspect).not.toHaveBeenCalled()
    current.resolve({ reason: 'offline' })
    await second
    expect(store.inspectionProblem).toBe('offline')
    expect(store.fetching).toBe(false)
  })

  it('behält den laufenden Abruf bei gleicher Auswahl und vergleicht nach Erfolg genau einmal', async () => {
    const { api, store, inspect } = opened()
    const current = deferred<PrResult<true>>()
    const fetch = vi.fn(() => current.promise)
    api.answer(pullRequests.fetchCommits, fetch)
    inspect.mockResolvedValue({ value: info })
    const first = store.fetchCommits()
    store.open(local.id)
    const second = store.fetchCommits()
    expect(store.fetching).toBe(true)
    expect(fetch).toHaveBeenCalledOnce()
    current.resolve({ value: true })
    await Promise.all([first, second])
    await flushPromises()
    expect(store.fetching).toBe(false)
    expect(inspect).toHaveBeenCalledOnce()
    expect(store.inspection).toEqual(info)
  })
})

describe('Konkurrierende Liste und Schreibantwort', () => {
  const own = { ...record(edit.title), revision: 90 }
  const foreign = { ...record('Extern'), revision: 8 }
  function race() {
    const view = opened()
    const { api, store, change } = view
    const list = deferred<PrResult<PrSnapshot>>()
    const fresh = Promise.withResolvers<PrResult<PrSnapshot>>()
    const read = vi.fn(() => fresh.promise).mockImplementationOnce(() => list.promise)
    const write = vi.fn(() => change.promise)
    api.answer(pullRequests.list, read)
    api.answer(pullRequests.change, write)
    const saving = store.change(edit)
    const loading = store.load()
    return { ...view, list, fresh, read, write, saving, loading }
  }

  it.each([true, false])('hält die erste Fassung bis zum einmaligen Neulesen (Liste zuerst: %s)', async (first) => {
    const { store, change, list, fresh, read, write, saving, loading, inspect } = race()
    if (first) {
      list.resolve({ value: foreign })
      await loading
      change.resolve({ value: own })
    } else {
      change.resolve({ value: own })
      expect(await saving).toBe(true)
      list.resolve({ value: foreign })
    }
    await flushPromises()
    expect(store.selected?.title).toBe(first ? 'Extern' : edit.title)
    expect(read).toHaveBeenCalledTimes(2)
    expect(store.loading).toBe(true)
    fresh.resolve({ value: { ...record('Jetzt'), revision: 4 } })
    expect(await saving).toBe(true)
    await loading
    await flushPromises()
    expect(store.selected?.title).toBe('Jetzt')
    expect(store.loading).toBe(false)
    expect(read).toHaveBeenCalledTimes(2)
    expect(write).toHaveBeenCalledOnce()
    expect(inspect).toHaveBeenCalledOnce()
  })

  it.each(['Ordnerwechsel', 'Ablehnung', 'Fehler'])('schützt den sichtbaren Stand beim Neulesen: %s', async (kind) => {
    const { store, change, list, fresh, read, saving, loading, switchTo } = race()
    list.resolve({ value: foreign })
    await loading
    change.resolve({ value: own })
    await flushPromises()
    expect(read).toHaveBeenCalledTimes(2)
    if (kind === 'Ordnerwechsel') {
      switchTo('B')
      switchTo('A')
      fresh.resolve({ value: own })
    } else if (kind === 'Fehler') fresh.reject(new Error('Liste'))
    else fresh.resolve({ reason: 'offline' })
    expect(await saving).toBe(true)
    await flushPromises()
    expect(store.selected?.title).toBe(kind === 'Ordnerwechsel' ? 'Jetzt' : 'Extern')
    expect(store.problem).toBe(kind === 'Ordnerwechsel' ? undefined : kind === 'Fehler' ? 'unavailable' : 'offline')
    expect(store.loading).toBe(false)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it.each(['gleicher Stand', 'alte Liste', 'abgelehnt'])('liest ohne Widerspruch nicht nach: %s', async (kind) => {
    const { store, list, change, read, saving, loading } = race()
    const failed = kind === 'abgelehnt'
    if (failed) {
      list.resolve({ value: foreign })
      await loading
      change.resolve({ reason: 'stale' })
    } else {
      change.resolve({ value: own })
      await saving
      list.resolve({ value: kind === 'alte Liste' ? record('Vorher') : own })
    }
    expect(await saving).toBe(!failed)
    await loading
    expect(store.selected?.title).toBe(failed ? 'Extern' : edit.title)
    expect(read).toHaveBeenCalledOnce()
  })
})
