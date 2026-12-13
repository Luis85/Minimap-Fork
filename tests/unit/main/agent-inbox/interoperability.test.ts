import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, realpath, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import * as v from 'valibot'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { inboxSnapshotSchema } from '@src/shared/agent-inbox/model'
import { isRecord } from '@src/shared/util/as-object'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost, newInboxIdentity } from '@src/main/adapters/app-data/inbox-host'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import {
  createInboxCoordinator,
  createInboxThreadWriter,
  createInboxClaims,
  createInboxAccess,
  createInboxMcp,
  createManagedInbox,
  createInboxDispatch,
  postFromInbox
} from '@src/main/agent-inbox'
import { createInboxScanner } from '@src/main/agent-inbox/scan'
import { loadDeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import type { InboxConnection } from '@src/main/ports/inbox-host'
import { fixtureRuntime } from './delivery-fixture'

const builder = 'agent:builder',
  reviewer = 'agent:reviewer',
  owner = 'human:owner'
function item(result: unknown) {
  if (!isRecord(result) || !isRecord(result['value'])) throw new Error('Bestätigung fehlt ' + JSON.stringify(result))
  return result['value']
}

async function setup(root: AbsolutePath) {
  const file = (...names: string[]) => absolutePath(join(root, 'Daten', ...names))
  const profiles = join(root, '.minimap', 'agents')
  await mkdir(profiles, { recursive: true })
  for (const [name, provider, activation, target] of [
    ['builder', 'mailbox', 'mailbox', reviewer],
    ['reviewer', 'claude-code', 'addressed', builder + ', agent:tester'],
    ['tester', 'mailbox', 'mailbox', reviewer]
  ] as const) {
    const text = [
      '---',
      'schema_version: 2',
      'id: ' + name,
      'name: ' + name,
      'provider: ' + provider,
      'activation: ' + activation,
      'allowed_targets: [human:owner, ' + target + ']',
      'capability_profile: read-only',
      '---',
      'Testrolle'
    ].join('\n')
    await writeFile(join(profiles, name + '.md'), text)
  }
  const host = inboxHost(file)
  const writer = createInboxThreadWriter(files)
  const coordinator = createInboxCoordinator({
    host,
    desktop: true,
    files,
    // Das temporäre Projekt hat kein Git. Der Zustand der übergeordneten
    // Ordner des Rechners spielt in diesen Postfachfällen keine Rolle.
    gitFiles: { kind: async () => undefined, readText: async () => undefined },
    writer,
    listWorktrees: async () => ({ reason: 'missing' })
  })
  const claims = createInboxClaims(coordinator)
  const data = createAppData(file)
  const access = createInboxAccess(data, coordinator)
  const binding = await coordinator.resolve(root)
  if ('reason' in binding) throw new Error(binding.reason)
  const roles = await access.roles.review(files, root, binding.value.id, () => true)
  if ('reason' in roles) throw new Error(roles.reason)
  for (const { after, token } of roles.value)
    expect(
      await access.roles.review(files, root, binding.value.id, () => true, {
        id: after.profile.id,
        token,
        includeOpen: true
      })
    ).toHaveProperty('value')
  const parts = { coordinator, claims, access, files, data }
  const managed = createManagedInbox({ ...parts, issue: host.issueTurn!, lease: async (_, work) => work() })
  const dispatch = createInboxDispatch(coordinator, claims, access, files)
  coordinator.onCommand(createInboxMcp({ ...parts, managed, desktop: true }).handle)
  const scan = createInboxScanner(files, root)
  async function inventory() {
    const content = await scan()
    const threads = content.threads.map((t) => ({ ...t, messages: t.messages.map((m) => ({ ...m, isNew: true })) }))
    return v.parse(inboxSnapshotSchema, { ...content, threads, baseline: 1, revision: 1, checkout: null })
  }
  async function publish(to: string[], body: string, threadId?: string, continuation?: 'all' | 'first' | 'none') {
    const snapshot = await inventory()
    const message = {
      to,
      body,
      kind: 'assignment' as const,
      references: [],
      expectsResponse: to.length === 1,
      continuation,
      idempotencyKey: randomUUID()
    }
    const command = threadId
      ? { ...message, threadId }
      : { ...message, title: 'Zusammenarbeit', mode: 'addressed' as const }
    const result = await postFromInbox({ context: root, snapshot, coordinator, writer, live: () => true }, command)
    if ('reason' in result) throw new Error(result.reason)
    return result.id
  }
  const connections: InboxConnection[] = []
  const identity = newInboxIdentity()
  async function connect(key = identity) {
    const result = await coordinator.connect(root, key)
    if ('reason' in result) throw new Error(result.reason)
    const connection = result.value
    connections.push(connection)
    return (name: string, args: unknown = {}) => connection.request({ name, arguments: args })
  }
  const call = await connect()
  const request = {
    name: 'Build',
    agent_id: 'builder',
    rights: ['read', 'send', 'activate', 'claim', 'continue'],
    targets: [reviewer, owner],
    idempotency_key: 'zugang'
  }
  expect(await call('register_agent', request)).toMatchObject({ value: { state: 'pending' } })
  const list = await access.review(root, () => true)
  if ('reason' in list) throw new Error(list.reason)
  const generation = list.value.grants[0]!.generation
  expect(await access.review(root, () => true, { kind: 'always', generation })).toHaveProperty('value')

  async function letter(body: string) {
    const rows = item(await call('list_messages'))['items']
    if (!Array.isArray(rows)) throw new Error('Kein Postfach')
    const hit = rows.find((row) => isRecord(row) && row['body'] === body)
    if (!isRecord(hit)) throw new Error('Nachricht fehlt')
    return hit
  }
  async function tester() {
    const send = await connect(newInboxIdentity())
    expect(await send('register_agent', { ...request, name: 'Test', agent_id: 'tester' })).toMatchObject({
      value: { state: 'pending' }
    })
    const review = await access.review(root, () => true)
    if ('reason' in review) throw new Error(review.reason)
    const current = review.value.grants.find((row) => row.requested.actor === 'agent:tester')!
    expect(await access.review(root, () => true, { kind: 'always', generation: current.generation })).toHaveProperty(
      'value'
    )
    return send
  }
  let engine: DeliveryEngine | undefined
  const starts: string[] = []
  async function observe(multiple = false) {
    if (!engine) {
      const journal = await loadDeliveryJournal(coordinator.openDelivery, root)
      if ('reason' in journal) throw new Error(journal.reason)
      const runtime = fixtureRuntime({
        async *startTurn(input) {
          starts.push(input.runId)
          if (starts.length === 1 && multiple)
            yield {
              kind: 'result',
              decision: { kind: 'delegate', targets: [builder, 'agent:tester'], body: 'Parallel prüfen' }
            }
          else if (starts.length === 1)
            yield { kind: 'result', decision: { kind: 'delegate', target: builder, body: 'Artefakt bauen' } }
          else yield { kind: 'result', decision: { kind: 'reply', body: 'Ergebnis geprüft' } }
        }
      })
      engine = new DeliveryEngine(root, journal, { ...runtime, dispatch, managed, now: Date.now }, () => {})
      await engine.initialize()
      engine.resume()
    }
    await engine.observe(await inventory())
    return engine
  }

  return {
    inventory,
    tester,
    observe,
    starts,
    publish,
    claims,
    coordinator,
    call,
    letter,
    connect,
    disconnect: () => connections.at(-1)?.close(),
    async close() {
      for (const connection of connections) connection.close()
      await engine?.close()
      await coordinator.dispose()
    }
  }
}

describe('Windows-Matrix der Inbox-Wege mit isoliertem Profil', { timeout: 120000 }, () => {
  let root: AbsolutePath
  let app: Awaited<ReturnType<typeof setup>>
  beforeEach(async () => {
    root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'inbox-interop-'))))
    app = await setup(root)
  }, 30000)
  afterEach(async () => {
    await app?.close()
    await rm(root, { recursive: true, force: true })
  }, 30000)

  it('zeigt direkte Markdown-Dateien im Postfach und trennt sie von bestätigten Publikationen', async () => {
    const thread = await app.publish([reviewer, builder], 'Einrichtung')
    const folder = join(root, '.minimap', 'chats', thread)
    const source = (await readdir(folder)).find((file) => file !== 'thread.md')!
    const text = await readFile(join(folder, source), 'utf8')
    const id = randomUUID()
    const direct = text.replaceAll(source.slice(0, -3), id).replace('Einrichtung', 'Direkte Nachricht')
    await writeFile(join(folder, id + '.md'), direct)
    expect(await app.letter('Direkte Nachricht')).toMatchObject({ message_id: id, state: 'passive', origin: 'local' })
    expect(await app.letter('Einrichtung')).toMatchObject({ origin: 'verified' })
    await writeFile(join(folder, source), text.replace('Einrichtung', 'Geänderter Inhalt'))
    expect(await app.letter('Geänderter Inhalt')).toMatchObject({ origin: 'unknown' })
    expect(await app.claims.list(root, builder)).toEqual({ value: [] })
    expect(app.starts).toHaveLength(0)
  })

  it('liefert vom Menschen an das Postfach und nimmt denselben Anspruch nach Verbindungsverlust wieder auf', async () => {
    await app.publish([builder], 'Bitte melden')
    const request = await app.letter('Bitte melden')
    const delivery_id = request['delivery_id']
    const reserve = { delivery_id, expected_revision: request['revision'], idempotency_key: 'reservieren' }
    const claim = item(await app.call('claim_delivery', reserve))
    app.disconnect()
    const next = await app.connect()
    expect(item(await next('claim_delivery', reserve))).toEqual(claim)
    const receipt = { delivery_id, claim_id: claim['claim_id'], phase: 'started', idempotency_key: 'beginn' }
    expect(item(await next('acknowledge', receipt))).toMatchObject({ state: 'running' })
    app.disconnect()
    const finish = await app.connect()
    expect(item(await finish('acknowledge', receipt))).toMatchObject({ state: 'running' })
    const result = {
      parent_id: request['message_id'],
      claim_id: claim['claim_id'],
      body: 'Gemeldet',
      idempotency_key: 'ergebnis'
    }
    const answer = item(await finish('reply', result))
    expect(item(await finish('reply', result))).toEqual(answer)
    const done = { ...receipt, phase: 'completed', result_id: answer['message_id'], idempotency_key: 'abschluss' }
    expect(item(await finish('acknowledge', done))).toMatchObject({ state: 'completed' })
    expect((await app.inventory()).threads[0]!.messages.map((m) => m.body)).toEqual(['Bitte melden', 'Gemeldet'])
    expect(app.starts).toHaveLength(0)
  })

  it.each(['first', 'all', 'none'] as const)(
    'delegiert an zwei Postfächer und setzt höchstens einmal fort (%s)',
    async (condition) => {
      const tester = await app.tester()
      const thread = await app.publish([reviewer, builder, 'agent:tester'], 'Start')
      const assignment = await app.publish([reviewer], 'Delegieren', thread, condition)
      const engine = await app.observe(true)
      await vi.waitFor(
        () =>
          expect(engine.snapshot().deliveries.find((row) => row.messageId === assignment)?.status).toBe('completed'),
        { timeout: 30000 }
      )
      // Beide Postfächer lesen denselben veröffentlichten Auftrag. Erst dann
      // beginnen die Antworten, damit ihre Reihenfolge für die Fortsetzung feststeht.
      const assigned = async (call: typeof app.call) => {
        const list = item(await call('list_messages'))['items']
        if (!Array.isArray(list)) throw new Error('Zustellung fehlt')
        const task = list.find((row) => isRecord(row) && row['body'] === 'Parallel prüfen')
        if (!isRecord(task)) throw new Error('Auftrag fehlt')
        return task
      }
      const [buildTask, testTask] = await Promise.all([assigned(app.call), assigned(tester)])
      expect(buildTask['message_id']).toBe(testTask['message_id'])
      expect(buildTask['delivery_id']).not.toBe(testTask['delivery_id'])
      const done = async (call: typeof app.call, task: typeof buildTask, name: string) => {
        const delivery_id = task['delivery_id']
        const claim = item(
          await call('claim_delivery', { delivery_id, expected_revision: task['revision'], idempotency_key: 'nehmen' })
        )
        const common = { delivery_id, claim_id: claim['claim_id'] }
        item(await call('acknowledge', { ...common, idempotency_key: 'beginn', phase: 'started' }))
        const reply = item(
          await call('reply', {
            claim_id: common.claim_id,
            parent_id: task['message_id'],
            body: name,
            idempotency_key: 'ergebnis'
          })
        )
        const end = { ...common, idempotency_key: 'ende', phase: 'completed', result_id: reply['message_id'] }
        const receipt = item(await call('acknowledge', end))
        expect(receipt).toHaveProperty('state', 'completed')
        expect(item(await call('acknowledge', end))).toEqual(receipt)
        await app.observe()
      }
      await done(app.call, buildTask, 'Build')
      if (condition === 'first') await vi.waitFor(() => expect(app.starts).toHaveLength(2), { timeout: 10000 })
      else expect(app.starts).toHaveLength(1)
      await done(tester, testTask, 'Test')
      if (condition !== 'none') await vi.waitFor(() => expect(app.starts).toHaveLength(2), { timeout: 10000 })
      await app.observe()
      expect(app.starts).toHaveLength(condition === 'none' ? 1 : 2)
    }
  )

  it.each([false, true])(
    'führt eine verwaltete Übergabe über das externe Postfach an den Prüfer zurück (Fortsetzung %s)',
    async (continuation) => {
      const thread = await app.publish([reviewer, builder], 'Start')
      const assignment = await app.publish([reviewer], 'Delegieren', thread, continuation ? 'all' : undefined)
      const engine = await app.observe()
      const state = (messageId: unknown) => engine.snapshot().deliveries.find((d) => d.messageId === messageId)
      await vi.waitFor(() => expect(state(assignment)?.status).toBe('completed'), { timeout: 30000 })
      const task = await app.letter('Artefakt bauen')
      expect(task['origin']).toBe('managed')
      if (continuation) {
        expect(task['continuation']).toBe('all')
        expect(await engine.manage({ action: 'pause', correlationId: assignment })).toEqual({ ok: true })
        await engine.refresh()
        expect(app.starts).toHaveLength(1)
        expect(engine.runningCount()).toBe(0)
      }
      const delivery_id = task['delivery_id']
      const claim = item(
        await app.call('claim_delivery', {
          delivery_id,
          expected_revision: task['revision'],
          idempotency_key: 'nehmen'
        })
      )
      const common = { delivery_id, claim_id: claim['claim_id'] }
      item(await app.call('acknowledge', { ...common, idempotency_key: 'beginn', phase: 'started' }))
      const response = item(
        await app.call('reply', {
          claim_id: claim['claim_id'],
          parent_id: task['message_id'],
          body: 'Artefakt bereit',
          expects_response: !continuation,
          idempotency_key: 'zuruck'
        })
      )
      item(
        await app.call('acknowledge', {
          ...common,
          result_id: response['message_id'],
          idempotency_key: 'ende',
          phase: 'completed'
        })
      )
      await app.observe()
      const reply = state(response['message_id'])
      if (continuation) {
        expect(reply?.status).toBe('queued')
        expect(app.starts).toHaveLength(1)
        expect(await engine.manage({ action: 'resume', correlationId: assignment })).toEqual({ ok: true })
      }
      if (reply?.status === 'awaiting_approval') await engine.control({ id: reply.id, action: 'run' })
      await vi.waitFor(() => expect(state(response['message_id'])?.status).toBe('completed'), { timeout: 30000 })
      await app.observe()
      expect(await app.letter('Ergebnis geprüft')).toMatchObject({ reply_to: response['message_id'] })
      expect(new Set(app.starts).size).toBe(2)
      expect(app.starts).toHaveLength(2)
    }
  )
})
