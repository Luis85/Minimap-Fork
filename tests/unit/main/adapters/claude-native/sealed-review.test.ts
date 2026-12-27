import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { help, probe } from './test-protocol'
import { sealedReview } from '@src/main/adapters/claude-native/sealed-review'
import type { Print } from '@src/main/adapters/claude-native/access'
import { absolutePath } from '@src/shared/brands'
import { createSessionRegister, isolatedAssistants } from '@src/main/sessions'
import { memoryAppData } from '@tests/fakes/app-data'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { sid } from '@tests/fakes/session-id'
import { cliCallsOver } from '@tests/fakes/cli-calls'

// Aufräumen nach der werkzeuglosen Review (verified-delivery/09): ein Rest im Ordner verwirft das Ergebnis nicht.

const fs = vi.hoisted(() => ({ fail: false }))
vi.mock('node:fs/promises', async (original) => {
  const actual = await original<typeof import('node:fs/promises')>()
  return {
    ...actual,
    rm: async (...args: Parameters<typeof actual.rm>) => {
      if (fs.fail) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' })
      return actual.rm(...args)
    }
  }
})

const sessionId = 'e27bedb3-e7c3-49ad-b11b-a1a8435f1072'
const line = (data: unknown) => JSON.stringify(data) + '\n'
const init = { type: 'system', subtype: 'init', session_id: sessionId, tools: [], mcp_servers: [] }
const result = { type: 'result', session_id: sessionId, is_error: false, subtype: 'success', result: 'Antwort' }
const auth = {
  loggedIn: true,
  email: 'a@example.org',
  orgId: 'o',
  authMethod: 'claude.ai',
  apiProvider: 'firstParty',
  subscriptionType: 'pro'
}

function adapter(turn: Print) {
  const print = vi.fn<Print>(async (args, options, stdout) => {
    if (probe(args, stdout, '2.1.346', help + ' --no-session-persistence')) return { exitCode: 0, stderr: '' }
    if (args.includes('auth')) {
      stdout(JSON.stringify(auth))
      return { exitCode: 0, stderr: '' }
    }
    return turn(args, options, stdout)
  })
  return sealedReview(cliCallsOver(print), async () => true, new AbortController().signal)
}

function request() {
  return {
    sessionId: sid(sessionId),
    model: 'sonnet',
    prompt: 'Prüfen',
    allowed: () => true,
    signal: new AbortController().signal
  }
}

function review(turn: Print) {
  return () => adapter(turn)(request())
}

const answer: Print = async (_args, options, stdout) => {
  await options.beforeInput?.(1, Promise.resolve())
  await writeFile(join(options.cwd!, 'rest.json'), '{}')
  stdout(line(init) + line(result))
  return { exitCode: 0, stderr: '' }
}

it('liefert das Ergebnis auch, wenn der Prozess eine Datei im Ordner hinterlässt', async () => {
  fs.fail = false
  expect(await review(answer)()).toEqual({ value: 'Antwort' })
})

it('liefert das Ergebnis auch, wenn der Ordner gesperrt bleibt', async () => {
  fs.fail = true
  try {
    expect(await review(answer)()).toEqual({ value: 'Antwort' })
  } finally {
    fs.fail = false
  }
})

async function evaluate(turn: Print) {
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const book = createSessionRegister(file, { error: vi.fn() })
  const review = adapter(turn)
  const assistant = isolatedAssistants(book, () => ({ review }))('claude')!
  const reply = await assistant.run(absolutePath('/project'), request(), (body) => ({ body }))
  book.shutdown()
  const row = book.get(sid(sessionId))!
  const evaluations = book.evaluations(row)
  book.dispose()
  return { reply, evaluations }
}

it('übernimmt aus der isolierten Prüfung nur bestätigte Zahlen, einschließlich echter Nullen', async () => {
  const { reply, evaluations } = await evaluate(async (_args, options, stdout) => {
    await options.beforeInput?.(1, Promise.resolve())
    stdout(line(init) + line({ ...result, usage: { input_tokens: 17, output_tokens: 0 }, total_cost_usd: 0 }))
    return { exitCode: 0, stderr: '' }
  })
  expect(reply).toEqual({ body: 'Antwort' })
  expect(evaluations).toMatchObject([{ result: 'completed', inputTokens: 17, outputTokens: 0, costUSD: 0, limits: [] }])
  expect(JSON.stringify(evaluations)).not.toContain('Antwort')
})

it('erhält Kosten auch ohne Tokenangaben', async () => {
  const { evaluations } = await evaluate(async (_args, options, stdout) => {
    await options.beforeInput?.(1, Promise.resolve())
    stdout(line(init) + line({ ...result, total_cost_usd: 0.125 }))
    return { exitCode: 0, stderr: '' }
  })
  expect(evaluations).toMatchObject([{ inputTokens: null, outputTokens: null, costUSD: 0.125 }])
})

it('meldet das Zeitlimit und übernimmt keine unbestätigten Messwerte', async () => {
  const { reply, evaluations } = await evaluate(async (_args, options, stdout) => {
    await options.beforeInput?.(1, Promise.resolve())
    stdout(line(init) + line({ ...result, usage: { input_tokens: 17, output_tokens: 3 }, total_cost_usd: 5 }))
    return { reason: 'timeout' }
  })
  expect(reply).toBeUndefined()
  expect(evaluations).toMatchObject([
    { result: 'failed', inputTokens: null, outputTokens: null, costUSD: null, limits: ['time'] }
  ])
})

it.each([
  { usage: { input_tokens: 0 }, inputTokens: 0, outputTokens: null },
  { usage: { output_tokens: 9 }, inputTokens: null, outputTokens: 9 },
  { usage: { input_tokens: -1, output_tokens: 0 }, inputTokens: null, outputTokens: 0 },
  { usage: { input_tokens: 15, output_tokens: '2' }, inputTokens: 15, outputTokens: null }
])('prüft die Zähler der isolierten Prüfung einzeln bei $usage', async ({ usage, inputTokens, outputTokens }) => {
  const { evaluations } = await evaluate(async (_args, options, stdout) => {
    await options.beforeInput?.(1, Promise.resolve())
    stdout(line(init) + line({ ...result, usage, total_cost_usd: 0 }))
    return { exitCode: 0, stderr: '' }
  })
  expect(evaluations).toMatchObject([{ result: 'completed', inputTokens, outputTokens, costUSD: 0 }])
})
