/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): der Agenten-Turn. `formatTurnPrompt` (`adapters/turn-stream.ts`)
 * setzt `PROVIDER_CONTEXT` vor den Prompt; Claude bekommt den Text auf stdin (`claude-provider/turns.ts`), Antigravity
 * als `--print=<text>` (`gemini-provider/turns.ts`), beide mit `--json-schema` aus `DECISION_JSON`.
 * Nur kurze ASCII-Fälle: Das Kürzen ändert cli-aufrufe/13.
 */
import { expect, it } from 'vitest'
import { DECISION_JSON, formatTurnPrompt } from '@src/main/adapters/turn-stream'
import { geminiTurns, type GeminiPrintRunner } from '@src/main/adapters/gemini-provider/turns'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

const prompt = 'Role:\nReview the change.\n\nAssignment from human:owner:\nCheck the login form.'

it('Text auf stdin von Claude', () => {
  expectGolden('provider-turn/claude-stdin.en.txt', formatTurnPrompt(prompt))
})

/** Das Argument `--print=…`, abgegriffen am Ersatz für den Prozess, wie `gemini-provider/turns.test.ts`. */
async function agyPrintArgument() {
  const calls: (readonly string[])[] = []
  const print: GeminiPrintRunner = async (_binary, args) => {
    calls.push(args)
    return { exitCode: 1, stderr: '' }
  }
  const turns = geminiTurns({ findBinary: async () => '/opt/agy', authStatus: async () => 'signed-in', print })
  const input = {
    cwd: absolutePath('/projekt'),
    threadId: 'thread-1',
    agentId: 'reviewer',
    deliveryId: 'delivery-1',
    runId: 'run-1',
    session: { kind: 'new' as const, id: sid('11111111-1111-4111-8111-111111111111') },
    prompt,
    capabilityProfile: 'read-only' as const,
    deadline: Date.now() + 60_000
  }
  for await (const _ of turns.startTurn(input, new AbortController().signal));
  expect(calls).toHaveLength(1)
  return calls[0]!.find((arg) => arg.startsWith('--print='))
}

it('Wert von --print= bei Antigravity', async () => {
  expectGolden('provider-turn/agy-print.en.txt', await agyPrintArgument())
})

it('Schema der Entscheidung für --json-schema', () => {
  const schema: unknown = JSON.parse(DECISION_JSON)
  expect(JSON.stringify(schema)).toBe(DECISION_JSON)
  expectGolden('provider-turn/decision-schema.en.json', schema)
})
