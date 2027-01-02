import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import type { NativeDraft } from '@src/shared/contract/native'
import type { SessionLink } from '@src/shared/work-contexts/session-links'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import {
  id,
  other,
  context,
  rights,
  digestOf,
  link,
  input,
  permitted,
  sessionReplies
} from './work-context-sessions.testutil'

let api: FakeApi
let list: { links: SessionLink[] }
let replies: ReturnType<typeof sessionReplies>
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  list = { links: [] }
  replies = sessionReplies(api, list)
})

describe('Anhang und Versand des Grundkontexts im Fenster (Ticket 58)', () => {
  it('Vorschau nur aus freigegebenen Abschnitten; Anhängen sendet keinen Auftrag', async () => {
    replies.acceptChoice()
    const store = useWorkContextSessionsStore()
    await store.begin('s1', { kind: 'single', id, reason: 'checkout' })
    expect(api.workContexts.attachSession).toHaveBeenCalledWith({
      contextId: id,
      session: 's1',
      origin: true,
      attached: { revision: 3, digest: digestOf() }
    })
    const shown = store.composer('s1')
    expect(shown).toMatchObject({ kind: 'link', relation: { kind: 'attached', revision: 3 } })
    expect(shown.kind === 'link' && shown.preview?.text).toContain('Git-Leiste')
    expect(shown.kind === 'link' && shown.preview?.text).not.toContain('Geheim')
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it('nimmt den Anhang genau einmal mit; ein Folgeauftrag geht ohne', async () => {
    list.links = [link()]
    const store = useWorkContextSessionsStore()
    await store.load()
    const start = vi.fn(async (_draft: NativeDraft) => {
      list.links = [link({ attached: undefined })]
      return { value: true }
    })
    await store.send(input(), start)
    expect(start.mock.calls[0]?.[0].workContext).toEqual({ id, revision: 3, digest: digestOf() })
    await store.send({ ...input(), commandId: 'c2' }, start)
    expect(start.mock.calls[1]?.[0].workContext).toBeUndefined()
  })

  it('eine neue Rechteabfrage in einem anderen Chat hält den angenommenen Auftrag nicht auf (122)', async () => {
    list.links = [link(), link({ session: 's2', contextId: other })]
    const store = useWorkContextSessionsStore()
    const scope = effectScope()
    const older = deferred<void>()
    const latest = deferred<void>()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(() => {
      older.resolve()
      latest.resolve()
      scope.stop()
      vi.useRealTimers()
    })
    scope.run(() => store.follow())
    await store.load()
    let queries = 0
    api.answer(contract.workContexts.access, async (request) => {
      if (request.id === other) await (++queries === 1 ? older : latest).promise
      return { value: { sections: rights, grants: [] } }
    })
    const start = vi.fn(async () => {
      list.links[0] = link({ attached: undefined })
      return { value: true }
    })
    const accepted = vi.fn()
    const sending = store.send(input(), start).then(accepted)
    await vi.advanceTimersByTimeAsync(0)
    api.emit('workContexts.accessChanged', { id: other, at: 2 })
    expect(queries).toBe(2)
    older.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(accepted).toHaveBeenCalledExactlyOnceWith({ value: true })
    expect(store.attachedFor('s1')).toBeUndefined()
    latest.resolve()
    await sending
  })

  it('geänderter Inhalt sperrt den Versand bis „Neu prüfen“; dann die heutige Fassung', async () => {
    list.links = [link()]
    api.answer(contract.workContexts.read, () => ({ value: context(4, 'Neu') }))
    replies.acceptChoice()
    const store = useWorkContextSessionsStore()
    await store.load()
    expect(store.composer('s1')).toMatchObject({ relation: { kind: 'recheck' } })
    expect(store.blocks('s1')).toBe(true)
    expect(store.attachedFor('s1')).toBeUndefined()
    await store.recheck('s1')
    expect(store.attachedFor('s1')).toEqual({ id, revision: 4, digest: digestOf('Neu') })
    expect(store.blocks('s1')).toBe(false)
  })

  it('nach „Ohne Kontext“ bleibt die späte Ablehnung von „Neu prüfen“ ohne Meldung (122)', async () => {
    list.links = [link({ attached: { revision: 3, digest: digestOf('Alt') } })]
    const store = replies.withTargetChanges()
    await store.load()
    const requested = deferred<void>()
    const reply = deferred<{ reason: 'busy' }>()
    api.answer(contract.workContexts.attachSession, () => {
      requested.resolve()
      return reply.promise
    })
    const checking = store.recheck('s1')
    await requested.promise
    const removing = store.detach('s1')
    reply.resolve({ reason: 'busy' })
    expect(await checking).toBe(false)
    expect(await removing).toBe(true)
    expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ session: 's1', contextId: id, attached: { revision: 3, digest: digestOf() } })
    )
    expect(store.composer('s1')).toEqual({ kind: 'none' })
    expect(store.blocks('s1')).toBe(false)
    expect(useNoticesStore().ofKind('window')).toBeUndefined()
  })

  function revoke() {
    const revoked = { id: other, scope: 'session', use: 'target', session: 's1', instance: 'codex' } as const
    api.answer(contract.workContexts.access, () => ({
      value: { sections: rights, grants: [{ ...revoked, agent: 'codex', account: 'konto-a', created: 1, revoked: 2 }] }
    }))
  }

  it.each(['Liste', 'Rechtemeldung'])('eine späte Vorschau hebt keinen Widerruf auf · %s (122)', async (event) => {
    list.links = [link()]
    const store = useWorkContextSessionsStore()
    const scope = effectScope()
    onTestFinished(() => scope.stop())
    scope.run(() => store.follow())
    await store.load()
    const ready = deferred<void>()
    const delayed = deferred<void>()
    api.answer(contract.workContexts.access, async () => {
      ready.resolve()
      await delayed.promise
      return { value: { sections: rights, grants: [] } }
    })
    const older = store.load()
    await ready.promise
    revoke()
    if (event === 'Liste') await store.load()
    else api.emit('workContexts.accessChanged', { id, at: 1 })
    await vi.waitFor(() => expect(store.blocks('s1')).toBe(true))
    delayed.resolve()
    await older
    expect(store.blocks('s1')).toBe(true)
    expect(store.attachedFor('s1')).toBeUndefined()
  })

  it('beim erneuten Anhängen zählt die jüngste von drei überlappenden Vorschauen (122)', async () => {
    list.links = [link()]
    const store = useWorkContextSessionsStore()
    await store.load()
    const first = deferred<void>()
    const middle = deferred<void>()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(() => {
      first.resolve()
      middle.resolve()
      vi.useRealTimers()
    })
    api.answer(contract.workContexts.attachSession, () => ({ value: true }))
    api.answer(contract.workContexts.access, () => first.promise.then(permitted))
    const choice = store.recheck('s1')
    api.answer(contract.workContexts.access, () => middle.promise.then(permitted))
    const older = store.load()
    await vi.advanceTimersByTimeAsync(0)
    first.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
    api.answer(contract.workContexts.access, permitted)
    await store.load()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.attachSession).toHaveBeenCalledOnce()
    expect(await choice).toBe(true)
    middle.resolve()
    await older
  })

  it('ein Widerruf sperrt den Versand, bis der Nutzer ohne Kontext weitergeht', async () => {
    list.links = [link()]
    revoke()
    api.answer(contract.workContexts.detachSession, () => {
      list.links = [link({ role: 'none', attached: undefined })]
      return { value: true }
    })
    const store = useWorkContextSessionsStore()
    await store.load()
    expect(store.composer('s1')).toMatchObject({ relation: { kind: 'revoked' } })
    expect(store.blocks('s1')).toBe(true)
    await store.detach('s1')
    expect(api.workContexts.detachSession).toHaveBeenCalledWith({ session: 's1' })
    expect(store.blocks('s1')).toBe(false)
  })

  it('ein Gleichstand wird zur Wahl ohne Anfrage; „Ohne Kontext“ schließt sie ohne Versand', async () => {
    const store = useWorkContextSessionsStore()
    await store.begin('s1', { kind: 'tie', ids: [id, other], reason: 'checkout' })
    expect(store.composer('s1')).toEqual({ kind: 'choice', ids: [id, other], reason: 'checkout' })
    expect(store.blocks('s1')).toBe(true)
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
    await store.detach('s1')
    expect(store.composer('s1')).toEqual({ kind: 'none' })
    expect(api.workContexts.detachSession).not.toHaveBeenCalled()
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it('ein Schnellstart ohne Zuordnung bleibt ohne Anhang', async () => {
    const store = useWorkContextSessionsStore()
    await store.begin('s1', { kind: 'none' })
    expect(store.composer('s1')).toEqual({ kind: 'none' })
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
  })
})

describe('Startort und Zielwechsel (S-30)', () => {
  it('in A gestartet, nach B gewechselt und entfernt: A „Hier gestartet“, B „Früher zugeordnet“', async () => {
    const sessions = replies.withTargetChanges()
    await sessions.begin('s1', { kind: 'single', id, reason: 'checkout' })
    await sessions.retarget('s1', other)
    expect(vi.mocked(api.workContexts.attachSession).mock.calls.map(([request]) => request.origin)).toEqual([
      true,
      false
    ])
    expect(sessions.composer('s1')).toMatchObject({ kind: 'link', link: { contextId: other } })
    await sessions.detach('s1')
    expect(replies.relationIn(id)).toBe('started-here')
    expect(replies.relationIn(other)).toBe('earlier')
  })

  it('die Wahl bei Gleichstand in einer schon verknüpften Session setzt keinen neuen Startort', async () => {
    list.links = [link({ role: 'none', attached: undefined })]
    const sessions = replies.withTargetChanges()
    await sessions.load()
    await sessions.choose('s1', other)
    expect(api.workContexts.attachSession).toHaveBeenCalledWith(expect.objectContaining({ origin: false }))
  })

  it('die Wahl bei Gleichstand einer neuen Session ist ihr Startort', async () => {
    const sessions = replies.withTargetChanges()
    await sessions.choose('s1', other)
    expect(api.workContexts.attachSession).toHaveBeenCalledWith(expect.objectContaining({ origin: true }))
  })

  it('eine überlappende Erstwahl setzt nach bestätigter Liste keinen zweiten Startort', async () => {
    const firstWrite = deferred<void>()
    const secondPreview = deferred<void>()
    const sessions = replies.withTargetChanges((contextId) => (contextId === id ? firstWrite.promise : undefined))
    api.answer(contract.workContexts.access, async (request) => {
      if (request.id === other) await secondPreview.promise
      return permitted()
    })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(async () => {
      firstWrite.resolve()
      secondPreview.resolve()
      try {
        await vi.advanceTimersByTimeAsync(0)
      } finally {
        vi.useRealTimers()
      }
    })

    await sessions.begin('s1', { kind: 'tie', ids: [id, other], reason: 'checkout' })
    const first = sessions.choose('s1', id)
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ contextId: id, origin: true })
    )

    const second = sessions.choose('s1', other)
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.access).toHaveBeenCalledWith({ id: other })
    expect(api.workContexts.attachSession).toHaveBeenCalledOnce()

    firstWrite.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(await first).toBe(false)
    expect(sessions.links).toEqual([link()])
    expect(api.workContexts.attachSession).toHaveBeenCalledOnce()

    secondPreview.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(await second).toBe(true)
    expect(api.workContexts.attachSession).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ contextId: other, origin: false })
    )
    expect(replies.relationIn(id)).toBe('started-here')
  })
})

describe('Listenbestätigung nach der Wahl eines Arbeitsstands (122)', () => {
  it.each([
    { order: 'ältere Antwort zuerst', olderFirst: true },
    { order: 'neueste Antwort zuerst', olderFirst: false }
  ])('die Wahl wartet auf die Bestätigung der neuesten Liste ($order)', async ({ olderFirst }) => {
    const { store, choice, replaceList, releaseOlder, releaseLatest } = await replies.delayedChoice()
    replaceList()
    if (olderFirst) releaseOlder()
    await vi.advanceTimersByTimeAsync(0)
    expect(choice).not.toHaveBeenCalled()

    releaseLatest()
    await vi.advanceTimersByTimeAsync(0)
    expect(choice).toHaveBeenCalledExactlyOnceWith(true)
    const attached = { id, revision: 3, digest: digestOf() }
    expect(store.attachedFor('s1')).toEqual(attached)
    expect(store.blocks('s1')).toBe(false)

    releaseOlder()
    await vi.advanceTimersByTimeAsync(0)
    expect(store.attachedFor('s1')).toEqual(attached)
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it('die Wahl endet nach zehn Sekunden auch bei einer ersetzenden Liste und gibt den Versand frei', async () => {
    const { store, choice, replaceList } = await replies.delayedChoice()
    expect(store.blocks('s1')).toBe(true)

    await vi.advanceTimersByTimeAsync(6_000)
    replaceList()
    await vi.advanceTimersByTimeAsync(3_999)
    expect(choice).not.toHaveBeenCalled()
    expect(store.blocks('s1')).toBe(true)

    await vi.advanceTimersByTimeAsync(1)
    expect(choice).toHaveBeenCalledExactlyOnceWith(false)
    expect(store.blocks('s1')).toBe(false)
  })

  it.each([
    { order: 'vor Fristablauf', elapsed: 9_999, remaining: 1 },
    { order: 'nach Fristablauf', elapsed: 10_001, remaining: 0 }
  ])('meldet das gelöschte Ziel trotz früherer Verknüpfung ($order)', async ({ elapsed, remaining }) => {
    list.links = [link({ attached: undefined })]
    const { store, previous, choice } = await replies.delayedChoice({ target: other })
    expect(previous).toMatchObject({ kind: 'link', link: { contextId: id }, relation: { kind: 'without' } })
    expect(list.links).toMatchObject([{ contextId: other }])

    await vi.advanceTimersByTimeAsync(elapsed)
    useWorkContextsStore().forget(other)
    store.forget(other)
    await vi.advanceTimersByTimeAsync(remaining)

    expect(store.composer('s1')).toEqual({ kind: 'removed' })
    expect(store.blocks('s1')).toBe(true)
    expect(choice).toHaveBeenCalledExactlyOnceWith(false)
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it.each(['Liste vor Fristablauf', 'Liste nach Fristablauf', 'weitere Liste offen'])(
    'kein alter Anhang bei offener Bestätigung · %s',
    async (when) => {
      const { store, choice, replaceList, releaseLatest, releaseOlder, oldRead } = await replies.delayedChoice()
      const access = deferred<void>()
      onTestFinished(() => access.resolve())
      api.answer(contract.workContexts.access, () => access.promise.then(permitted))
      replaceList()
      if (when === 'Liste nach Fristablauf') await vi.advanceTimersByTimeAsync(10_000)
      releaseLatest()
      await vi.advanceTimersByTimeAsync(0)
      if (when === 'weitere Liste offen') {
        api.answer(contract.workContexts.sessions, oldRead)
        api.emit('workContexts.sessionsChanged', { at: 2 })
        access.resolve()
      }
      if (when !== 'Liste nach Fristablauf') await vi.advanceTimersByTimeAsync(10_000)
      expect(choice).toHaveBeenCalledExactlyOnceWith(false)
      expect(store.attachedFor('s1')).toBeUndefined()
      const start = vi.fn(async () => ({ value: true }))
      expect(await store.send(input(), start)).toEqual({ reason: 'permission-required' })
      expect(start).not.toHaveBeenCalled()
      access.resolve()
      releaseOlder()
      await vi.advanceTimersByTimeAsync(0)
      expect(store.blocks('s1')).toBe(false)
    }
  )

  it('ein abgelehnter Folgewechsel verdeckt nach der Frist keine Löschung', async () => {
    list.links = [link({ attached: undefined })]
    const writing = deferred<void>()
    onTestFinished(() => writing.resolve())
    const { store, choice } = await replies.delayedChoice({ target: other }, writing.promise)
    api.answer(contract.workContexts.attachSession, () => ({ reason: 'storage' }))
    const rejected = store.retarget('s1', crypto.randomUUID())
    await vi.advanceTimersByTimeAsync(0)
    writing.resolve()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(await rejected).toBe(false)
    expect(choice).toHaveBeenCalledExactlyOnceWith(false)
    expect(list.links).toMatchObject([{ contextId: other }])
    useWorkContextsStore().forget(other)
    store.forget(other)
    expect(store.composer('s1')).toEqual({ kind: 'removed' })
    expect(store.blocks('s1')).toBe(true)
  })

  it('nach der Frist kann „Ohne Kontext“ ein unbestätigtes Ziel aus Gleichstand lösen', async () => {
    const { store, choice } = await replies.delayedChoice({ target: other, tie: true })
    expect(list.links).toMatchObject([{ contextId: other }])

    await vi.advanceTimersByTimeAsync(10_000)
    expect(choice).toHaveBeenCalledExactlyOnceWith(false)
    expect(store.composer('s1')).toMatchObject({ kind: 'choice', ids: [id, other] })
    expect(store.links).toEqual([])
    expect(store.blocks('s1')).toBe(true)

    const detach = vi.fn(() => {
      list.links = []
      return { value: true as const }
    })
    api.answer(contract.workContexts.detachSession, detach)
    api.answer(contract.workContexts.sessions, () => ({ value: { links: list.links, uses: [] } }))
    expect(await store.detach('s1')).toBe(true)
    expect(detach).toHaveBeenCalledExactlyOnceWith({ session: 's1' })
    expect(store.blocks('s1')).toBe(false)
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it('nach der Frist kann der Auftrag den Anhang des früheren Ziels nicht übernehmen', async () => {
    list.links = [link()]
    const { store, previous, choice } = await replies.delayedChoice({ target: other })
    expect(previous).toMatchObject({ kind: 'link', link: { contextId: id }, relation: { kind: 'attached' } })
    expect(list.links).toMatchObject([{ contextId: other }])

    await vi.advanceTimersByTimeAsync(10_000)
    expect(choice).toHaveBeenCalledExactlyOnceWith(false)
    expect(store.attachedFor('s1')).toBeUndefined()
    expect(api.native.start).not.toHaveBeenCalled()

    const start = vi.fn(async (_draft: NativeDraft) => ({ value: true }))
    await store.send(input(), start)
    expect(start).toHaveBeenCalledExactlyOnceWith(input())
  })
})

describe('Beobachten der Sessions der Arbeitsstände (Ticket 58)', () => {
  it('liest Verknüpfungen beim Start und nach jeder Änderung; Vorschauen nur für gezeigte Stände', async () => {
    const store = useWorkContextSessionsStore()
    store.follow()
    const lists = () => vi.mocked(api.workContexts.sessions).mock.calls.length
    const reads = () => vi.mocked(api.workContexts.read).mock.calls.length
    await vi.waitFor(() => expect(lists()).toBe(1))
    api.emit('workContexts.sessionsChanged', { at: 1 })
    await vi.waitFor(() => expect(lists()).toBe(2))
    await store.preview(id)
    const before = reads()
    // Ein Stand ohne Vorschau liest nichts nach.
    api.emit('workContexts.changed', { id: other, revision: 2 })
    api.emit('workContexts.changed', { id, revision: 4 })
    api.emit('workContexts.accessChanged', { id, at: 1 })
    api.emit('workContexts.structureChanged', { id, at: 1 })
    api.emit('workContexts.lifecycleChanged', { id, at: 1 })
    await vi.waitFor(() => expect(reads()).toBe(before + 4))
  })
})
