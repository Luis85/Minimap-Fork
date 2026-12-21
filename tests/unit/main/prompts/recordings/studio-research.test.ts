/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): Recherche im Studio, der Prompt von `researchIdea`
 * (`main/studio/ideation.ts`), wie er an `readOnlyReply` geht. Nur Englisch.
 */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { researchIdea } from '@src/main/studio'
import { expectGolden } from '@tests/unit/shared/prompts/golden'
import { replyCapture } from './reply-capture'

const signal = new AbortController().signal

it.each([
  ['nur-idee', { idea: 'Notiz "ablegen"\nund wiederfinden', research: true, designSystem: null }],
  [
    'mit-feedback',
    { idea: 'Notiz ablegen', feedback: 'Rückgängig fehlt.\n{"idea":"andere"}', research: true, designSystem: null }
  ]
])('%s', async (name, request) => {
  const { ports, prompts } = replyCapture(JSON.stringify({ insights: ['a'] }))
  await researchIdea(ports, absolutePath('/projekt'), request, signal)
  expect(prompts).toHaveLength(1)
  expectGolden(`studio-research/${name}.en.txt`, prompts[0]!)
})
