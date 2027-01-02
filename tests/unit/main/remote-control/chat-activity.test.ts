/** Was ein Chat getan hat, in Zahlen (remote-control/242). */
import { expect, it } from 'vitest'
import { activityOf } from '@src/main/device-sessions/chat-activity'

const tool = (actionId: string, action: string, status: string, runId = 'r') => ({
  ...{ kind: 'tool', runId },
  tool: { actionId, action, status, target: '/home/kim/geheim.ts' }
})
const asked = (kind: string, automatic?: true) => ({ kind: 'requested', runId: 'r', request: { kind, automatic } })
const branch = (sessionId: string, agent?: true) => ({ branch: { from: [{ sessionId }], agent } })

function activity(events: object[], more: { turns?: object[]; entries?: object[] } = {}) {
  const history = [{ events }, ...(more.turns ?? [])]
  const item = { snapshot: { sessionId: 's' }, entry: { environment: '/root', conversation: { history } } }
  return activityOf(item as never, { relations: () => ({ value: more.entries ?? [] }) as never })
}

it('zählt jeden Aufruf einmal je Lauf, auch einen laufenden und einen mit mehreren Dateien', () => {
  const { tools, failed } = activity([
    ...[tool('1', 'command', 'running'), tool('1', 'command', 'completed')],
    ...[tool('2', 'file', 'running'), tool('2', 'file', 'running'), tool('2', 'file', 'failed')],
    ...[tool('3', 'read', 'running'), tool('4', 'other', 'declined')],
    tool('1', 'command', 'completed', 'zweiter')
  ])
  expect(tools).toEqual({ command: 2, file: 1, read: 1, other: 1 })
  expect(failed).toBe(2)
})

it('zählt Freigaben ohne Fragen und ohne, was Minimap selbst beantwortet, und nur gelungene Verdichtungen', () => {
  const compacted = (outcome: string) => ({ kind: 'compacted', outcome })
  const events = [asked('command'), asked('file'), asked('question'), asked('command', true)]
  expect(activity([...events, compacted('completed'), compacted('failed')])).toMatchObject({
    approvals: 2,
    compactions: 1
  })
})

it('zählt Weckungen und die Chats, die sein Agent begann, nicht die des Menschen oder anderer', () => {
  const woken = { events: [], woken: [{ by: 'time' }] }
  const entries = [branch('s', true), branch('s'), branch('anderer', true), {}]
  expect(activity([], { turns: [woken, { events: [] }], entries })).toMatchObject({ wakes: 1, begun: 1 })
})

it('nennt nur Zahlen und bleibt auch bei einem langen Chat schnell', () => {
  const events = Array.from({ length: 4000 }, (_, at) => tool(String(at >> 1), 'command', 'completed'))
  const start = performance.now()
  const counted = activity(events)
  expect(performance.now() - start).toBeLessThan(200)
  expect(counted.tools.command).toBe(2000)
  expect(JSON.stringify(counted)).not.toContain('geheim')
})
