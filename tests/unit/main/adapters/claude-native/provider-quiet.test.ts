/** Wie lange ein Lauf dauern darf (remote-control/445): solange er sich rührt, ein Werkzeug läuft oder eine Frage offen ist. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import type { Print } from '@src/main/adapters/claude-native/access'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { delta, exit, init, line, request, result, sessionId, setup } from './provider-run'

const MINUTE = 60_000
const minutes = (count: number) => vi.advanceTimersByTimeAsync(count * MINUTE)
const tools = ['AskUserQuestion', 'Glob', 'Grep', 'Read']
const use = (name: string, input: object) => ({
  type: 'assistant',
  session_id: sessionId,
  message: { role: 'assistant', content: [{ type: 'tool_use', id: 'a', name, input }] }
})
const done = {
  type: 'user',
  session_id: sessionId,
  message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: 'fertig' }] }
}
const question = {
  questions: [{ question: 'Welche Farbe?', header: 'Farbe', options: [{ label: 'Rot' }, { label: 'Blau' }] }]
}

/** Ein Lauf, der erst endet, wenn der Test es sagt oder Minimap ihn abbricht. */
async function running(start = request, own: object = { tools }) {
  let say = (_data: unknown): void => {}
  let end = (): void => {}
  const warn = vi.fn()
  const turn = vi.fn<Print>(async (_args, options, stdout) => {
    say = (data) => stdout(line(data))
    options.onInput?.(() => true)
    say({ ...init, ...own })
    return new Promise((resolve) => {
      end = () => resolve(exit)
      options.signal.addEventListener('abort', () => resolve({ reason: 'canceled' }), { once: true })
    })
  })
  const { provider, connect, events } = setup(turn, undefined, { warn })
  await connect()
  expect(await provider.start(start)).toEqual({ value: true })
  return { provider, events, turn, warn, say: (data: unknown) => say(data), end: () => end() }
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

it('läuft weiter, solange sich der Agent rührt, auch lange über 30 Minuten', async () => {
  const run = await running()
  for (let part = 0; part < 5; part += 1) {
    await minutes(25)
    run.say(delta)
  }
  run.say(result)
  run.end()
  await vi.waitFor(() => expect(run.events.at(-1)?.kind).toBe('completed'))
  expect(run.turn.mock.calls[0]?.[1].deadline).toBe('none')
})

it('wartet auf ein Werkzeug, das lange nichts ausgibt, und zählt erst danach', async () => {
  const run = await running()
  run.say(use('Grep', { pattern: 'geheim' }))
  await minutes(200)
  expect(run.events.at(-1)).toMatchObject({ kind: 'tool', tool: { status: 'running' } })
  run.say(done)
  await minutes(29)
  expect(run.events.at(-1)).toMatchObject({ kind: 'tool', tool: { status: 'completed' } })
  await minutes(2)
  expect(run.events.at(-1)).toMatchObject({ kind: 'failed', reason: 'timeout' })
})

it('wartet auf den Nutzer, solange seine Antwort fehlt', async () => {
  const run = await running()
  run.say(use('AskUserQuestion', question))
  const tool = { subtype: 'can_use_tool', tool_use_id: 'a', tool_name: 'AskUserQuestion', input: question }
  run.say({ type: 'control_request', request_id: 'r', request: tool })
  await minutes(600)
  expect(run.events.at(-1)?.kind).toBe('requested')
})

it('endet nach 30 Minuten ohne jede Regung mit eigenem Grund, und die nächste Nachricht setzt den Chat fort', async () => {
  const run = await running()
  run.say(delta)
  await minutes(29)
  expect(run.events.at(-1)?.kind).toBe('text-delta')
  await minutes(2)
  expect(run.events.at(-1)).toMatchObject({ kind: 'failed', reason: 'timeout', reusable: true })
  expect(run.warn.mock.calls).toEqual([['claude-native.discarded', { reason: 'silent', sessionId, runId: 'one' }]])
  const next = v.parse(nativeStart, { ...request, runId: 'two' })
  expect(await run.provider.start(next)).toEqual({ value: true })
  expect(run.turn.mock.calls[1]?.[0]).toContain('--resume')
})

it('liegt das Ergebnis vor und nur der Prozess endet nicht, gilt das Ergebnis', async () => {
  const run = await running()
  run.say(delta)
  run.say(result)
  await vi.advanceTimersByTimeAsync(MINUTE - 1000)
  expect(run.events.at(-1)?.kind).toBe('text-delta')
  // Nicht erst nach 30 Minuten: So lange stünde der Chat als laufend da.
  await minutes(1)
  expect(run.events.at(-1)?.kind).toBe('completed')
  expect(run.warn).not.toHaveBeenCalled()
})

const hint = { type: 'text', text: 'Hinweis' }
const beside = { ...done, message: { ...done.message, content: [...done.message.content, hint] } }
it.each([
  ['allein', done],
  ['neben einem Textblock', beside]
])(
  'läuft nach der Antwort ein Befehl im Hintergrund weiter, endet der Prozess nicht nach einer Minute: Ergebnis %s',
  async (_place, answer) => {
    const shell = v.parse(nativeStart, { ...request, config: { ...request.config, profile: 'approval', shell: true } })
    const run = await running(shell, { tools: [...tools, 'Bash', 'Edit', 'Write'], permissionMode: 'default' })
    run.say(use('Bash', { command: 'npm test', run_in_background: true }))
    run.say({ ...answer, tool_use_result: { stdout: '', stderr: '', backgroundTaskId: 'b1' } })
    run.say(result)
    await minutes(2)
    expect(run.events.map(({ kind }) => kind)).not.toContain('completed')
    // Auch er hält den Lauf nicht ohne Ende: Es gilt dieselbe Grenze wie bei jeder Stille.
    await minutes(29)
    expect(run.events.at(-1)?.kind).toBe('completed')
  }
)
