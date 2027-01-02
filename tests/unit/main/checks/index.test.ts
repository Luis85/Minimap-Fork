import { expect, it } from 'vitest'
import { readProjectChecks } from '@src/main/checks'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/projekt')

it('ein Projekt ohne den Ordner hat keine Checks', async () => {
  expect(await readProjectChecks(memoryFiles({ 'README.md': '' }), root)).toEqual({
    checks: [],
    remotes: [],
    groups: [],
    problems: []
  })
})

it('liest die Definitionen, übergeht andere Dateien und meldet ein fehlendes Skript', async () => {
  const files = memoryFiles({
    '.minimap/checks/lint.mjs': '',
    '.minimap/checks/lint.yaml': 'run: .minimap/checks/lint.mjs',
    '.minimap/checks/tests.yaml': 'run: fehlt.mjs',
    '.minimap/checks/zu-gross.yaml': '#'.repeat(70_000)
  })
  const read = await readProjectChecks(files, root)
  expect(read).toMatchObject({ checks: [{ check: { name: 'lint' }, definition: { id: 'checks:lint' } }] })
  expect('problems' in read && read.problems).toEqual([
    { file: 'zu-gross.yaml', reason: 'unreadable' },
    { file: 'tests.yaml', field: 'run', reason: 'script' }
  ])
})

it('nimmt keinen Verweis als Skript', async () => {
  const files = memoryFiles({ 'a.mjs': '', '.minimap/checks/a.yaml': 'run: a.mjs' })
  files.kind = async () => 'link'
  expect(await readProjectChecks(files, root)).toMatchObject({ checks: [], problems: [{ reason: 'script' }] })
})
