/** E89: Ein git pull kann auch während einer schon beschlossenen Wirkung ankommen. */
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { readActivation, revisionOf } from '@src/main/agents'
import type { AgentDefinition } from '@src/shared/agents/model'
import { shippedAgent } from '@src/shared/agents/shipped'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const own = entryPath('.minimap/agents/helper/profile.md')
const profile = readFileSync('fixtures/agents/project/profile.md', 'utf8')

async function project() {
  const files = memoryFiles({ [own]: profile })
  const preview = await readActivation(files, ROOT, 'helper')
  if (!preview) throw Error('Profil fehlt')
  const validate = vi.fn(
    async (_root: string, agent: AgentDefinition) =>
      (await readActivation(files, ROOT, agent.id))?.revision === revisionOf(files, agent)
  )
  const bench = agentBench({ files, agents: [preview.definition], activation: { validate } })
  bench.state.activation = preview.revision
  bench.runtime.environmentOpened(ROOT)
  return bench
}

/** Nur Promises, keine Zeitgeber. */
async function settle() {
  for (let i = 0; i < 1200; i++) await Promise.resolve()
}

it('prüft vor dem Lesen auch ohne vorherige Übersicht und wacht erst mit der neuen Freigabe auf', async () => {
  const bench = await project()
  await settle()
  bench.chats.open.mockClear()
  await bench.files.writeText(ROOT, own, profile + 'Neu', 'any')
  bench.write('m1')
  await settle()
  expect(bench.chats.open).not.toHaveBeenCalled()
  expect(bench.turns).toEqual([])
  const next = await readActivation(bench.files, ROOT, 'helper')
  if (!next) throw Error('Profil fehlt')
  bench.state.agents = [next.definition]
  bench.runtime.messageReceived(ROOT)
  await settle()
  expect(bench.turns).toEqual([])
  bench.state.activation = next.revision
  bench.runtime.messageReceived(ROOT)
  await settle()
  expect(bench.turns).toHaveLength(1)
  expect(bench.read.mock.calls[0]?.[3]).toBe(next.revision)
  expect(bench.access.mock.calls[0]?.[0].agentRevision).toBe(next.revision)
  bench.runtime.dispose()
})

it('zieht den Beginn zurück, wenn sich das Profil nach dem Schreiben von sent ändert', async () => {
  const bench = await project()
  let changed = false
  bench.chats.paused.mockImplementation(async () => {
    if (!changed && bench.journal()[0]?.lines.at(-1)?.includes('"kind":"sent"')) {
      changed = true
      await bench.files.writeText(ROOT, own, profile + 'Neu', 'any')
    }
    return () => false
  })
  bench.write('m1')
  await settle()
  expect(changed).toBe(true)
  expect(bench.turns).toEqual([])
  expect(bench.runtime.running()).toBe(0)
  bench.runtime.dispose()
})

it('prüft die Aktivierung auch vor einer Ersatzsession, wenn der Anbieter die alte nicht kennt', async () => {
  const bench = await project()
  bench.write('m1')
  await settle()
  bench.turns[0]!.finish(answer('Eins'))
  await settle()
  bench.write('m2')
  await settle()
  expect(bench.turns[1]!.input.session.kind).toBe('resume')
  await bench.files.writeText(ROOT, own, profile + 'Neu', 'any')
  bench.turns[1]!.finish({ kind: 'failure', reason: 'session-not-found' })
  await settle()
  expect(bench.turns).toHaveLength(2)
  bench.runtime.dispose()
})

it('verwendet den Zugriff am Stamm weder in einer fremden Umgebung noch für deren Nachrichten', async () => {
  const bench = await project()
  const other = absolutePath('/projects/tree')
  bench.runtime.environmentOpened(other)
  bench.write('m1', 'Andere Umgebung', 'c1', other)
  await settle()
  expect(bench.turns).toEqual([])
  expect(bench.read).not.toHaveBeenCalled()
  bench.runtime.dispose()
})

it('trennt Instanz, Journal und Session beim Wechsel zwischen mitgeliefertem Agenten und Projektprofil', async () => {
  let definition = shippedAgent
  const journalName = vi.fn(async (_root: string, _id: string, origin: AgentDefinition['origin']) => origin)
  const bench = agentBench({
    activation: { definitions: async () => [definition], journalName, validate: async () => true }
  })
  bench.state.hidesAnswered = true
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  await settle()
  bench.turns[0]!.finish(answer('Eins'))
  await settle()
  definition = { ...shippedAgent, origin: 'project', profile }
  bench.state.activation = revisionOf(bench.files, definition)
  bench.write('m2')
  await settle()
  expect(journalName.mock.calls.map((call) => call[2])).toEqual(['shipped', 'project'])
  expect(bench.turns[1]!.input.session.kind).toBe('new')
  expect(bench.chats.rootOf).toHaveBeenCalledWith(ROOT, 'assistant', 'project')
  bench.runtime.dispose()
})

it('meldet den Stand ruhender und ungültiger Profile nur für Projektagenten', async () => {
  const files = memoryFiles({ [own]: profile, '.minimap/agents/invalid.md': 'defekt' })
  const activationStatus = vi.fn((_root: string, _id: string, definition?: AgentDefinition) => ({
    state: 'inactive' as const,
    effective: 'view' as const,
    canActivate: !!definition,
    canRevoke: false
  }))
  const bench = agentBench({ files, activation: { activationStatus } })
  bench.runtime.environmentOpened(ROOT)
  const rows = await bench.runtime.overview(ROOT)
  expect(rows[0]).not.toHaveProperty('activation')
  expect(rows).toMatchObject([
    { id: 'assistant' },
    { id: 'helper', activation: { canActivate: true } },
    { id: 'invalid', activation: { canActivate: false } }
  ])
  bench.runtime.dispose()
})

it.each([false, true])(
  'entscheidet nach Wechsel des Baums über unbegonnene Gedanken neu, Neustart %s',
  async (restart) => {
    const bench = await project()
    const nextTree = entryPath('.minimap/agents/helper/tree.json')
    const direct = {
      type: 'sequence',
      children: [
        { type: 'fact', predicate: 'message-unanswered' },
        { type: 'reply', id: 'direct', template: 'offer' }
      ]
    }
    let changed = false
    bench.chats.paused.mockImplementation(async () => {
      if (!changed && bench.journal()[0]?.lines.at(-1)?.includes('"kind":"sent"')) {
        changed = true
        await bench.files.writeText(ROOT, nextTree, JSON.stringify(direct), 'any')
      }
      return () => false
    })
    bench.write('m1')
    await settle()
    expect(changed).toBe(true)
    expect(bench.turns).toEqual([])
    const next = await readActivation(bench.files, ROOT, 'helper')
    if (!next) throw Error('Profil fehlt')
    bench.state.agents = [next.definition]
    bench.state.activation = next.revision
    if (restart) {
      bench.runtime.dispose()
      bench.restart().environmentOpened(ROOT)
    }
    bench.runtime.messageReceived(ROOT)
    bench.runtime.messageReceived(ROOT)
    await settle()
    expect(bench.turns).toEqual([])
    expect(bench.replies.map(({ message }) => message)).toEqual(['m1'])
    bench.runtime.dispose()
  }
)

it.each([false, true])('holt beendete Gedanken ohne neue Nachricht genau einmal nach, Neustart %s', async (restart) => {
  const bench = await project()
  bench.write('m1')
  await settle()
  const active = bench.state.activation
  bench.state.activation = undefined
  bench.turns[0]!.finish(answer('Spät'))
  await settle()
  expect(bench.replies).toEqual([])
  bench.state.activation = active
  if (restart) {
    bench.runtime.dispose()
    bench.restart().environmentOpened(ROOT)
  }
  bench.runtime.messageReceived(ROOT)
  bench.runtime.messageReceived(ROOT)
  await settle()
  expect(bench.turns).toHaveLength(1)
  expect(bench.replies.map(({ text }) => text)).toEqual(['Spät'])
  bench.runtime.dispose()
})

it('bindet die Freigabe zur Veröffentlichung an die entscheidende Revision', async () => {
  const bench = await project()
  bench.write('m1')
  await settle()
  bench.turns[0]!.finish(answer('Fertig'))
  await settle()
  const live = bench.chats.reply.mock.calls[0]?.[3]
  expect(await live?.()).toBe(true)
  await bench.files.writeText(ROOT, own, profile + 'Neu', 'any')
  expect(await live?.()).toBe(false)
  bench.runtime.dispose()
})

it('verwirft eine beim Entzug gelesene Ansicht und liest erst mit neuer Freigabe erneut', async () => {
  const bench = await project()
  const active = bench.state.activation
  bench.read.mockImplementationOnce(async () => {
    bench.state.activation = undefined
    return { text: 'Überholt' }
  })
  bench.write('m1')
  await settle()
  expect(bench.turns).toEqual([])
  bench.state.activation = active
  bench.runtime.messageReceived(ROOT)
  await settle()
  expect(bench.read).toHaveBeenCalledTimes(2)
  expect(bench.turns).toHaveLength(1)
  expect(JSON.stringify(bench.turns[0]!.input)).not.toContain('Überholt')
  bench.runtime.dispose()
})

it('lässt eine verdrängte Instanz erst wieder unter ihrer eigenen Herkunft zustellen', async () => {
  let definition = shippedAgent
  const bench = agentBench({
    activation: {
      definitions: async () => [definition],
      journalName: async (_root, _id, origin) => origin,
      validate: async () => true
    }
  })
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  await settle()
  bench.chats.open.mockResolvedValue([])
  definition = { ...shippedAgent, origin: 'project', profile }
  bench.state.activation = revisionOf(bench.files, definition)
  bench.runtime.messageReceived(ROOT)
  await settle()
  bench.turns[0]!.finish(answer('Eigene Antwort'))
  await settle()
  expect(bench.replies).toEqual([])
  definition = shippedAgent
  bench.runtime.messageReceived(ROOT)
  await settle()
  expect(bench.turns).toHaveLength(1)
  expect(bench.replies.map(({ text }) => text)).toEqual(['Eigene Antwort'])
  bench.runtime.dispose()
})
