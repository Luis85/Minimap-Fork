/** Endgültiges Löschen bei ausstehenden Antworten, auch aus einem zweiten Fenster (native-agent-sessions/122). */
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContext } from '@src/shared/work-contexts/model'
import { useWorkContextAssignmentsStore } from '@src/renderer/src/stores/work-context-assignments'
import { useWorkContextConflictsStore } from '@src/renderer/src/stores/work-context-conflicts'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { useWorkContextEventsStore } from '@src/renderer/src/stores/work-context-events'
import { useWorkContextLifecycleStore } from '@src/renderer/src/stores/work-context-lifecycle'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { useWorkContextStructureStore } from '@src/renderer/src/stores/work-context-structure'
import { useWorkContextSuggestionsStore } from '@src/renderer/src/stores/work-context-suggestions'
import { useWorkContextVersionsStore } from '@src/renderer/src/stores/work-context-versions'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { deferred } from '@tests/support/deferred'
import { workContextStock } from '@tests/support/work-context-stock'
import { fakeApi, useFakeApi } from '../../../api-module'
import { createFakeApi } from '../../../fake-api'

const { workContexts, workContextDeletion } = contract
beforeEach(() => {
  vi.useFakeTimers()
  const previous = fakeApi()
  useFakeApi(createFakeApi())
  return () => {
    useFakeApi(previous)
  }
})
afterEach(() => void vi.useRealTimers())

/** Erst wenn der Bestand geantwortet hat, darf das andere Fenster löschen. */
function delay() {
  const ready = deferred<void>()
  const release = deferred<void>()
  async function hold<T>(result: Promise<T>) {
    const reply = await result
    ready.resolve()
    await release.promise
    return reply
  }
  return { hold, ready: ready.promise, release: release.resolve }
}

function valueOf<T>(reply: { value: T } | { reason: string }): T {
  if ('reason' in reply) throw new Error(reply.reason)
  return reply.value
}

async function windows(withGoal = false) {
  const { store, projectId, id: first, provenance } = await workContextStock()
  const id = withGoal
    ? valueOf(
        await store.create(projectId, {
          title: 'S',
          operationId: crypto.randomUUID(),
          entries: [{ id: crypto.randomUUID(), section: 'goal', text: 'Ziel' }],
          template: 'feature',
          provenance
        })
      ).id
    : first
  const current = async () => valueOf(await store.read(projectId, id))
  const api = fakeApi()
  api.answer(workContextDeletion.scope, () => store.deletionScope(projectId, id))
  api.answer(workContextDeletion.remove, ({ scope }) => store.deleteContext(projectId, id, scope))
  api.answer(workContexts.read, () => store.read(projectId, id))
  api.answer(workContexts.list, () => store.list(projectId))
  api.answer(workContexts.drafts, () => store.drafts(projectId, id))
  const reader = createPinia()
  setActivePinia(reader)
  const contexts = useWorkContextsStore()
  const deletion = useWorkContextDeletionStore()
  const drafts = useWorkContextDraftsStore()
  contexts.follow()
  deletion.follow()
  await contexts.load()
  await contexts.open(id)
  const remove = async () => {
    setActivePinia(createPinia())
    const other = useWorkContextDeletionStore()
    await other.ask(id)
    expect(await other.confirm('S')).toBe(true)
    setActivePinia(reader)
    api.emit('workContextDeletion.deleted', { id, at: 1 })
    expect(contexts.current).toBeNull()
    expect(contexts.exists(id)).toBe(false)
  }
  return { store, projectId, id, provenance, current, api, contexts, deletion, drafts, remove }
}

it.each(['vor', 'nach'])('alte Antworten hängen den Stand %s dem Neulesen nicht erneut an', async (when) => {
  const { store, projectId, id, api, remove } = await windows(true)
  const sessions = useWorkContextSessionsStore()
  api.answer(workContexts.structure, () => store.structure(projectId, id))
  api.answer(workContexts.access, () => store.access(projectId, id))
  api.answer(workContexts.sessions, () => store.sessionLinks(projectId))
  const shown = await sessions.preview(id)
  if (!shown) throw new Error('Vorschau fehlt')
  const attached = { revision: shown.revision, digest: shown.digest }
  const link = { session: 's1', instance: 'codex', account: 'a', origin: true, attached }
  valueOf(await store.attachSession(projectId, id, link))
  await sessions.load()
  expect(sessions.attachedFor('s1')).toEqual({ id, ...attached })

  const read = delay()
  const list = delay()
  const other = crypto.randomUUID()
  await sessions.begin('s2', { kind: 'tie', ids: [id, other], reason: 'checkout' })
  api.answer(workContexts.read, () => read.hold(store.read(projectId, id)))
  api.answer(workContexts.sessions, () => list.hold(store.sessionLinks(projectId)))
  const preview = sessions.preview(id)
  const attach = sessions.choose('s2', id)
  const links = sessions.load()
  await Promise.all([read.ready, list.ready])
  await remove()
  expect(sessions.composer('s1')).toEqual({ kind: 'removed' })
  expect(sessions.blocks('s1')).toBe(true)
  api.answer(workContexts.sessions, () => store.sessionLinks(projectId))
  if (when === 'nach') await sessions.load()
  list.release()
  await links
  read.release()
  expect(await preview).toBeNull()
  expect(await attach).toBe(false)
  expect(api.workContexts.attachSession).not.toHaveBeenCalled()
  expect(sessions.composer('s2')).toEqual({ kind: 'choice', ids: [other], reason: 'checkout' })
  expect(sessions.blocks('s2')).toBe(true)
  expect(sessions.previews.has(id)).toBe(false)
  expect(sessions.composer('s1')).toEqual({ kind: 'removed' })
  expect(sessions.attachedFor('s1')).toBeUndefined()
  expect(sessions.blocks('s1')).toBe(true)
  expect(api.workContexts.sessions).toHaveBeenCalledTimes(when === 'nach' ? 3 : 2)
})

it('eine überholte Liste bestätigt kein zwischenzeitlich gelöschtes Schreibziel', async () => {
  const { store, projectId, id, api, remove } = await windows(true)
  const sessions = useWorkContextSessionsStore()
  api.answer(workContexts.structure, () => store.structure(projectId, id))
  api.answer(workContexts.access, () => store.access(projectId, id))
  api.answer(workContexts.attachSession, ({ session, origin, attached }) =>
    store.attachSession(projectId, id, {
      session,
      origin,
      instance: 'codex',
      account: 'a',
      ...(attached && { attached })
    })
  )
  const old = delay()
  api.answer(workContexts.sessions, () => old.hold(store.sessionLinks(projectId)))
  const choice = sessions.choose('s1', id)
  await old.ready
  expect(valueOf(await store.sessionLinks(projectId)).links).toHaveLength(1)
  expect(sessions.blocks('s1')).toBe(true)
  await remove()
  const next = delay()
  api.answer(workContexts.sessions, () => next.hold(store.sessionLinks(projectId)))
  const loading = sessions.load()
  await next.ready
  old.release()
  expect(await choice).toBe(false)
  expect(sessions.composer('s1')).toEqual({ kind: 'removed' })
  expect(sessions.blocks('s1')).toBe(true)
  next.release()
  await loading
  expect(sessions.composer('s1')).toEqual({ kind: 'removed' })
  expect(sessions.attachedFor('s1')).toBeUndefined()
})

it.each(['linux', 'win32', 'darwin'] as const)(
  'die frühere Liste zeigt nach dem Löschen keinen Titel mehr unter der Arbeitskopie (%s)',
  async (host) => {
    useFakeApi(createFakeApi({ host: { id: host } }))
    const { api, store, projectId, id, remove } = await windows()
    const path = host === 'win32' ? 'C:\\a\\main' : '/a/main'
    const anchorPath = host === 'win32' ? 'C:\\a\\main\\.git' : '/a/main/.git'
    const folder = 'f-a'
    const facts = { kind: 'git', path, folder, anchor: 'g-a', anchorPath } as const
    // Der Testbestand kennt diese Arbeitskopie unter /a/main. Der Wechsel zum Laufwerk gilt als Umzug.
    if (host === 'win32') valueOf(await store.relink(facts, { kind: 'project', projectId }))
    const binding = valueOf(await store.bind(facts))
    if (binding.kind !== 'bound') throw new Error('Zuordnung fehlt')
    valueOf(await store.assign(projectId, id, { checkoutId: binding.checkoutId, path, folder }))
    const load = async () => {
      const rows = valueOf(await store.assignments(projectId))
      return { value: rows.map(({ folder: _folder, ...row }) => ({ ...row, here: true, status: 'present' as const })) }
    }
    api.answer(workContexts.assignments, load)
    const assignments = useWorkContextAssignmentsStore()
    assignments.follow()
    await assignments.load()
    expect(assignments.at(path)[0]?.title).toBe('S')
    const upper = host === 'win32' ? 'c:/A/MAIN' : '/A/MAIN'
    expect(assignments.at(upper).map((row) => row.title)).toEqual(host === 'linux' ? [] : ['S'])
    const late = delay()
    api.answer(workContexts.assignments, () => late.hold(load()))
    const old = assignments.load()
    await late.ready
    api.answer(workContexts.assignments, load)
    await remove()
    expect(assignments.at(path)).toEqual([])
    await assignments.load()
    late.release()
    expect(await old).toEqual([])
    expect(assignments.of(id)).toEqual([])
    expect(valueOf(await store.assignments(projectId))).toEqual([])
  }
)

it('eine fremde Änderung wird noch gelesen, als das andere Fenster den Stand löscht', async () => {
  const { store, projectId, id, provenance, api, contexts, remove } = await windows()
  const update = { operationId: crypto.randomUUID(), base: 1, title: 'Neu', changes: [], provenance }
  expect(await store.update(projectId, id, update)).toMatchObject({ value: { revision: 2 } })
  const late = delay()
  api.answer(workContexts.read, () => late.hold(store.read(projectId, id)))
  api.emit('workContexts.changed', { id, revision: 2 })
  await late.ready
  await remove()
  api.answer(workContexts.read, () => store.read(projectId, id))
  expect(await contexts.open(id)).toBeUndefined()
  late.release()
  await vi.advanceTimersByTimeAsync(0)
  expect(contexts.problem).toEqual({ reason: 'not-found' })
  expect(contexts.current).toBeNull()
  expect(contexts.contexts).toEqual([])
  expect(api.workContexts.read).toHaveBeenCalledTimes(3)
  const missing = { reason: 'not-found' }
  const draft = { ...update, id: crypto.randomUUID() }
  expect(await store.saveDraft(projectId, id, draft)).toEqual(missing)
  expect(await store.update(projectId, id, update)).toEqual(missing)
  expect(await store.read(projectId, id)).toEqual(missing)
  expect(await store.list(projectId)).toEqual({ value: [] })
})

it('eine verspätete Liste behält andere Stände und lässt den gelöschten auch im Rückgabewert weg', async () => {
  const { store, projectId, provenance, api, remove } = await windows()
  const created = await store.create(projectId, {
    operationId: crypto.randomUUID(),
    title: 'Bleibt',
    entries: [],
    provenance
  })
  if ('reason' in created) throw new Error(created.reason)
  const late = delay()
  api.answer(workContexts.list, () => late.hold(store.list(projectId)))
  const contexts = useWorkContextsStore()
  const listing = contexts.load()
  await late.ready
  await remove()
  late.release()
  expect((await listing)?.map(({ id }) => id)).toEqual([created.value.id])
  expect(contexts.contexts.map(({ title }) => title)).toEqual(['Bleibt'])
})

it('im bestätigenden Fenster genügt die Antwort, auch vor dem Ereignis', async () => {
  const { store, projectId, id, api, contexts, deletion } = await windows()
  await deletion.ask(id)
  const late = delay()
  api.answer(workContexts.read, () => late.hold(store.read(projectId, id)))
  const opening = contexts.open(id)
  await late.ready
  expect(await deletion.confirm('S')).toBe(true)
  late.release()
  expect(await opening).toBeUndefined()
  expect(contexts.current).toBeNull()
  expect(contexts.exists(id)).toBe(false)
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  expect(contexts.contexts).toEqual([])
})

it.each(['Abbruch', 'Umfang geändert', 'andere ID'])('%s lässt die laufende Antwort gelten', async (action) => {
  const { store, projectId, id, api, contexts, deletion } = await windows()
  const late = delay()
  await deletion.ask(id)
  api.answer(workContexts.read, () => late.hold(store.read(projectId, id)))
  const opening = contexts.open(id)
  await late.ready
  if (action === 'Umfang geändert') {
    api.answer(workContextDeletion.remove, () => ({ reason: 'stale' }))
    expect(await deletion.confirm('S')).toBe(false)
    expect(deletion.changed).toBe(true)
  }
  if (action === 'andere ID') api.emit('workContextDeletion.deleted', { id: crypto.randomUUID(), at: 1 })
  deletion.cancel()
  late.release()
  expect(await opening).toMatchObject({ id })
  expect(contexts.exists(id)).toBe(true)
  expect(contexts.current?.id).toBe(id)
})

it('eine Löschung stoppt auch das Nachlesen nach der ersten überholten Antwort', async () => {
  const { contexts, id, current, api } = await windows()
  const original = await current()
  const first = delay()
  const next = delay()
  api.answer(workContexts.read, () => first.hold(current().then((value) => ({ value }))))
  const opening = contexts.open(id)
  await first.ready
  contexts.contexts = [{ ...original, revision: 3 }]
  api.answer(workContexts.read, () => next.hold(current().then((value) => ({ value }))))
  first.release()
  await next.ready
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  next.release()
  expect(await opening).toBeUndefined()
  expect(api.workContexts.read).toHaveBeenCalledTimes(3)
  expect(contexts.current).toBeNull()
  expect(contexts.contexts).toEqual([])
})

it('eine späte Archivliste, Verknüpfungen und die Löschfrage bleiben entfernt', async () => {
  const { store, projectId, id, api, contexts, deletion } = await windows()
  const lifecycle = useWorkContextLifecycleStore()
  expect(await store.setState(projectId, id, 'archive')).toMatchObject({ value: { state: 'archived' } })
  const archive = delay()
  const links = delay()
  const scope = delay()
  api.answer(workContexts.archive, () => archive.hold(store.list(projectId, undefined, true)))
  api.answer(workContexts.links, () => links.hold(Promise.resolve({ value: [] })))
  api.answer(workContextDeletion.scope, () => scope.hold(store.deletionScope(projectId, id)))
  const pending = Promise.all([lifecycle.loadArchive(), lifecycle.loadLinks(id), deletion.ask(id)])
  await Promise.all([archive.ready, links.ready, scope.ready])
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  for (const late of [archive, links, scope]) late.release()
  expect(await pending).toEqual([[], undefined, undefined])
  expect(contexts.archivedIds).toEqual([])
  expect(lifecycle.archived).toEqual([])
  expect(lifecycle.links[id]).toBeUndefined()
  expect(deletion.scope).toBeNull()
})

it.each(['Öffnen', 'Übernehmen', 'Bestätigen'])(
  '%s setzt nach der Löschung keinen Entwurf mehr ein',
  async (action) => {
    const { store, projectId, id, api, contexts, drafts, provenance, remove } = await windows()
    const row = { id: crypto.randomUUID(), operationId: crypto.randomUUID(), base: 1, changes: [], title: 'Fremd' }
    expect(await store.saveDraft(projectId, id, row)).toMatchObject({ value: { id: row.id } })
    await drafts.loadStored(id)
    const late = delay()
    api.answer(workContexts.drafts, () => late.hold(store.drafts(projectId, id)))
    api.answer(workContexts.saveDraft, ({ draft }) => late.hold(store.saveDraft(projectId, id, draft)))
    api.answer(workContexts.update, ({ id: _id, ...change }) =>
      late.hold(store.update(projectId, id, { ...change, provenance }))
    )
    if (action !== 'Öffnen') drafts.rename(id, 1, 'Eigen')
    const pending =
      action === 'Öffnen' ? drafts.restore(id) : action === 'Übernehmen' ? drafts.adopt(id, row.id) : drafts.commit(id)
    await late.ready
    await remove()
    late.release()
    expect(await pending).toBeFalsy()
    drafts.leave()
    await vi.advanceTimersByTimeAsync(0)
    expect(drafts.drafts[id]).toBeUndefined()
    expect(drafts.storedDrafts[id]).toBeUndefined()
    expect(drafts.unsaved).toEqual([])
    expect(contexts.current).toBeNull()
    expect(contexts.contexts).toEqual([])
    expect(await store.drafts(projectId, id)).toEqual({ reason: 'not-found' })
  }
)

function decide(context: WorkContext) {
  const conflicts = useWorkContextConflictsStore()
  const id = crypto.randomUUID()
  conflicts.seen = { [id]: { revision: 2, current: 1 } }
  return conflicts.decide(
    context,
    {
      id,
      entryId: null,
      base: 1,
      revision: 2,
      kept: 1,
      proposal: { kind: 'rename', title: 'Anders' },
      origin: 'user',
      created: 1
    },
    'keep'
  )
}

const actions = {
  Anlegen: () => useWorkContextsStore().create('S'),
  Archivieren: ({ id }) => useWorkContextLifecycleStore().setState(id, 'archive'),
  Aufgabe: ({ id }) => useWorkContextStructureStore().apply(id, []),
  Vorschlag: ({ id }) => useWorkContextSuggestionsStore().decide(id, crypto.randomUUID(), 'accept'),
  Konflikt: decide,
  Vorgemerktes: ({ id }) => useWorkContextEventsStore().settleHeld(id, 'take'),
  Abschluss: ({ id }) => useWorkContextEventsStore().answerClosing(id, 'Anlass', 'complete'),
  Wiederherstellung: ({ id }) => useWorkContextVersionsStore().restore(id, 2, 1, { sections: ['notes'] })
} satisfies Record<string, (context: WorkContext) => Promise<unknown>>

it.each(Object.entries(actions))('%s liefert nach dem Löschen keinen Stand an den Editor', async (_name, run) => {
  const { api, id, contexts, current } = await windows()
  const late = delay()
  const answer = () => late.hold(current().then((value) => ({ value })))
  api.answer(workContexts.create, answer)
  api.answer(workContexts.setState, answer)
  api.answer(workContexts.update, answer)
  api.answer(workContexts.acceptSuggestion, answer)
  api.answer(workContexts.restore, answer)
  api.answer(contract.workContextEvents.settleHeld, answer)
  api.answer(contract.workContextEvents.answerClosing, answer)
  const pending = run(await current())
  await late.ready
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  late.release()
  expect([false, 'failed', undefined]).toContain(await pending)
  expect(contexts.current).toBeNull()
  expect(contexts.contexts).toEqual([])
})
