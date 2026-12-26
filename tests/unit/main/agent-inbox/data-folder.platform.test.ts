/**
 * Alle Werkzeuge des Servers „inbox“ und Minimaps Datenordner (agenten-zugriff/65): Ihr Koordinator bekommt nur Dateien,
 * für die er außerhalb liegt. Ein Ablauf ruft jedes Werkzeug einmal; er läuft durch die gemeinsame Probe, mit der
 * Umgebung im Datenordner. Der Regeltest der Einträge verweist hierher.
 */
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost, newInboxIdentity } from '@src/main/adapters/app-data/inbox-host'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import {
  createInboxAccess,
  createInboxClaims,
  createInboxCoordinator,
  createInboxMcp,
  createInboxThreadWriter,
  inboxMcpTools
} from '@src/main/agent-inbox'
import { agentView } from '@src/main/ports/data-folder'
import { absolutePath } from '@src/shared/brands'
import { asObject } from '@src/shared/util/as-object'
import { dataFolderWorld, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '@tests/files/data-folder-world'
import { probe } from '@tests/files/data-folder-probe'
import { humanAssignment } from './mcp-fixture'

const profile = (id: string, target: string) =>
  [
    ...['---', 'schema_version: 2', `id: ${id}`, `name: ${SECRET_NAME}`, 'provider: mailbox', 'activation: mailbox'],
    ...['capabilities: [review]', 'capability_profile: read-only', `allowed_targets: [human:owner, agent:${target}]`],
    ...['---', SECRET_TEXT]
  ].join('\n')
const stored = {
  '.minimap/agents/builder.md': profile('builder', 'reviewer'),
  '.minimap/agents/reviewer.md': profile('reviewer', 'builder')
}
const RIGHTS = ['read', 'send', 'create', 'delegate', 'activate', 'claim', 'continue']

const valueOf = (answer: unknown) => asObject(asObject(answer)['value'])
const firstOf = (answer: unknown) => {
  const { items } = valueOf(answer)
  return asObject(Array.isArray(items) ? items[0] : undefined)
}
/** Eine Kennung aus einer Antwort; fehlt sie, eine, die es nicht gibt: Das Werkzeug läuft trotzdem. */
const idOf = (value: Record<string, unknown>, key: string) => String(value[key] ?? crypto.randomUUID())

/** Der Koordinator eines Agenten samt Zugängen; `answers` hält je Werkzeug die letzte Antwort. */
function inbox({ root, environment, files: given }: DataFolderWorld) {
  const files = agentView(given)
  const file = (...parts: string[]) => absolutePath(join(root, 'anderswo', 'profil', ...parts))
  const coordinator = createInboxCoordinator({
    host: inboxHost(file),
    desktop: true,
    files,
    gitFiles: { kind: async () => undefined, readText: async () => undefined },
    listWorktrees: async () => ({ value: '' }),
    writer: createInboxThreadWriter(files)
  })
  const data = jsonInbox(createAppData(file))
  const access = createInboxAccess(data, coordinator)
  const watcher = { watch: vi.fn(() => ({ close: () => {} })) }
  const claims = createInboxClaims(coordinator)
  coordinator.onCommand(createInboxMcp({ coordinator, access, claims, files, data, watcher }).handle)
  const answers = new Map<string, unknown>()
  const links: { close(): void }[] = []
  return {
    coordinator,
    answers,
    /** Ein Zugang; ruft ein Werkzeug und merkt sich die Antwort. */
    async connected() {
      const link = await coordinator.connect(environment, newInboxIdentity())
      if ('reason' in link) return async (name: string) => void answers.set(name, link)
      links.push(link.value)
      return async (name: string, args: object = {}) => {
        const answer = await link.value.request({ name, arguments: args })
        answers.set(name, answer)
        return answer
      }
    },
    /** Der Mensch erlaubt jede offene Anfrage. */
    async allowAll(): Promise<void> {
      for (;;) {
        const review = await access.review(environment, () => true)
        const open = 'reason' in review ? undefined : review.value.grants.find(({ state }) => state === 'pending')
        if (!open) return
        await access.review(environment, () => true, { kind: 'always', generation: open.generation })
      }
    },
    async dispose(): Promise<void> {
      for (const link of links) link.close()
      await coordinator.dispose()
    }
  }
}

type Call = Awaited<ReturnType<ReturnType<typeof inbox>['connected']>>

const registration = (id: string, target: string) => ({
  ...{ agent_id: id, name: id, idempotency_key: 'anmelden', rights: RIGHTS },
  targets: [`agent:${target}`, 'human:owner']
})

/** Die Werkzeuge für Nachrichten, Fragen und Aufträge. */
async function correspond(builder: Call, reviewer: Call): Promise<void> {
  const to = ['agent:reviewer']
  const sent = valueOf(
    await builder('send_message', { idempotency_key: 'eins', title: 'T', body: 'B', kind: 'question', to })
  )
  const parent_id = idOf(sent, 'message_id')
  await reviewer('reply', { idempotency_key: 'zwei', parent_id, body: 'Ja' })
  await builder('wait_for_reply', { parent_id, timeout_ms: 1000 })
  await builder('list_threads')
  await builder('read_thread', { thread_id: idOf(sent, 'thread_id') })
  await builder('delivery_status', { message_id: parent_id })
  await builder('ask_human', {
    ...{ idempotency_key: 'drei', question: 'Q', reason: 'R', impact: 'I', options: ['A', 'B'] }
  })
  await builder('delegate', {
    ...{ idempotency_key: 'vier', title: 'D', to, goal: 'G', source: 'S', next_step: 'N' },
    ...{ decisions: [], artifacts: [], open_questions: [] }
  })
}

/** Die Werkzeuge für eine Zustellung: finden, beanspruchen, bestätigen. */
async function deliver(builder: Call): Promise<void> {
  const item = firstOf(await builder('list_messages', { state: 'queued' }))
  const delivery_id = idOf(item, 'delivery_id')
  const claim = valueOf(
    await builder('claim_delivery', {
      ...{ idempotency_key: 'fünf', delivery_id },
      expected_revision: Number(item['revision'] ?? 1)
    })
  )
  const claim_id = idOf(claim, 'claim_id')
  await builder('acknowledge', { idempotency_key: 'sechs', delivery_id, claim_id, phase: 'started' })
}

/** Ruft jedes Werkzeug einmal; ergibt je Werkzeug die Antwort. */
async function script(world: DataFolderWorld): Promise<Map<string, unknown>> {
  const { coordinator, answers, connected, allowAll, dispose } = inbox(world)
  try {
    const [builder, reviewer] = [await connected(), await connected()]
    await builder('register_agent', registration('builder', 'reviewer'))
    await reviewer('register_agent', registration('reviewer', 'builder'))
    await allowAll()
    await builder('get_inbox_info')
    await builder('list_agents')
    await correspond(builder, reviewer)
    await humanAssignment(coordinator, world.environment, 'agent:builder').catch(() => undefined)
    await deliver(builder)
  } finally {
    await dispose()
  }
  return answers
}

it('der Ablauf ruft jedes Werkzeug, und an gewöhnlichen Dateien gelingt es', { timeout: 60_000 }, async () => {
  const world = await dataFolderWorld('inside', stored, { open: true })
  try {
    const answers = await script(world)
    expect([...answers.keys()].sort()).toEqual(inboxMcpTools.map(({ name }) => name).sort())
    for (const [name, answer] of answers) expect(answer, name).toHaveProperty('value')
  } finally {
    await world.dispose()
  }
})

it('besteht mit der Umgebung im Datenordner die gemeinsame Probe', { timeout: 60_000 }, async () => {
  expect(
    await probe({
      stored,
      callers: ['recipient'],
      // Ein Verweis im Weg zu `.minimap` ist für die Inbox schon selbst ein Grund.
      situations: ['inside'],
      call: async (world) => [...(await script(world))]
    })
  ).toEqual([])
})
