import { describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { routeNative } from '@src/main/ipc/routes/native'
import { createWindowScopes } from '@src/main/page/window-scope'
import { createNativeSessions } from '@src/main/sessions'
import type { Page } from '@src/main/ports/page'
import type { WorkContextStore } from '@src/main/ports/work-context-store'
import { eventMethods } from '@src/main/work-contexts/events'
import { nativeEvent, type NativeEvent } from '@src/shared/sessions/native-session'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { routeHarness } from '@tests/support/route-harness'
import { page } from '../ipc/routes/native-harness'

const checkout = { kind: 'git', path: '/root', folder: 'f', anchor: 'g', anchorPath: '/root/.git' } as const
const session = { environment: '/root', cwd: '/root' }
const hash = 'a'.repeat(40)
const S1 = '6a1f0b52-35a1-4d5e-9a3b-2f4f0b0c1a09'

/** Ein Ordner mit Git, dessen Branch `main` auf `hash` zeigt. */
const gitFiles = {
  kind: async (path: string) => (path.replace(/\\/g, '/') === '/root/.git' ? ('directory' as const) : undefined),
  readText: async (path: string) =>
    ({ '/root/.git/HEAD': 'ref: refs/heads/main\n', '/root/.git/refs/heads/main': hash + '\n' })[
      path.replace(/\\/g, '/')
    ]
}

async function made(store: WorkContextStore, projectId: string, title: string) {
  const reply = await store.create(projectId, {
    operationId: crypto.randomUUID(),
    title,
    entries: [],
    provenance: { origin: 'user' },
    template: 'feature'
  })
  if (!('value' in reply)) throw new Error('nicht angelegt')
  return reply.value.id
}

async function seeded(sessionId = S1) {
  const store = memoryWorkContextStore()
  const bound = await store.bind(checkout)
  if (!('value' in bound) || bound.value.kind !== 'bound') throw new Error('nicht gebunden')
  const { projectId, checkoutId } = bound.value
  const a = await made(store, projectId, 'A')
  const b = await made(store, projectId, 'B')
  const link = { session: sessionId, instance: 'fake', account: 'local', origin: true }
  await store.attachSession(projectId, a, link)
  const events = eventMethods(store, gitFiles, async () => ({ projectId, checkoutId, facts: checkout }), Date.now)
  return { store, projectId, a, b, events, link }
}

const event = (fields: object): NativeEvent => v.parse(nativeEvent, { sessionId: S1, runId: 'r1', ...fields })
const failedTest = event({
  kind: 'tool',
  sequence: 4,
  tool: { actionId: 'a1', action: 'command', target: 'npm test', status: 'failed', exitCode: 1, provenance: 'observed' }
})

async function testsOf(store: WorkContextStore, projectId: string, id: string) {
  const read = await store.read(projectId, id)
  if (!('value' in read)) throw new Error('nicht lesbar')
  return read.value.entries.filter((entry) => entry.section === 'tests').map((entry) => entry.text)
}

describe('Erfassung technischer Ereignisse (Ticket 62)', () => {
  it('ordnet Meldungen eines Laufs nach einem Wechsel von A nach B weiter A zu, einmal', async () => {
    const { store, projectId, a, b, events, link } = await seeded()
    const changes = vi.fn()
    events.onFacts(changes)
    events.observe(
      session,
      event({ kind: 'started', sequence: 1, config: { model: 'm', effort: null, profile: 'read-only', cwd: '/root' } })
    )
    await events.settled()
    await store.attachSession(projectId, b, { ...link, origin: false })
    events.observe(session, failedTest)
    events.observe(session, failedTest)
    await events.settled()
    expect(await testsOf(store, projectId, a)).toEqual(['Tests · fehlgeschlagen · npm test'])
    expect(await testsOf(store, projectId, b)).toEqual([])
    expect(changes).toHaveBeenCalledOnce()
    expect(changes).toHaveBeenCalledWith({ id: a, revision: 2 })
  })

  it('übergeht gewöhnliche Antworten und Messwerte ohne Zugriff auf den Bestand', async () => {
    const { store, events } = await seeded()
    const record = vi.spyOn(store, 'recordFact')
    const note = vi.spyOn(store, 'noteRun')
    events.observe(session, event({ kind: 'text-delta', sequence: 2, text: 'Alle Tests bestanden.' }))
    events.observe(session, event({ kind: 'context-usage', sequence: 3, usage: null }))
    await events.settled()
    expect(record).not.toHaveBeenCalled()
    expect(note).not.toHaveBeenCalled()
  })

  it('hält Minimaps eigenen Commit mit Herkunft fest', async () => {
    const { store, projectId, a, events } = await seeded()
    events.observe(session, { kind: 'git-commit', sessionId: S1, hash })
    await events.settled()
    const facts = await store.facts(projectId, a)
    expect(facts).toMatchObject({ value: { facts: [{ kind: 'commit', subject: hash, source: 'minimap' }] } })
  })

  it('„Arbeitsstand aktualisieren“ erfasst den Commit an HEAD einmal für den gewählten Stand', async () => {
    const { store, projectId, b, events } = await seeded()
    expect(await events.refresh('/root', b)).toEqual({ value: { added: 1 } })
    expect(await events.refresh('/root', b)).toEqual({ value: { added: 0 } })
    const facts = await store.facts(projectId, b)
    expect(facts).toMatchObject({
      value: { facts: [{ kind: 'commit', source: 'git', subject: `${hash.slice(0, 12)} · main`, state: 'recorded' }] }
    })
  })

  it('prüft beim Sessionwechsel den bisherigen Stand mit derselben Regel', async () => {
    const { store, projectId, a, b, events, link } = await seeded()
    const reply = await events.switching('/root', S1, b, async () =>
      store.attachSession(projectId, b, { ...link, origin: false })
    )
    expect(reply).toEqual({ value: true })
    expect(await store.facts(projectId, a)).toMatchObject({ value: { facts: [{ kind: 'commit', source: 'git' }] } })
    expect(await store.facts(projectId, b)).toMatchObject({ value: { facts: [] } })
  })

  it('übernimmt Vorgemerktes erst bei der Rückkehr und meldet die neue Revision', async () => {
    const { store, projectId, a, events } = await seeded()
    await store.setState(projectId, a, 'pause')
    events.observe(session, failedTest)
    await events.settled()
    expect(await testsOf(store, projectId, a)).toEqual([])
    const changes = vi.fn()
    events.onFacts(changes)
    expect(await events.settleHeld('/root', a, 'take')).toMatchObject({ value: { state: 'active', revision: 2 } })
    expect(changes).toHaveBeenCalledWith({ id: a, revision: 2 })
    expect(await testsOf(store, projectId, a)).toHaveLength(1)
  })
})

describe('Mithören an einer nativen Session (Ticket 62)', () => {
  it('erfasst das Ende eines Laufs, ohne einen weiteren Modellauftrag zu starten', async () => {
    const provider = fakeNativeProvider('complete')
    const sessions = createNativeSessions(nativeAppData(), provider, fakeNativeFolders())
    const registry = { environmentOf: () => ({ name: 'A', path: absolutePath('/root') }) }
    const scopes = createWindowScopes(vi.fn())
    const { call } = routeHarness<Page>((router) => routeNative(router, sessions, registry, scopes.scopeOf))
    const a = page(1)
    const opened = await call(native.open, 'fake', a)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const { store, projectId, a: target, events } = await seeded(sessionId)
    sessions.observe((entry, happening) => events.observe(entry, happening))
    const start = vi.spyOn(provider, 'start')
    const draft = {
      sessionId,
      commandId: 'one',
      options: { model: 'm', effort: null, profile: 'read-only' as const },
      references: [],
      prompt: 'Los'
    }
    expect(await call(native.start, draft, a)).toMatchObject({ value: {} })
    await events.settled()
    expect(start).toHaveBeenCalledOnce()
    const facts = await store.facts(projectId, target)
    expect(facts).toMatchObject({ value: { facts: [{ kind: 'run', outcome: 'completed', session: sessionId }] } })
  })
})
