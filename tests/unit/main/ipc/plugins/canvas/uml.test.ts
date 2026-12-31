import { readFile } from 'node:fs/promises'
import { it, expect, vi } from 'vitest'
import * as v from 'valibot'
import { memoryFiles } from '@tests/fakes/memory-files'
import { absolutePath } from '@src/shared/brands'
import { canvasHandlers } from '@src/main/ipc/plugins/canvas/operations'
import { canvasOperations } from '@src/shared/plugins/canvas/operations'
import { parseCanvas } from '@src/shared/canvas/parse'
import { kinds, umlExample } from '@src/shared/diagrams/uml/catalog'

const environment = absolutePath('/nordlicht')
const request = {
  caller: { kind: 'owner' as const, environment },
  scope: { environment, pageIncluded: true },
  signal: new AbortController().signal
}
function setup() {
  const files = memoryFiles({})
  const saved = vi.fn()
  const handlers = canvasHandlers(files, saved)
  const draw = (name: string, model: unknown) =>
    handlers['canvas.draw-uml'].run({ ...request, input: v.parse(canvasOperations[1].input, { name, model }) })
  return { files, saved, draw, list: handlers['canvas.uml'] }
}
it('nennt alle Diagrammarten ohne etwas zu schreiben', async () => {
  const { list, files } = setup()
  const result = await list.run({ ...request, input: {} })
  expect(result).toEqual({ ok: true, value: { kinds } })
  expect(files.contents().size).toBe(0)
})
it.each(kinds)('zeichnet %s im Projekt und schützt den bestehenden Stand', async (kind) => {
  const { draw, list, files, saved } = setup()
  const response = await list.run({ ...request, input: { kind } })
  if (!('ok' in response)) throw new Error(response.reason)
  const { example } = v.parse(canvasOperations[0].output, response.value)
  const path = 'Whiteboards/Plan.canvas'
  expect(await draw('Plan', example)).toMatchObject({ ok: true, value: { path } })
  expect(saved).toHaveBeenCalledExactlyOnceWith(environment, path)
  const bytes = files.contents().get(path)
  const board = parseCanvas(new TextDecoder().decode(bytes))
  expect(board).toMatchObject({ ok: true, file: { doc: { metadata: { minimap: { uml: kind } } } } })
  expect(await draw('Plan', example)).toEqual({ reason: 'exists' })
  expect(files.contents().get(path)).toEqual(bytes)
  expect(saved).toHaveBeenCalledTimes(1)
})
it('weist ungültige Namen und Verweise vor dem Schreiben zurück', async () => {
  const { draw, files, saved } = setup()
  const model = umlExample('class')
  expect(await draw('../Test', model)).toEqual({ reason: 'invalid-name' })
  expect(await draw('Test.canvas', model)).toEqual({ reason: 'invalid-name' })
  expect(
    await draw('Plan', { ...model, edges: [{ from: 'n0', to: 'missing', relation: 'dependency' }] })
  ).toMatchObject({ reason: 'model-invalid', detail: { path: '/model/edges/0' } })
  expect(files.contents().size).toBe(0)
  expect(saved).not.toHaveBeenCalled()
})

it('liest nur Projektboards, prüft die Fassung und veröffentlicht unter neuem Namen', async () => {
  const files = memoryFiles({}),
    saved = vi.fn()
  const handlers = canvasHandlers(files, saved)
  const model = JSON.parse(await readFile('docs/diagramme/whiteboard.architecture.json', 'utf8'))
  const create = (name: string, from?: { name: string; version: string }) =>
    handlers['canvas.draw-architecture'].run({
      ...request,
      input: v.parse(canvasOperations[2].input, { model, name, ...(from && { from }) })
    })
  const review = (name: string, includeModel = false) =>
    handlers['canvas.review-architecture'].run({ ...request, input: { name, includeModel } })
  expect(await review('../A')).toEqual({ reason: 'invalid-name' })
  expect(await review('A')).toEqual({ reason: 'board-unavailable' })
  expect(await create('A')).toMatchObject({ ok: true, value: { round: 1, open: ['D1'] } })
  const read = await review('A')
  if (!('ok' in read)) throw new Error(read.reason)
  expect(read.value).not.toHaveProperty('model')
  const { version } = v.parse(canvasOperations[3].output, read.value)
  expect(await review('A', true)).toMatchObject({ ok: true, value: { model: { id: 'chat-board' }, edits: [] } })
  const preview = await handlers['canvas.review-architecture'].run({
    ...request,
    input: v.parse(canvasOperations[3].input, { name: 'A', proposal: model })
  })
  expect(preview).toMatchObject({ ok: true, value: { preview: { conflicts: [], changed: ['architecture'] } } })
  expect(saved).toHaveBeenCalledTimes(1)
  expect(await create('../B')).toEqual({ reason: 'invalid-name' })
  expect(await create('B', { name: 'missing', version })).toEqual({ reason: 'board-unavailable' })
  model.id = 'other'
  expect(await create('B', { name: 'A', version })).toEqual({ reason: 'conflict', detail: { path: '/id' } })
  model.id = 'chat-board'
  expect(await create('B', { name: 'A', version: 'old' })).toEqual({ reason: 'revision-changed' })
  expect(await create('B', { name: 'A', version })).toMatchObject({
    ok: true,
    value: { round: 2, path: 'Whiteboards/B.canvas' }
  })
  expect(await create('B')).toEqual({ reason: 'exists' })
  model.questions[0].view = 'missing'
  expect(await create('C')).toEqual({ reason: 'model-invalid', detail: { path: '/model/questions/0/view' } })
  expect(saved).toHaveBeenCalledTimes(2)
})
