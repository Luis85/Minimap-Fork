/** Antworten und Zeitsteuerung für Verknüpfungen, Vorschauen und überholte Sessionlisten. */
import { expect, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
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

const permitted = () => ({ value: { sections: rights, grants: [] } })

export { id, other, context, rights, digestOf, link, input, permitted }

/** Jede Antwort sieht die Liste zum Zeitpunkt des Abrufs. */
export function sessionReplies(api: FakeApi, list: { links: SessionLink[] }) {
  api.answer(contract.workContexts.sessions, () => ({ value: { links: list.links, uses: [] } }))
  api.answer(contract.workContexts.read, () => ({ value: context(3) }))
  api.answer(contract.workContexts.structure, () => ({ value: layouts }))
  api.answer(contract.workContexts.access, permitted)

  function acceptChoice(writing?: Promise<void>) {
    api.answer(contract.workContexts.attachSession, async ({ contextId, attached, origin }) => {
      if (writing) await writing
      list.links = [link({ contextId, attached, origin })]
      return { value: true }
    })
  }

  /** Wie der Bestand: Ein neues Ziel macht die übrigen früher zugeordnet, ein bekannter Startort bleibt. */
  function withTargetChanges(beforeAttach?: (contextId: string) => Promise<void> | undefined) {
    api.answer(contract.workContexts.attachSession, async (request) => {
      await beforeAttach?.(request.contextId)
      const known = list.links.find((one) => one.session === request.session && one.contextId === request.contextId)
      const rest = list.links
        .filter((one) => one !== known)
        .map((one) => (one.session === request.session ? { ...one, role: 'none' as const, attached: undefined } : one))
      const target = known
        ? { ...known, role: 'target' as const, attached: request.attached }
        : link({ contextId: request.contextId, origin: request.origin, attached: request.attached })
      list.links = [...rest, target]
      return { value: true }
    })
    api.answer(contract.workContexts.detachSession, (request) => {
      list.links = list.links.map((one) =>
        one.session === request.session ? { ...one, role: 'none' as const, attached: undefined } : one
      )
      return { value: true }
    })
    return useWorkContextSessionsStore()
  }
  const relationIn = (contextId: string) => {
    const found = list.links.find((one) => one.contextId === contextId)
    return found && relationOf(found, [], { revoked: false }).kind
  }

  async function delayedChoice({ target = id, tie = false } = {}, writing?: Promise<void>) {
    const store = useWorkContextSessionsStore()
    const scope = effectScope()
    const older = deferred<{ value: SessionLinks }>()
    const latest = deferred<{ value: SessionLinks }>()
    const oldRead = vi.fn(() => older.promise)
    const newRead = vi.fn(() => latest.promise)
    const choice = vi.fn()
    const releaseOlder = () => older.resolve({ value: { links: [], uses: [] } })
    const releaseLatest = () => latest.resolve({ value: { links: list.links, uses: [] } })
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

    acceptChoice(writing)
    scope.run(() => store.follow())
    await vi.advanceTimersByTimeAsync(0)
    const previous = store.composer('s1')
    if (tie) await store.begin('s1', { kind: 'tie', ids: [id, other], reason: 'checkout' })
    api.answer(contract.workContexts.sessions, oldRead)
    void store.choose('s1', target).then(choice)
    await vi.advanceTimersByTimeAsync(0)
    if (!writing) expect(oldRead).toHaveBeenCalledOnce()

    const replaceList = () => {
      api.answer(contract.workContexts.sessions, newRead)
      api.emit('workContexts.sessionsChanged', { at: 1 })
      expect(newRead).toHaveBeenCalledOnce()
    }
    return { store, previous, choice, replaceList, releaseOlder, releaseLatest, oldRead }
  }

  return { acceptChoice, delayedChoice, withTargetChanges, relationIn }
}
