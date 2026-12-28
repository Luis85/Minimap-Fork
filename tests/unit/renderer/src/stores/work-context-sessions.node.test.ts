import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { sid } from '@tests/fakes/session-id'
import { contract } from '@src/shared/contract'
import type { NativeDraft } from '@src/shared/contract/native'
import type { SectionRight } from '@src/shared/work-contexts/access'
import { baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { relationOf, type SessionLink, type SessionLinks } from '@src/shared/work-contexts/session-links'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'

const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const other = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12'
const projectId = '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11'
const goal = { id: '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', section: 'goal', text: 'Git-Leiste' }
const secret = { id: '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2c', section: 'notes', text: 'Geheim' }
const layouts = [
  { section: 'goal', kind: 'goal' as const, name: 'Ziel', hidden: false, base: true },
  { section: 'notes', kind: 'goal' as const, name: 'Notizen', hidden: false, base: true }
]
const rights: SectionRight[] = [{ section: 'goal', role: 'read', confirm: false, export: true }]
const context = (revision: number, text = goal.text) => ({
  id,
  projectId,
  title: 'Git-Leiste',
  revision,
  created: 1,
  updated: 1,
  entries: [{ ...goal, text }, secret],
  conflicts: []
})
const digestOf = (text = goal.text) => baseDigest(baseContext([{ ...goal, text }, secret], layouts, rights))
const link = (extra: Partial<SessionLink> = {}): SessionLink => ({
  session: 's1',
  contextId: id,
  origin: true,
  role: 'target',
  attached: { revision: 3, digest: digestOf() },
  instance: 'codex',
  account: 'konto-a',
  created: 1,
  updated: 1,
  ...extra
})
const input = (): NativeDraft => ({
  sessionId: sid('s1'),
  commandId: 'c1',
  prompt: 'Los',
  references: [],
  options: { model: 'm', effort: null, profile: 'read-only' }
})

let api: FakeApi
let links: SessionLink[]
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  links = []
  api.answer(contract.workContexts.sessions, () => ({ value: { links, uses: [] } }))
  api.answer(contract.workContexts.read, () => ({ value: context(3) }))
  api.answer(contract.workContexts.structure, () => ({ value: layouts }))
  api.answer(contract.workContexts.access, () => ({ value: { sections: rights, grants: [] } }))
})

describe('Anhang und Versand des Grundkontexts im Fenster (Ticket 58)', () => {
  it('Vorschau nur aus freigegebenen Abschnitten; Anhängen sendet keinen Auftrag', async () => {
    api.answer(contract.workContexts.attachSession, (request) => {
      links = [link({ attached: request.attached, origin: request.origin })]
      return { value: true }
    })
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
    links = [link()]
    const store = useWorkContextSessionsStore()
    await store.load()
    const start = vi.fn(async (_draft: NativeDraft) => {
      links = [link({ attached: undefined })]
      return { value: true }
    })
    await store.send(input(), start)
    expect(start.mock.calls[0]?.[0].workContext).toEqual({ id, revision: 3, digest: digestOf() })
    await store.send({ ...input(), commandId: 'c2' }, start)
    expect(start.mock.calls[1]?.[0].workContext).toBeUndefined()
  })

  it('eine neue Rechteabfrage in einem anderen Chat hält den angenommenen Auftrag nicht auf (122)', async () => {
    links = [link(), link({ session: 's2', contextId: other })]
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
      links[0] = link({ attached: undefined })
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
    links = [link()]
    api.answer(contract.workContexts.read, () => ({ value: context(4, 'Neu') }))
    api.answer(contract.workContexts.attachSession, (request) => {
      links = [link({ attached: request.attached })]
      return { value: true }
    })
    const store = useWorkContextSessionsStore()
    await store.load()
    expect(store.composer('s1')).toMatchObject({ relation: { kind: 'recheck' } })
    expect(store.blocks('s1')).toBe(true)
    expect(store.attachedFor('s1')).toBeUndefined()
    await store.recheck('s1')
    expect(store.attachedFor('s1')).toEqual({ id, revision: 4, digest: digestOf('Neu') })
    expect(store.blocks('s1')).toBe(false)
  })

  function revoke() {
    const revoked = { id: other, scope: 'session', use: 'target', session: 's1', instance: 'codex' } as const
    api.answer(contract.workContexts.access, () => ({
      value: { sections: rights, grants: [{ ...revoked, agent: 'codex', account: 'konto-a', created: 1, revoked: 2 }] }
    }))
  }

  it.each(['Liste', 'Rechtemeldung'])('eine späte Vorschau hebt keinen Widerruf auf · %s (122)', async (event) => {
    links = [link()]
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
    links = [link()]
    const store = useWorkContextSessionsStore()
    await store.load()
    const first = deferred<void>()
    const middle = deferred<void>()
    const access = { value: { sections: rights, grants: [] } }
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(() => {
      first.resolve()
      middle.resolve()
      vi.useRealTimers()
    })
    api.answer(contract.workContexts.attachSession, () => ({ value: true }))
    api.answer(contract.workContexts.access, () => first.promise.then(() => access))
    const choice = store.recheck('s1')
    api.answer(contract.workContexts.access, () => middle.promise.then(() => access))
    const older = store.load()
    await vi.advanceTimersByTimeAsync(0)
    first.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
    api.answer(contract.workContexts.access, () => access)
    await store.load()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.attachSession).toHaveBeenCalledOnce()
    expect(await choice).toBe(true)
    middle.resolve()
    await older
  })

  it('ein Widerruf sperrt den Versand, bis der Nutzer ohne Kontext weitergeht', async () => {
    links = [link()]
    revoke()
    api.answer(contract.workContexts.detachSession, () => {
      links = [link({ role: 'none', attached: undefined })]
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
  /** Wie der Bestand: Ein neues Ziel macht die übrigen früher zugeordnet, ein bekannter Startort bleibt. */
  function store() {
    api.answer(contract.workContexts.attachSession, (request) => {
      const known = links.find((one) => one.session === request.session && one.contextId === request.contextId)
      const rest = links
        .filter((one) => one !== known)
        .map((one) => (one.session === request.session ? { ...one, role: 'none' as const, attached: undefined } : one))
      const target = known
        ? { ...known, role: 'target' as const, attached: request.attached }
        : link({ contextId: request.contextId, origin: request.origin, attached: request.attached })
      links = [...rest, target]
      return { value: true }
    })
    api.answer(contract.workContexts.detachSession, (request) => {
      links = links.map((one) =>
        one.session === request.session ? { ...one, role: 'none' as const, attached: undefined } : one
      )
      return { value: true }
    })
    return useWorkContextSessionsStore()
  }
  const relationIn = (contextId: string) => {
    const found = links.find((one) => one.contextId === contextId)
    return found && relationOf(found, [], { revoked: false }).kind
  }

  it('in A gestartet, nach B gewechselt und entfernt: A „Hier gestartet“, B „Früher zugeordnet“', async () => {
    const sessions = store()
    await sessions.begin('s1', { kind: 'single', id, reason: 'checkout' })
    await sessions.retarget('s1', other)
    expect(vi.mocked(api.workContexts.attachSession).mock.calls.map(([request]) => request.origin)).toEqual([
      true,
      false
    ])
    expect(sessions.composer('s1')).toMatchObject({ kind: 'link', link: { contextId: other } })
    await sessions.detach('s1')
    expect(relationIn(id)).toBe('started-here')
    expect(relationIn(other)).toBe('earlier')
  })

  it('die Wahl bei Gleichstand in einer schon verknüpften Session setzt keinen neuen Startort', async () => {
    links = [link({ role: 'none', attached: undefined })]
    const sessions = store()
    await sessions.load()
    await sessions.choose('s1', other)
    expect(api.workContexts.attachSession).toHaveBeenCalledWith(expect.objectContaining({ origin: false }))
  })

  it('die Wahl bei Gleichstand einer neuen Session ist ihr Startort', async () => {
    const sessions = store()
    await sessions.choose('s1', other)
    expect(api.workContexts.attachSession).toHaveBeenCalledWith(expect.objectContaining({ origin: true }))
  })
})

describe('Listenbestätigung nach der Wahl eines Arbeitsstands (122)', () => {
  async function delayedChoice() {
    const store = useWorkContextSessionsStore()
    const scope = effectScope()
    const older = deferred<{ value: SessionLinks }>()
    const latest = deferred<{ value: SessionLinks }>()
    const oldRead = vi.fn(() => older.promise)
    const newRead = vi.fn(() => latest.promise)
    const choice = vi.fn()
    const releaseOlder = () => older.resolve({ value: { links: [], uses: [] } })
    const releaseLatest = () => latest.resolve({ value: { links, uses: [] } })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(async () => {
      scope.stop()
      releaseOlder()
      releaseLatest()
      try {
        await vi.advanceTimersByTimeAsync(0)
      } finally {
        vi.useRealTimers()
      }
    })

    api.answer(contract.workContexts.attachSession, (request) => {
      links = [link({ contextId: request.contextId, attached: request.attached, origin: request.origin })]
      return { value: true }
    })
    scope.run(() => store.follow())
    await vi.advanceTimersByTimeAsync(0)
    api.answer(contract.workContexts.sessions, oldRead)
    void store.choose('s1', id).then(choice)
    await vi.advanceTimersByTimeAsync(0)
    expect(oldRead).toHaveBeenCalledOnce()

    const replaceList = () => {
      api.answer(contract.workContexts.sessions, newRead)
      api.emit('workContexts.sessionsChanged', { at: 1 })
      expect(newRead).toHaveBeenCalledOnce()
    }
    return { store, choice, replaceList, releaseOlder, releaseLatest }
  }

  it.each([
    { order: 'ältere Antwort zuerst', olderFirst: true },
    { order: 'neueste Antwort zuerst', olderFirst: false }
  ])('die Wahl wartet auf die Bestätigung der neuesten Liste ($order)', async ({ olderFirst }) => {
    const { store, choice, replaceList, releaseOlder, releaseLatest } = await delayedChoice()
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
