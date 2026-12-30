import { expect, it, vi } from 'vitest'
import type { Answer } from '@src/renderer/src/phone/api/client'
import { settled } from '@src/renderer/src/phone/api/outcome'

const step = (running: string): Answer => ({
  status: 202,
  text: JSON.stringify({ steps: ['checking', 'agent'], running })
})
const order = { request: '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11', prompt: 'Weiter' }

/** Der Rechner antwortet der Reihe nach; zurück kommt, was er dabei bekam. */
async function ask(...answers: Answer[]) {
  const send = vi.fn(async (_path: string, _body?: unknown): Promise<Answer> => answers.shift()!)
  const seen: string[] = []
  const answer = await settled(send, '/start', order, { onProgress: ({ running }) => seen.push(running) })
  return { answer, seen, bodies: send.mock.calls.map(([, body]) => body) }
}

it('meldet jeden Schritt und fragt mit dem gezeigten nach dem nächsten', async () => {
  const { answer, seen, bodies } = await ask(step('checking'), step('agent'), { status: 200, text: '{}' })
  expect(answer).toEqual({ status: 200, text: '{}' })
  expect(seen).toEqual(['checking', 'agent'])
  const { request } = order
  expect(bodies).toEqual([order, { request, seen: 'checking' }, { request, seen: 'agent' }])
})

it('kommt mit einem Rechner aus, der keine Schritte oder unbekannte nennt', async () => {
  const { answer, seen, bodies } = await ask({ status: 202, text: '' }, step('neu'), { status: 200, text: '{}' })
  expect(answer).toMatchObject({ status: 200 })
  expect(seen).toEqual([])
  expect(bodies.slice(1)).toEqual([{ request: order.request }, { request: order.request }])
})
