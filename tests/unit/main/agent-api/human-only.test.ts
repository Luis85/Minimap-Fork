/**
 * Was nur der Mensch auslöst (agenten-zugriff/44): Das Tor gibt jedem Aufrufer außer dem Fenster denselben Grund, gleich
 * mit welcher Stufe und welcher Eingabe, bevor es Eingabe, Umgebung oder Register ansieht. Es ist das echte Register: Nie
 * entsteht eine Anfrage, und nichts darin ändert sich.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import {
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  withHumanOnlyLog,
  type AnyOperationHandler,
  type RecognizedCaller
} from '@src/main/agent-api'
import { GRANT_LEVELS } from '@src/shared/agent-api/access'
import { holderOf } from '@src/shared/agent-api/caller'
import { REASON_EXIT_CODES, reasonClass, traitsOf } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { cliCommands, cliHelp, cliWordsOf } from '@src/shared/agent-api/cli-face'
import { messagesFor } from '@src/shared/i18n'
import { counterStream } from '@tests/fakes/agent-stream'
import { expectNoEvent, recordingEvents } from '@tests/fakes/event-sink'
import { decisionExamples } from '@tests/support/decision-examples'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { skillExamples } from '@tests/support/skill-examples'
import { codex, echo, follow, ownAgent, owner, U } from '@tests/support/agent-api-example'

const HUMAN_ONLY = KERNEL_OPERATIONS.filter((operation) => traitsOf(operation).humanOnly)
/** Ein Strom mit dem Merkmal; der Katalog hat noch keinen. */
const watched = { ...follow, callers: 'human' } as const
const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'r1' } } as const
const refused = { reason: 'human-only' }

const DEVICE = '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60'
const FINGERPRINT = 'AB:'.repeat(31) + 'AB'
const holder = { kind: 'client', clientId: 'codex-1' }
const DECISIONS = decisionExamples({ ticket: '.scratch/a/issues/01-a.md', revision: 'a' })
const SKILLS = skillExamples({ id: 'review', version: '1' })
/** Passende Eingaben je Operation, dazu welche, die zu keiner passen. */
const INPUTS: readonly unknown[] = [
  {},
  { name: 'Neu' },
  { clientId: 'codex-1' },
  { device: DEVICE },
  { id: DEVICE },
  { fingerprint: FINGERPRINT },
  { device: DEVICE, control: true, start: true },
  { holder, level: 'control' },
  { holder, level: 'control', duration: 'app' },
  { action: 'write' },
  { token: 'a'.repeat(64), replace: true },
  ...Object.values(DECISIONS),
  ...Object.values(SKILLS),
  ...Object.values(feedbackExamples),
  { limit: 'viele', name: 3, environment: '/fremd' },
  undefined,
  null,
  'text'
]

function setup() {
  const events = recordingEvents()
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events,
    platform: 'posix',
    preGranted: () => ({})
  })
  const ran = vi.fn()
  const handler = (id: string): AnyOperationHandler =>
    id === watched.id
      ? { scope: callerScope, open: async () => (ran(id), counterStream()) }
      : { scope: callerScope, run: async () => (ran(id), { reason: 'operation-failed' as const }) }
  const operations = [...HUMAN_ONLY, watched, echo]
  const environmentOpen = vi.fn(async () => true)
  const gate = createAgentApiGate({
    operations,
    handlers: Object.fromEntries(operations.map(({ id }) => [id, handler(id)])) as never,
    access,
    environmentOpen
  })
  const everything = async (caller: Parameters<typeof gate.answer>[0]['caller']) => {
    const answers: unknown[] = []
    for (const input of INPUTS) {
      for (const { id } of HUMAN_ONLY) answers.push(await gate.answer({ operation: id, caller, input }))
      answers.push(await gate.subscribe({ operation: watched.id, caller, input }))
    }
    return answers
  }
  return { access, environmentOpen, events, everything, gate, ran }
}

describe.each<[string, RecognizedCaller]>([
  ['ein eigener Agent (minimap-agent)', ownAgent],
  ['ein eigener Lauf (minimap-agent)', ownRun],
  ['ein fremder Client (external)', codex]
])('%s', (_name, caller) => {
  it.each([undefined, ...GRANT_LEVELS])('mit der Stufe %s: immer human-only, nie eine Anfrage', async (level) => {
    const { access, environmentOpen, everything, ran } = setup()
    if (level) access.grant(holderOf(caller), U, level, 'app')
    const before = access.current()
    for (const answer of await everything(caller)) expect(answer).toEqual(refused)
    expect(access.current()).toEqual(before)
    expect(access.overview(U).requests).toEqual([])
    expect(ran).not.toHaveBeenCalled()
    expect(environmentOpen).not.toHaveBeenCalled()
  })

  it('nach „Beenden“ derselbe Grund, nicht access-revoked', async () => {
    const { access, events, everything } = setup()
    access.grant(holderOf(caller), U, 'control', 'app')
    access.endAllOf(holderOf(caller))
    for (const answer of await everything(caller)) expect(answer).toEqual(refused)
    expect(access.overview(U)).toEqual({ grants: [], requests: [] })
    expectNoEvent(events, 'access.requested')
  })

  it('sieht sie nicht, das Fenster schon', () => {
    const { gate } = setup()
    expect(gate.available(caller).map(({ id }) => id)).toEqual(['demo.echo'])
    expect(gate.available(owner)).toEqual(gate.operations)
  })
})

describe('ohne gültiges Token', () => {
  it('widerrufen oder unbekannt: der Grund des Tokens, für jede Eingabe derselbe, ohne Anfrage', async () => {
    const { access, everything, gate, ran } = setup()
    const over = new AbortController()
    over.abort()
    const hold = { ended: over.signal, inside: async () => true, session: async () => undefined }
    for (const caller of [{ reason: 'access-revoked' }, { ...ownAgent, hold }] as const)
      for (const answer of await everything(caller)) expect(answer).toEqual({ reason: 'access-revoked' })
    for (const answer of await everything({ reason: 'no-caller' })) expect(answer).toEqual({ reason: 'no-caller' })
    expect(gate.available({ reason: 'no-caller' }).map(({ id }) => id)).toEqual(['demo.echo'])
    expect(access.current()).toEqual([])
    expect(ran).not.toHaveBeenCalled()
  })
})

it('prüft die drei Feedback-Aufrufe auch mit gültigen Eingaben', () => {
  for (const id of Object.keys(feedbackExamples)) {
    const operation = HUMAN_ONLY.find((entry) => entry.id === id)
    expect(operation && INPUTS.some((input) => v.is(operation.input, input)), id).toBe(true)
  }
})

it('die Einzelhilfe zu Feedback nennt das Fenster als einzigen Zugang', () => {
  const commands = cliCommands(AGENT_OPERATIONS)
  for (const id of Object.keys(feedbackExamples)) {
    const command = commands.find(({ operation }) => operation.id === id)
    expect(command && cliHelp(AGENT_OPERATIONS, cliWordsOf('en'), command), id).toContain(
      'For the human only, in the Minimap window'
    )
  }
})

describe('das Fenster', () => {
  it('erreicht jeden Handler, und das Register wird nicht gefragt', async () => {
    const { access, gate, ran } = setup()
    const check = vi.spyOn(access, 'check')
    const inputs: Record<string, object> = {
      ...DECISIONS,
      'workflows.grant': { right: { kind: 'interceptor', runId: 'lauf', sequence: 1, interceptor: 'wache' } },
      'workflows.revoke': { file: 'a.bpmn' },
      'workflows.save-secret': { name: 'registry', value: 'geheim' },
      'workflows.activate': { plan: { id: 'review', version: '1', file: 'Review.bpmn', permissions: [] }, values: {} },
      'workflows.pending-grant-requests': {},
      'workflows.decide-grant-request': { request: 'bitte', seen: 'a', decision: 'decline' },
      ...SKILLS,
      'access.journal': {},
      'access.grant': { holder, level: 'see', duration: '1h' },
      'access.pre-grant': { holder, level: 'see' },
      'client-tokens.create': { name: 'Neu' },
      'client-tokens.revoke': { clientId: 'codex-1' },
      'devices.set-rights': { device: DEVICE, control: true },
      'devices.revoke': { device: DEVICE },
      'devices.revoke-all': {},
      'devices.accept-certificate': { fingerprint: FINGERPRINT },
      'devices.activity': { id: DEVICE },
      ...feedbackExamples,
      'project-kit.preview': { action: 'write' },
      'project-kit.write': { token: 'a'.repeat(64), replace: true },
      'project-kit.remove': { token: 'a'.repeat(64), replace: true }
    }
    for (const { id } of HUMAN_ONLY) await gate.forWindow.answer({ operation: id, caller: owner, input: inputs[id] })
    await gate.forWindow.subscribe({ operation: watched.id, caller: owner, input: {} })
    expect(ran.mock.calls.flat()).toEqual([...Object.keys(inputs), watched.id])
    expect(check).not.toHaveBeenCalled()
  })

  it('nennt nie eine Umgebung: Ein Feld dafür ist ungültig', async () => {
    const { gate, ran } = setup()
    for (const [operation, input] of [
      ...Object.entries(DECISIONS),
      ...Object.entries(SKILLS),
      ['workflows.grant', { right: { kind: 'interceptor', runId: 'lauf', sequence: 1, interceptor: 'wache' } }],
      ['workflows.revoke', { file: 'a.bpmn' }],
      ['workflows.save-secret', { name: 'registry', value: 'geheim' }],
      ['workflows.pending-grant-requests', {}],
      ['workflows.decide-grant-request', { request: 'bitte', seen: 'a', decision: 'decline' }],
      ['access.grant', { holder, level: 'see', duration: '1h' }],
      ['access.pre-grant', { holder, level: 'see' }],
      ['client-tokens.create', { name: 'Neu' }],
      ['client-tokens.revoke', { clientId: 'codex-1' }],
      ['devices.set-rights', { device: DEVICE, control: true }],
      ['devices.revoke', { device: DEVICE }],
      ['devices.revoke-all', {}],
      ['devices.accept-certificate', { fingerprint: FINGERPRINT }],
      ['devices.activity', { id: DEVICE }],
      ...Object.entries(feedbackExamples),
      ['project-kit.preview', { action: 'write' }],
      ['project-kit.write', { token: 'a'.repeat(64), replace: true }],
      ['project-kit.remove', { token: 'a'.repeat(64), replace: true }]
    ] as const) {
      const answer = await gate.forWindow.answer({
        operation,
        caller: owner,
        input: { ...input, environment: '/fremd' }
      })
      expect(answer, operation).toMatchObject({ reason: 'invalid-input', detail: { path: '/environment' } })
    }
    expect(ran).not.toHaveBeenCalled()
  })
})

it('der Grund ist einer des Zugriffs (Exitcode 3) mit einem Wort in beiden Sprachen', () => {
  expect(REASON_EXIT_CODES[reasonClass(AGENT_OPERATIONS, 'human-only')]).toBe(3)
  expect(messagesFor('de').agentReasons['human-only']).toBe('nur für den Menschen')
  expect(messagesFor('en').agentReasons['human-only']).toBe('human only')
  expect(cliWordsOf('de').reasons['human-only']).toBe('nur für den Menschen, im Fenster von Minimap')
  expect(cliWordsOf('en').reasons['human-only']).toBe('for the human only, in the Minimap window')
})

it('ein abgelehnter Versuch steht im Protokoll, mit der Operation und ohne die Eingabe', async () => {
  const warn = vi.fn()
  const { gate } = setup()
  const noted = withHumanOnlyLog(gate, { warn })
  const input = { runId: 'geheim' }
  expect(await noted.answer({ operation: 'workflows.answer', caller: ownAgent, input })).toEqual(refused)
  await noted.answer({ operation: echo.id, caller: ownAgent, input: {} })
  const line = { called: 'workflows.answer', caller: 'minimap-agent' }
  expect(warn).toHaveBeenCalledExactlyOnceWith('agent-api.human-only', line)
})
