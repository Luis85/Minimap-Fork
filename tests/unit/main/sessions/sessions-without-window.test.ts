/**
 * Sessions einer Umgebung, die ohne Fenster offen ist (agenten-zugriff/47): Der Kern aus `minimap serve` fragt ihren
 * Status und endet nicht, solange dort eine läuft (E263).
 */
import { resolve } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { coreHeld } from '@src/main/quit'
import type { ListedAgent } from '@src/main/ports/claude-cli'
import { absolutePath } from '@src/shared/brands'
import { recordingEvents } from '@tests/fakes/event-sink'
import { sid } from '@tests/fakes/session-id'
import { sessionsWithFakes } from '@tests/fakes/sessions'

const path = absolutePath(resolve('/projekte/ohne-fenster'))

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function setup(open: readonly (typeof path)[]) {
  const agent = {
    ...{ sessionId: sid('0d9f7d1e-4b1c-4c53-9a53-2f0f6b8f7a11'), attachId: 'a1b2c3d4', name: 'Laufend' },
    ...{ kind: 'background', status: 'busy', cwd: path, startedAt: Date.now() }
  } as unknown as ListedAgent
  const { sessions } = sessionsWithFakes(undefined, undefined, { agents: [agent], openEnvironments: () => open })
  const { by } = coreHeld({
    sessions,
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: async () => [] },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 },
    workflowJobs: () => 0,
    claude: { chosen: () => false, missing: async () => false },
    claudeOn: () => true,
    environmentOpen: () => open.length > 0,
    unsaved: async () => false,
    hasOpenWindow: () => false,
    log: { error: vi.fn(), info: vi.fn() }
  } as unknown as Parameters<typeof coreHeld>[0])
  return { sessions, by }
}

it('eine laufende Session darin hält den Kern', async () => {
  const { sessions, by } = setup([path])
  sessions.watchStatus()
  await vi.advanceTimersByTimeAsync(0)
  expect(sessions.statusKnown()).toBe(true)
  expect(await by()).toBe('session-running')
  sessions.dispose()
})

it('ist der Ordner nicht offen, zählt sie nicht', async () => {
  const { sessions, by } = setup([])
  sessions.watchStatus()
  await vi.advanceTimersByTimeAsync(0)
  expect(await by()).toBeUndefined()
  sessions.dispose()
})

it('eine Statusänderung nennt den Ordner ohne Fenster (workflow-board/77)', async () => {
  const agent = {
    ...{ sessionId: sid('0d9f7d1e-4b1c-4c53-9a53-2f0f6b8f7a11'), attachId: 'a1b2c3d4', name: 'Laufend' },
    ...{ kind: 'background', status: 'busy', cwd: path, startedAt: Date.now() }
  }
  const agents = [agent] as unknown as ListedAgent[]
  const events = recordingEvents()
  const { sessions } = sessionsWithFakes(undefined, undefined, { agents, events, openEnvironments: () => [path] })
  sessions.watchStatus()
  await vi.advanceTimersByTimeAsync(0)
  agents[0] = { ...agent, status: 'idle' } as unknown as ListedAgent
  await vi.advanceTimersByTimeAsync(60_000)
  const changed = events.events.filter(({ name }) => name === 'session.status-changed')
  expect(changed[0]?.payload).toMatchObject({ environment: path })
  sessions.dispose()
})
