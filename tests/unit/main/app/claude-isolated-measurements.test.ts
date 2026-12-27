import { expect, it, vi } from 'vitest'
import type { Print } from '@src/main/adapters/claude-native/access'
import { absolutePath } from '@src/shared/brands'
import { createSessionRegister, isolatedAssistants } from '@src/main/sessions'
import { memoryAppData } from '@tests/fakes/app-data'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { sid } from '@tests/fakes/session-id'
import { adapter, request, sessionId, line, init, result } from '../adapters/claude-native/isolated-protocol'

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
