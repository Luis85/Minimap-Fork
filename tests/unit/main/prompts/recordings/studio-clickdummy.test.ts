/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): Clickdummy im Studio, der Prompt von `designPrompt`
 * (`main/studio/ideation.ts`), wie `generateIdea` ihn an `readOnlyReply` gibt. Nur Englisch.
 */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { generateIdea } from '@src/main/studio'
import { expectGolden } from '@tests/unit/shared/prompts/golden'
import { replyCapture } from './reply-capture'

const env = absolutePath('/projekt')
const signal = new AbortController().signal
const request = { idea: 'Notiz "ablegen"\nund wiederfinden', research: true, designSystem: null }

type Rest = Parameters<typeof generateIdea> extends [unknown, unknown, ...infer R] ? R : never

async function captured(...args: Rest) {
  const { ports, prompts } = replyCapture()
  await generateIdea(ports, env, ...args)
  expect(prompts).toHaveLength(1)
  return prompts[0]!
}

it('erste Fassung ohne Designsystem', async () => {
  expectGolden('studio-clickdummy/erste-fassung.en.txt', await captured(request, undefined, signal))
})

it('Überarbeitung mit Feedback und Designsystem', async () => {
  const previous = '<!doctype html><html><body><button>Ablegen</button><script></script></body></html>'
  const system = {
    id: 'kunde',
    design: '# Kunde\n\nPrimärfarbe Blau.',
    css: ':root { --ds-color-primary: #0050b3; }',
    guidanceHash: 'abc'
  }
  const text = await captured({ ...request, feedback: 'Zeige „Gesichert“!' }, previous, signal, system)
  expectGolden('studio-clickdummy/ueberarbeitung-designsystem.en.txt', text)
})
