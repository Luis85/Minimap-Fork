import { it, expect, vi } from 'vitest'
import * as v from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { createToolStream } from '@src/main/adapters/codex/tool-stream'
import { toolEvents } from '@src/main/adapters/codex/tool-event'
import { bound, open, config, setup } from './test-server'

const command = {
  id: 'a',
  command: 'cat x',
  cwd: open.cwd,
  status: 'inProgress',
  type: 'commandExecution',
  commandActions: [{ type: 'read', path: 'x' }]
}
const fragment = { ...bound, itemId: 'a', delta: '\u001b[33mStart\u001b[0m' }
const input = v.parse(nativeStart, { sessionId: open.sessionId, runId: 'one', prompt: 'Test', references: [], config })

it('bindet Teilausgaben an den laufenden Befehl und übernimmt die bestätigte Ausgabe und Dauer', async () => {
  const { provider, events, emit, latest } = setup()
  await provider.open(open, emit)
  await provider.start(input)
  const { send } = latest()
  const output = 'item/commandExecution/outputDelta'
  send(output, fragment)
  send('item/started', { ...bound, item: command })
  send('item/started', { ...bound, item: command })
  send(output, { ...fragment, turnId: 'other' })
  send(output, { ...fragment, itemId: 'b' })
  send(output, { ...fragment, delta: null })
  send(output, fragment)
  send(output, { ...fragment, delta: 'Text' })
  send('item/completed', {
    ...bound,
    item: { ...command, status: 'completed', durationMs: 450, exitCode: 0, aggregatedOutput: 'Fertig' }
  })
  send(output, fragment)
  send('turn/completed', { threadId: bound.threadId, turn: { id: bound.turnId, status: 'completed' } })
  expect(events.slice(1)).toMatchObject([
    {
      kind: 'tool',
      tool: {
        actionId: 'a',
        target: 'cat x',
        exploration: 'read',
        previewPath: 'x',
        status: 'running',
        observedAt: expect.any(Number)
      }
    },
    { kind: 'tool', tool: { actionId: 'a', status: 'running', output: { text: 'Start', truncated: false } } },
    {
      kind: 'tool',
      tool: {
        actionId: 'a',
        status: 'completed',
        durationMs: 450,
        exitCode: 0,
        output: { text: 'Fertig', truncated: false }
      }
    },
    { kind: 'completed' }
  ])
  provider.dispose()
})

it('begrenzt und bündelt Live-Ausgaben und beendet offene Schritte ohne erfundenen Erfolg', () => {
  vi.useFakeTimers()
  try {
    const send = vi.fn()
    const stream = createToolStream(send)
    stream.start(command)
    stream.delta(fragment)
    stream.delta({ ...fragment, delta: 'x'.repeat(70000) })
    stream.delta(fragment)
    expect(send).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(150)
    expect(send).toHaveBeenCalledTimes(3)
    expect(send.mock.calls[2]?.[0].output.truncated).toBe(true)
    expect(send.mock.calls[2]?.[0].output.text.length).toBeLessThanOrEqual(65536)
    stream.end(true)
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'interrupted' }))
    stream.start(command)
    stream.end(false)
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'unknown' }))
    stream.start(command)
    stream.delta(fragment)
    stream.complete({ ...command, status: 'completed' })
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ output: { text: 'Start', truncated: false } }))
  } finally {
    vi.useRealTimers()
  }
})
it('gruppiert ausschließlich eindeutig zugeordnete Lese- und Suchbefehle', () => {
  const parse = (...commandActions: object[]) => toolEvents({ ...command, commandActions })[0]
  expect(parse({ type: 'read' })).toMatchObject({ exploration: 'read' })
  expect(parse({ type: 'listFiles' }, { type: 'search' })).toMatchObject({ exploration: 'search' })
  expect(parse({ type: 'search' }, { type: 'unknown' })).not.toHaveProperty('exploration')
})

it('übernimmt aus einem MCP-Aufruf nur Namen, Status und Dauer und schließt ihn genau einmal ab', () => {
  const send = vi.fn()
  const stream = createToolStream(send, () => true)
  const call = {
    type: 'mcpToolCall',
    server: 'minimap',
    tool: 'view_show',
    id: 'a',
    arguments: { secret: 'intern' }
  }
  stream.start(call)
  stream.delta(fragment)
  stream.complete({ ...call, status: 'completed', durationMs: 42, result: { isError: true, content: 'intern' } })
  stream.end(false)
  expect(send).toHaveBeenCalledTimes(2)
  expect(send.mock.calls[1]?.[0]).toEqual({
    action: 'other',
    actionId: 'a',
    name: 'mcp__minimap__view_show',
    target: 'mcp__minimap__view_show',
    status: 'failed',
    provenance: 'provider',
    durationMs: 42,
    observedAt: expect.any(Number)
  })
  expect(toolEvents(call)[0]?.name).toBe('mcp__external.minimap__view_show')
  expect(toolEvents({ ...call, server: 'elsewhere', status: 'completed' })[0]).toMatchObject({
    target: 'mcp__elsewhere__view_show',
    status: 'completed'
  })
})

it('misst eine beendete Websuche auch ohne Status, bei einem synthetischen Ende bleibt die Dauer offen', () => {
  vi.useFakeTimers()
  try {
    const send = vi.fn()
    const stream = createToolStream(send)
    const search = { type: 'webSearch', id: 's', query: 'intern' }
    stream.start(search)
    vi.advanceTimersByTime(47)
    stream.complete(search)
    expect(send.mock.calls[1]?.[0]).toMatchObject({ name: 'webSearch', durationMs: 47, status: 'unknown' })
    stream.start(search)
    vi.advanceTimersByTime(12)
    stream.end(false)
    expect(send.mock.calls[3]?.[0]).not.toHaveProperty('durationMs')
  } finally {
    vi.useRealTimers()
  }
})
