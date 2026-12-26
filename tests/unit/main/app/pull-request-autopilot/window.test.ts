/** Mehrere Zweige eines unbeaufsichtigten Laufs, denen vor dem Senden das Fenster fehlt (workflows/74). */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { lane, office, ready, standing } from './office'
import { setUp } from './harness'

const box = { x: 1, y: 1, width: 20, height: 30 }
const settings = { prompt: 'Lies PR {{start.pr}}', rights: 'read-only', completion: 'confirmation' }
const trigger = {
  kind: 'event',
  event: 'pull-requests.label-added',
  where: { label: 'ready-for-dev' },
  inputs: { pr: 'number' }
}
/** Zwei Agentenschritte nebeneinander. */
const forked: WorkflowDefinition = {
  id: 'lesen',
  version: 'v1',
  name: 'Lesen',
  settings: { startFields: [{ name: 'pr', type: 'string', required: true }] },
  nodes: [
    { ...box, id: 'start', kind: 'start', settings: { trigger } },
    { ...box, id: 'fork', kind: 'parallel' },
    { ...box, id: 'left', kind: 'prompt', settings },
    { ...box, id: 'right', kind: 'prompt', settings },
    { ...box, id: 'join', kind: 'parallel' },
    { ...box, id: 'end', kind: 'end' }
  ],
  lanes: [],
  flows: [
    ['start', 'fork'],
    ['fork', 'left'],
    ['fork', 'right'],
    ['left', 'join'],
    ['right', 'join'],
    ['join', 'end']
  ].map(([sourceId = '', targetId = '']) => ({ id: sourceId + '-' + targetId, sourceId, targetId }))
}

it('gehen alle weiter, sobald das Fenster wieder da ist', async () => {
  const { world, label, tick, runs, prepareWorkspace } = await setUp({ definitions: [forked] })
  const prepare = prepareWorkspace.getMockImplementation()
  prepareWorkspace.mockImplementation(async (input) => {
    world.gone = true
    return prepare ? prepare(input) : { reason: 'unavailable' }
  })
  await label(2)
  const last = () => runs()[0]?.checkpoints.at(-1)
  const held = () => runs()[0]?.checkpoints.filter(({ blockedBy }) => blockedBy === 'window') ?? []
  await vi.waitFor(() => expect(held()).toHaveLength(2))
  prepareWorkspace.mockReset().mockResolvedValue({ reason: 'fetch-failed' })
  world.gone = false
  await tick()
  await vi.waitFor(() => expect(prepareWorkspace).toHaveBeenCalledTimes(2))
  expect(new Set(prepareWorkspace.mock.calls.map(([{ node }]) => node.id))).toEqual(new Set(['left', 'right']))
  await vi.waitFor(() => expect(last()?.state.pending.map(({ status }) => status)).toEqual(['failed', 'failed']))
  // Danach fehlt nicht mehr das Fenster: Der Takt wiederholt nichts.
  await tick()
  expect(prepareWorkspace).toHaveBeenCalledTimes(2)
})

describe('Eine Umgebung ohne Fenster (`minimap serve`, workflow-board/77)', () => {
  it('beansprucht keinen Pull Request, dessen Agent ein Fenster braucht; mit Fenster startet der Lauf einmal', async () => {
    const { github, world, label, tick, row, runs } = await setUp()
    world.windowless = true
    await label(2)
    await tick()
    expect(github.writes()).toEqual([])
    expect(runs()).toEqual([])
    expect(row()).toMatchObject({ status: 'active', queued: 1 })
    world.windowless = false
    await tick()
    await vi.waitFor(() => expect(runs()).toHaveLength(1))
    expect(github.holder(2)).toBeDefined()
    await tick()
    expect(runs()).toHaveLength(1)
  })

  it('hält mit einem Fastlane-Lauf, dem das Fenster fehlt, keine andere Umgebung an', async () => {
    const { open, settles, until } = office()
    const first = await open({ root: absolutePath('/projects/eins') })
    const second = await open({ root: absolutePath('/projects/zwei') })
    // Das letzte Fenster schließt, während der Worktree entsteht: Der Lauf hat den Anspruch schon.
    const prepare = second.prepareWorkspace.getMockImplementation()
    second.prepareWorkspace.mockImplementation(async (input) => {
      second.world.windowless = true
      return prepare ? prepare(input) : { reason: 'unavailable' }
    })
    await second.read(lane(3))
    const held = () => second.runs()[0]?.checkpoints.some(({ blockedBy }) => blockedBy === 'window')
    await until(() => expect(held()).toBe(true))
    await first.read(ready(2))
    await until(() => expect(standing(first, 2)).toBe('waiting'))
    await settles()
    expect(standing(first, 2)).toBe('waiting')
    expect(first.halting.log).toEqual([])
  })
})
