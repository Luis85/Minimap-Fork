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
