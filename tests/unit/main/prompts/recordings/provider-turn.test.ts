/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): der Agenten-Turn. `formatTurnPrompt` (`adapters/turn-stream.ts`)
 * setzt `PROVIDER_CONTEXT` vor den Prompt; Claude bekommt den Text auf stdin (`claude-provider/turns.ts`), Antigravity
 * als `--print=<text>` (`gemini-provider/turns.ts`), beide mit `--json-schema` aus `DECISION_JSON`.
 * Nur kurze ASCII-Fälle: Das Kürzen ändert cli-aufrufe/13.
 */
import { expect, it } from 'vitest'
import { DECISION_JSON, formatTurnPrompt } from '@src/main/adapters/turn-stream'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

const prompt = 'Role:\nReview the change.\n\nAssignment from human:owner:\nCheck the login form.'

it('Text auf stdin von Claude', () => {
  expectGolden('provider-turn/claude-stdin.en.txt', formatTurnPrompt(prompt))
})

it('Wert von --print= bei Antigravity', () => {
  expectGolden('provider-turn/agy-print.en.txt', `--print=${formatTurnPrompt(prompt)}`)
})

it('Schema der Entscheidung für --json-schema', () => {
  const schema: unknown = JSON.parse(DECISION_JSON)
  expect(JSON.stringify(schema)).toBe(DECISION_JSON)
  expectGolden('provider-turn/decision-schema.en.json', schema)
})
