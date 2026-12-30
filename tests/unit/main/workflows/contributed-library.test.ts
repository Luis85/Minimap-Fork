/** Beigetragene Fassungen in der Bibliothek (ADR 0068): auffindbar wie veröffentlichte, nur lesbar, ohne Datei. */
import { expect, it } from 'vitest'
import { createWorkflowLibrary } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { contributedFile } from '@src/shared/workflows/contributed'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { memoryFiles } from '@tests/fakes/memory-files'

const box = { x: 0, y: 0, width: 40, height: 40 }
const lint: WorkflowDefinition = {
  ...{ id: 'probe:lint', name: 'Lint', version: 'v1', lanes: [] },
  nodes: [
    { ...box, id: 's', kind: 'start' },
    { ...box, id: 'e', kind: 'end' }
  ],
  flows: [{ id: 'f', sourceId: 's', targetId: 'e' }]
}
const file = contributedFile({ id: 'probe:lint', version: 'v1' })
const root = absolutePath('/projekt')

it('Liste, Datei und Fassung nennen sie; eine andere Fassung gibt es nicht', async () => {
  const library = createWorkflowLibrary(memoryFiles({}), root, () => [async () => [lint]])
  expect(await library.list()).toMatchObject({ items: [{ id: 'probe:lint', version: 'v1', file }], problems: [] })
  expect(await library.open({ file })).toMatchObject({ file, definition: lint })
  expect(await library.version({ id: 'probe:lint', version: 'v1' })).toMatchObject({ file, revision: 'v1' })
  expect(await library.version({ id: 'probe:lint', version: 'v2' })).toMatchObject({ reason: 'binding' })
})

it('nichts ändert oder löscht sie, und keine Datei entsteht', async () => {
  const files = memoryFiles({})
  const library = createWorkflowLibrary(files, root, () => [async () => [lint]])
  const base = { file, revision: 'v1' }
  for (const answer of [
    await library.save({ ...base, definition: lint }),
    await library.archive({ ...base, archived: true }),
    await library.rename({ ...base, next: 'Lint.bpmn' }),
    await library.publish({ ...base, version: 'v2' }),
    await library.remove(base)
  ])
    expect(answer).toMatchObject({ reason: 'immutable' })
  expect(await createWorkflowLibrary(files, root).list()).toEqual({ items: [], problems: [] })
})

it('gelesen wird jedes Mal neu, mit den Dateien des Aufrufers', async () => {
  const files = memoryFiles({ 'a.txt': 'eins' })
  const seen: boolean[] = []
  let running = true
  const library = createWorkflowLibrary(files, root, () =>
    running ? [async (given) => (seen.push('readText' in given), [lint])] : []
  )
  expect(await library.list()).toMatchObject({ items: [{ id: 'probe:lint' }] })
  running = false
  expect(await library.list()).toMatchObject({ items: [] })
  expect(seen).toEqual([true])
})

it('eine genau genannte Fassung findet sich auch in einem Worktree, die Liste nennt sie nicht (checks/13)', async () => {
  const tree = absolutePath('/projekt-fix')
  const changed = { ...lint, version: 'v2' }
  const of = async (_files: unknown, folder: string) => [folder === tree ? changed : lint]
  const library = createWorkflowLibrary(
    memoryFiles({}),
    root,
    () => [of],
    () => [tree]
  )
  expect(await library.version({ id: 'probe:lint', version: 'v2' })).toMatchObject({ definition: changed })
  expect(await library.version({ id: 'probe:lint', version: 'v3' })).toMatchObject({ reason: 'binding' })
  expect(await library.list()).toMatchObject({ items: [{ version: 'v1' }] })
})
