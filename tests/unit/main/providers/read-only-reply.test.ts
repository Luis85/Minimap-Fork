/**
 * Grenze der Prompts nur lesender Antworten über den Schutzsatz (cli-aufrufe/22): 60 000 UTF-8-Bytes wie bisher; was
 * darüber liegt, geht nicht an den Anbieter und heißt für Studio und Workflow-Assistent `invalid`.
 */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { readOnlyReply } from '@src/main/providers/read-only-reply'
import { replyCapture } from '@tests/unit/main/prompts/recordings/reply-capture'

const send = async (prompt: string) => {
  const { ports, prompts } = replyCapture()
  const result = await readOnlyReply(
    ports,
    absolutePath('/projekt'),
    'studio-research',
    prompt,
    new AbortController().signal
  )
  return { result, prompts }
}

it('nimmt einen Prompt von genau 60 000 Bytes, gemessen in UTF-8', async () => {
  const prompt = 'ö'.repeat(30_000)
  const { result, prompts } = await send(prompt)
  expect(result).toEqual({ body: '{}' })
  expect(prompts).toEqual([prompt])
})

it('weist einen Prompt über 60 000 Bytes ab, ohne den Anbieter zu fragen', async () => {
  const { result, prompts } = await send('ö'.repeat(30_000) + 'x')
  expect(result).toEqual({ reason: 'invalid' })
  expect(prompts).toEqual([])
})

it('lässt Steuerzeichen, die JSON stehen lässt, wie bisher durch: geprüft wird nur die Grenze', async () => {
  const prompt = JSON.stringify({ idea: 'Notiz\u0085ablegen' })
  const { result, prompts } = await send(prompt)
  expect(result).toEqual({ body: '{}' })
  expect(prompts).toEqual([prompt])
})
