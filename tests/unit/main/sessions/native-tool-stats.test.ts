/** Werkzeugstatistik des geladenen Journals je Umgebung. */
import { expect, it } from 'vitest'
import { parse } from 'valibot'
import { absolutePath } from '@src/shared/brands'
import { nativeToolStats } from '@src/main/sessions/native-tool-stats'
import { actionId, providerId } from '@src/shared/sessions/native-values'
import { setup } from './native-session-setup'

it('zählt jede Aktion nur einmal und behält Namen, Tag und Laufzeit ohne Inhalte', async () => {
  const { registry, sessionId, send, emit } = await setup()
  const runId = await send()
  const event = { kind: 'tool', runId, sessionId } as const
  const observedAt = Date.parse('2026-03-01T01:00:00Z')
  const file = {
    actionId: parse(actionId, 'a'),
    action: 'file',
    target: 'Privat',
    provenance: 'provider',
    observedAt
  } as const
  emit({ ...event, sequence: 3, tool: { ...file, status: 'running' } })
  const completed = { ...file, status: 'completed', observedAt: observedAt + 72 } as const
  emit({ ...event, sequence: 4, tool: completed })
  emit({ ...event, sequence: 5, tool: { ...completed, target: 'Intern' } })
  const other = { ...file, action: 'other', name: 'mcp__minimap__view_show' } as const
  emit({ ...event, sequence: 6, tool: { ...other, actionId: parse(actionId, 'b'), status: 'failed', durationMs: 0 } })
  emit({ ...event, sequence: 7, tool: { ...other, actionId: parse(actionId, 'c'), status: 'interrupted' } })
  const common = { sessionId, provider: 'fake', day: '2026-02-28' }
  const zone = 'America/New_York'
  expect(registry.toolStats(absolutePath('/a'), zone)).toEqual([
    { ...common, name: 'file', calls: 1, succeeded: 1, failed: 0, timed: 1, durationMs: 72 },
    { ...common, name: other.name, calls: 2, succeeded: 0, failed: 1, timed: 1, durationMs: 0 }
  ])
  expect(registry.toolStats(absolutePath('/a/other'), zone)).toEqual([])
  registry.dispose()
})

it.each(['ollama', 'claude'])('liest aus alten Zielen von %s keine vermeintlichen Werkzeugnamen', async (provider) => {
  const { registry, sessionId, item, send } = await setup()
  const runId = await send()
  const entry = structuredClone(item.entry)
  entry.conversation.snapshot.providerId = parse(providerId, provider)
  const turn = entry.conversation.history[0]!
  delete turn.observed
  const event = { kind: 'tool', runId, sessionId } as const
  const other = { action: 'other', provenance: 'provider', status: 'completed' } as const
  turn.events.push(
    { ...event, sequence: 3, tool: { ...other, actionId: parse(actionId, 'a'), target: 'mcp__minimap__view_show' } },
    {
      ...event,
      sequence: 4,
      tool: {
        ...other,
        actionId: parse(actionId, 'b'),
        target: 'mcp__minimap__view_show',
        name: 'mcp__docs__get',
        observedAt: 1000
      }
    }
  )
  expect(nativeToolStats([entry], 'UTC')).toMatchObject([
    { name: 'other', day: '', timed: 0 },
    { name: 'mcp__docs__get', day: '1970-01-01', timed: 0 }
  ])
  registry.dispose()
})

it('liefert für die Maskierung nur belegte Details der Umgebung ab Freigabe des Aufrufs', async () => {
  const { registry, sessionId, send, emit, item } = await setup()
  const runId = await send()
  const event = { kind: 'tool', runId, sessionId } as const
  const command = {
    action: 'command',
    actionId: parse(actionId, 'a'),
    target: 'echo a',
    name: 'Bash',
    provenance: 'provider',
    observedAt: 1000
  } as const
  const finished = {
    ...command,
    status: 'completed',
    exitCode: 1,
    output: { text: 'Ausgabe', truncated: false },
    observedAt: 1200
  } as const
  emit({ ...event, sequence: 3, tool: { ...command, status: 'running' } })
  emit({ ...event, sequence: 4, tool: finished })
  emit({ ...event, sequence: 5, tool: finished })
  const name = 'mcp__minimap__view_show'
  emit({
    ...event,
    sequence: 6,
    tool: {
      actionId: parse(actionId, 'b'),
      action: 'other',
      provenance: 'provider',
      status: 'interrupted',
      name,
      target: 'view_show',
      observedAt: 1300
    }
  })
  const root = absolutePath('/a')
  const common = { sessionId, provider: 'fake', turn: 'one', model: 'm', source: 'journal' }
  const open = { ...common, at: 1300, status: 'open', name, id: JSON.stringify(['one', 'b']) }
  const live = registry.toolDetails(root, 1000, undefined, 'technical')
  expect(live).toMatchObject([
    { actor: sessionId, source: 'live', status: 'failed' },
    { actor: sessionId, source: 'live' }
  ])
  expect(JSON.stringify(live)).not.toMatch(/echo a|Ausgabe/)
  expect(registry.toolDetails(root, 1000)).toEqual([
    {
      ...common,
      at: 1000,
      endedAt: 1200,
      durationMs: 200,
      durationSource: 'observed',
      name: 'Bash',
      status: 'failed',
      input: 'echo a',
      result: { text: 'Ausgabe', exitCode: 1 },
      id: JSON.stringify(['one', 'a'])
    },
    open
  ])
  expect(registry.toolDetails(root, 1001)).toEqual([open])
  expect(registry.toolDetails(absolutePath('/a/other'), 1000)).toEqual([])
  expect(registry.toolStats(root, 'UTC')).not.toContainEqual(expect.objectContaining({ input: expect.anything() }))
  const turn = item.entry.conversation.history[0]!
  delete turn.observed
  turn.events.push({
    ...event,
    sequence: 7,
    tool: {
      actionId: parse(actionId, 'c'),
      action: 'file',
      provenance: 'provider',
      status: 'completed',
      target: 'ohne Zeit'
    }
  })
  expect(registry.toolDetails(root, 1001)).toEqual([open])
  registry.dispose()
})
