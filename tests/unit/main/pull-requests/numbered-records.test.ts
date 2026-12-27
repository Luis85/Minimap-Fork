/** Ziffern in Textfeldern über den PR-Dienst an einer echten Datei lesen und schreiben (E307). */
import { mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { createPullRequests } from '@src/main/pull-requests'
import { parseRecord } from '@src/shared/pull-request-record'
import { fieldText, textFields } from '../../shared/numbered-head.testutil'
import { id, setup } from './unsavable.testutil'
import { exec, ok, repo } from './repo'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-ziffern-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

it('liest Branch und langen Titel als Text und bewahrt die unbekannte Zahl beim Stufenwechsel', async () => {
  const { text, write, shown, change, now } = await setup('eigen: 1.10', {}, folder)
  const source = text.replace(/^branch: .*$/m, 'branch: 0042').replace(/^title: .*$/m, 'title: 12345678901234567890')
  await write(source)
  const { item } = await shown()
  expect(item).toMatchObject({ branch: '0042', title: '12345678901234567890' })
  expect(item).not.toHaveProperty('damage')
  expect(await change({ kind: 'stage', id, stage: 'in-review' })).toHaveProperty('value')
  const saved = (await now())!
  expect(saved).toContain('\neigen: 1.10\n')
  expect(parseRecord(saved)?.item).toMatchObject({ branch: '0042', title: '12345678901234567890' })
})

it('unterscheidet eine beschädigte Akte für 0042 von einer für 42', async () => {
  const { text, write, shown, change, now, service } = await setup('eigen: 1.10', {}, folder)
  const source = text.replace(/^branch: .*$/m, 'branch: 0042').replace(/^title: .*$/m, 'title: 1.10')
  await write(source)
  expect((await shown()).item.damage).toMatchObject({
    kind: 'not-valid',
    field: 'title',
    file: `.minimap/pull-requests/${id}.md`
  })
  expect(await service.permits(folder, '0042')).toMatchObject({ reason: 'damaged', damage: { field: 'title' } })
  expect(await service.permits(folder, '42')).toEqual({ value: true })
  expect(await change({ kind: 'stage', id, stage: 'in-review' })).toEqual({ reason: 'damaged' })
  expect(await now()).toBe(source)
})

it('schreibt Ziffern in Listen als Text und behält fremde Zahlen samt Vorzeichen und Typ', async () => {
  const { text, write, change, now } = await setup(
    'eigen: [-0, 00, .NaN, .Inf, -.Inf, null, "0042", "1.10"]',
    {},
    folder
  )
  const source = text
    .replace(/^assignees: .*$/m, 'assignees: [5, 0042]')
    .replace(/^collaborators: .*$/m, 'collaborators: [0008]')
    .replace(/^claim:\n/m, 'claim:\n  pending_assignees: [0007]\n')
    .replace(/^blocked_by: .*$/m, 'blocked_by: [{ref: 0009}]')
  await write(source)
  for (const stage of ['in-review', 'design'] as const)
    expect(await change({ kind: 'stage', id, stage })).toHaveProperty('value')
  const saved = (await now())!
  const record = parseRecord(saved)
  expect(record?.item).toMatchObject({ assignees: ['5', '0042'], contributors: ['0008'], blockers: ['0009'] })
  expect(record?.claim?.pending_assignees).toEqual(['0007'])
  expect(record?.head['eigen']).toEqual([-0, 0, NaN, Infinity, -Infinity, null, '0042', '1.10'])
  expect(saved).toMatch(/\neigen:\n  - -0\n  - 00\n  - \.NaN\n  - \.Inf\n  - -\.Inf\n/)
})

it.each(textFields('0042'))(
  'liest reine Ziffern in %s und hält sie beim Speichern als Text',
  async (field, from, to) => {
    const { text, write, shown, change } = await setup('eigen: 1.10', {}, folder)
    const file = (name: string) => join(folder, '.minimap', 'pull-requests', `${name}.md`)
    const name = field === 'id' ? '0042' : id
    await write(text.replace(from, to))
    if (name !== id) await rename(file(id), file(name))
    expect((await shown()).item).toMatchObject({ id: name, local: true })
    expect((await shown()).item).not.toHaveProperty('damage')
    expect(await change({ kind: 'stage', id: name, stage: 'in-review' })).toHaveProperty('value')
    expect(fieldText(await readFile(file(name), 'utf8'), field)).toBe('0042')
  }
)

it.each(textFields('1.10'))(
  'nennt Feld und Datei bei einer Zahl in %s und lässt die Akte unverändert',
  async (field, from, to) => {
    const { text, write, shown, change, now } = await setup('eigen: bleibt', {}, folder)
    const source = text.replace(from, to)
    await write(source)
    expect((await shown()).item.damage).toMatchObject({
      kind: 'not-valid',
      field,
      file: `.minimap/pull-requests/${id}.md`
    })
    expect(await change({ kind: 'stage', id, stage: 'in-review' })).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(source)
  }
)

it('ordnet 0042 der echten Git-Arbeitskopie zu und legt daneben keine zweite Akte an', async () => {
  const { root, parts, contextId } = await repo(folder)
  const git = (...args: string[]) => exec('git', args, { cwd: root })
  const digits = absolutePath(join(folder, 'ziffern'))
  const other = absolutePath(join(folder, 'andere'))
  await git('worktree', 'add', '-q', digits, '-b', '0042')
  await git('worktree', 'add', '-q', other, '-b', '42')
  parts.git.nativeFolders.list = async () => ({
    value: [root, digits, other].map((path) => ({ path, key: path, busy: false }))
  })
  const directory = join(root, '.minimap', 'pull-requests')
  await mkdir(directory, { recursive: true })
  const file = join(directory, `${id}.md`)
  const source = `---\nschema_version: 3\nid: ${id}\ntitle: Alt\nbranch: 0042\nbase: main\n---\n\n# Alt\n`
  await writeFile(file, source)
  const service = createPullRequests(parts)
  expect(ok(await service.list(root)).items).toMatchObject([{ id, branch: '0042', worktree: digits }])
  const before = (await git('worktree', 'list', '--porcelain')).stdout
  expect(
    await service.create(root, { contextId, branch: '0042', base: 'main', title: 'Neu', description: '', tickets: [] })
  ).toEqual({ reason: 'conflict' })
  expect((await git('worktree', 'list', '--porcelain')).stdout).toBe(before)
  expect(await readFile(file, 'utf8')).toBe(source)
})
