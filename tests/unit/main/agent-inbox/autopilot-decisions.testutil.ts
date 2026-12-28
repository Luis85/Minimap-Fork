/**
 * Entscheidungsläufe des Autopiloten im Test: der lokale Fake der Interaktionsseiten, der echte Speicher über App-Daten im
 * Speicher und eine Ersatz-Session-Steuerung, ohne echte Hintergrundaufträge.
 */
import { vi } from 'vitest'
import { createAutopilotDecisions, type AutopilotQuestionSessions } from '@src/main/agent-inbox'
import { createAutopilotDecisionStore } from '@src/main/adapters/app-data/decision-store'
import { APP_FILES } from '@src/main/ports/app-data'
import type { AutopilotDecisionRequest, AutopilotDecisionRun } from '@src/main/ports/autopilot-decisions'
import type { WorkflowDecisions } from '@src/main/ports/workflow-decisions'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { attachIdFrom, type AttachId } from '@src/shared/claude/claude-cli'
import { folderKey } from '@src/shared/path-containment'
import { asObject } from '@src/shared/util/as-object'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'
import { createFakeDecisions, type FakeDecisions } from '@tests/fakes/workflow-decisions'

export const root = absolutePath('/repo')
export const first = sid('00000000-0000-4000-8000-000000000001')
export const second = sid('00000000-0000-4000-8000-000000000002')
export const bystander = sid('00000000-0000-4000-8000-000000000003')

export function attach(text: string): AttachId {
  const id = attachIdFrom(text)
  if (!id) throw new Error('Ungültige Testdaten')
  return id
}

export function requestOf(sessionId: SessionId, interactionId: string): AutopilotDecisionRequest {
  return {
    ticket: '.scratch/feature/issues/0' + interactionId.slice(-1) + '.md',
    startedAt: 1000,
    checkout: 'main',
    cwd: root,
    sessionId,
    actor: 'agent:orchestrator',
    interactionId,
    release: { field: 'optionId', values: ['yes'] }
  }
}

export function decisionRun(
  sessionId: SessionId,
  interactionId: string,
  extra: Partial<AutopilotDecisionRun> = {}
): AutopilotDecisionRun {
  return { ...requestOf(sessionId, interactionId), phase: 'active', ...extra }
}

type State = Awaited<ReturnType<AutopilotQuestionSessions['inspect']>>

/** Der echte Speicher; `add` legt einen Lauf so ab, wie ihn ein früherer Prozess hinterließ. */
export function realStore() {
  const data = memoryAppData()
  const runs = createAutopilotDecisionStore(data.appData, { error: vi.fn() }, 'posix')
  const key = folderKey(root, 'posix')
  const stored = (): AutopilotDecisionRun[] => {
    const entry = asObject(data.files.get(APP_FILES.autopilotDecisions))[key]
    return Array.isArray(entry) ? entry : []
  }
  return Object.assign(runs, {
    add: (_root: string, run: AutopilotDecisionRun) =>
      data.files.set(APP_FILES.autopilotDecisions, { [key]: [...stored(), run] }),
    all: (_root: string) => stored()
  })
}

/** `decisions`: der Port, sonst die Ersatzfragen `release-1` und `release-2`; `now`: seine Uhr. */
export function setup(decisions?: () => WorkflowDecisions | undefined, now?: () => number) {
  const store = realStore()
  /** Die Uhr der Läufe und der gespeicherten Antworten; jeder Schritt nennt seine Zeit. */
  const clock = { now: 5_000 }
  const books = new Map<string, FakeDecisions>(
    ['release-1', 'release-2'].map((id) => [id, createFakeDecisions(String(root), id, () => clock.now)])
  )
  const states = new Map<SessionId, State>()
  const attachOf = new Map<SessionId, AttachId>([
    [first, attach('lauf1')],
    [second, attach('lauf2')],
    [bystander, attach('lauf3')]
  ])
  /** Sessions mit einem Terminal der App: Der Koordinator bekommt ihre Leihe nicht. */
  const attached = new Set<SessionId>()
  const sessions: AutopilotQuestionSessions = {
    lease: vi.fn(async (_id, work) => (attached.has(_id) ? undefined : work())) as AutopilotQuestionSessions['lease'],
    takeOver: vi.fn(async (id, stop) => {
      attached.delete(id)
      return stop()
    }),
    isTyping: vi.fn(() => false),
    inspect: vi.fn(async (_root, run) => states.get(run.sessionId) ?? ({ state: 'busy' } as const)),
    resumable: vi.fn<AutopilotQuestionSessions['resumable']>(async () => ({ value: true })),
    stop: vi.fn<AutopilotQuestionSessions['stop']>(async (run, attachId) => {
      states.set(run.sessionId, { state: 'stopped', attachId })
      return { value: true }
    }),
    resume: vi.fn<AutopilotQuestionSessions['resume']>(async (_root, run) => {
      states.set(run.sessionId, { state: 'busy' })
      return { value: true }
    })
  }
  const port: WorkflowDecisions = {
    verdict: vi.fn(
      async (environment, id, release) =>
        (await books.get(id)?.port.verdict(environment, id, release)) ?? ({ kind: 'open', cause: 'missing' } as const)
    ),
    awaited: (...args) => books.get('release-1')!.port.awaited(...args)
  }
  let available = true
  const make = () =>
    createAutopilotDecisions({
      runs: store,
      sessions,
      decisions: decisions ?? (() => (available ? port : undefined)),
      now: now ?? (() => clock.now),
      body: (run, released) => `Entscheidung ${run.interactionId}: ${released.eventId}`
    })
  const free = (id: SessionId) => states.set(id, { state: 'free', attachId: attachOf.get(id)! })
  const state = (id: SessionId, next: State) => states.set(id, next)
  const phase = (id: SessionId) => store.all(String(root)).find((run) => run.sessionId === id)?.phase
  return {
    store,
    clock,
    sessions,
    book: (id: string) => books.get(id)!,
    make,
    free,
    attached,
    state,
    phase,
    switchOff: () => {
      available = false
    }
  }
}

/** Bis der Lauf von `active` über `holding` nach `waiting` kam. */
export async function untilWaiting(service: ReturnType<ReturnType<typeof setup>['make']>, rounds = 3) {
  for (let i = 0; i < rounds; i++) await service.tick(root)
}
