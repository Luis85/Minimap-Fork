/**
 * Geschlossene YAML-Flusszuordnungen mit einem doppelten Schlüssel (E298). Die wirklichen
 * Branches bleiben gesperrt, auch wenn ein Name im Quelltext nur als Escape vorkommt.
 */
import { expect, it } from 'vitest'
import { file, project, root, second } from './second-record-project.testutil'

const flow = (fields: string) =>
  `---\n{schema_version: 3, id: pr-alt, title: Alt, title: Neu, ${fields}, base: main, extra: {branch: fremd}} # branch: fremd\n---\n\n# Alt\n`

it.each([
  ['branch: 0042', ['0042']],
  ['branch: 1.10', ['1.10']],
  ['branch: 1234e5', ['1234e5']],
  ['branch: !!int 0042', ['0042']],
  ['branch: !!str 0042', ['0042']],
  ['branch: feature/csv', ['feature/csv']],
  ['branch: "feat\\U00000075re/csv"', ['feature/csv']],
  ['branch: "\\U00000030042"', ['0042']],
  ['branch: 0042, branch: 1234e5', ['0042', '1234e5']]
] as const)('sperrt im Flow-Kopf nur direkt genannte Branches bei %s', async (fields, names) => {
  const { service, create, stored, assign, createWorktree } = project({ [file]: flow(fields) })
  const before = stored()
  expect.soft(await service.list(root)).toMatchObject({ value: { lockedBranches: [...names] } })
  expect.soft(await service.permits(root, 'fremd')).toHaveProperty('value')
  for (const name of names) {
    const refusal = { reason: 'damaged', damage: { file, kind: 'duplicate-key' } }
    expect.soft(await service.permits(root, name)).toMatchObject(refusal)
    expect.soft(await create(name)).toMatchObject(refusal)
    expect.soft(await create(name, { reuse: true })).toMatchObject(refusal)
  }
  expect.soft(stored()).toBe(before)
  expect.soft(assign).not.toHaveBeenCalled()
  expect(createWorktree).not.toHaveBeenCalled()
})

const appHead = (head: string) => `---\n${head}\n---\n\n# Alt\n`
const appMap = String.raw`{schema_version: 3, id: pr-alt, title: Alt, title: Neu, branch: "feat\U00000075re/csv", stage: design, base: main, extra: {branch: fremd}}`
const appBlock = [
  'schema_version: 3',
  'id: pr-alt',
  'title: Alt',
  String.raw`"br\x61nch": "feat\U00000075re/csv"`,
  'stage: design',
  'base: main',
  'title: Neu',
  'extra: {branch: fremd}'
].join('\n')

it.each([
  ['Tag !!map', `!!map ${appMap}`],
  ['maskierter Blockschlüssel', appBlock],
  ['Kommentar nach ...', `${appMap}\n...\n# branch: fremd`]
])('sperrt den Branch im anders geschriebenen YAML-Kopf bei %s (E298)', async (_, head) => {
  const { service, create, stored, assign, createWorktree } = project({ [file]: appHead(head) })
  const before = stored()
  const branch = 'feature/csv'
  const refusal = { reason: 'damaged', damage: { file, kind: 'duplicate-key' } }
  expect.soft(await service.list(root)).toMatchObject({ value: { lockedBranches: [branch] } })
  expect.soft(await service.permits(root, 'fremd')).toHaveProperty('value')
  expect.soft(await service.permits(root, branch)).toMatchObject(refusal)
  expect.soft(await create(branch)).toMatchObject(refusal)
  expect.soft(stored()).toBe(before)
  expect.soft(assign).not.toHaveBeenCalled()
  expect(createWorktree).not.toHaveBeenCalled()
})

it.each([
  ['second-document', false],
  ['second-document', true],
  ['duplicate-key', false],
  ['duplicate-key', true]
] as const)('sperrt den Branch vor dem Folgedokument bei %s (Wiederverwendung %s)', async (kind, reuse) => {
  const extra = kind === 'duplicate-key' ? ', title: Neu' : ''
  const branch = 'feature/csv'
  const first = `{schema_version: 3, id: pr-alt, title: Alt, stage: design, base: main, branch: ${branch}, local_merged_at: 1234e5${extra}}`
  const text = appHead(`${first}\n...\n--- # second\nid: foreign\nbranch: other\ngithub:\n  number: 87`)
  const { service, create, stored, assign, createWorktree } = project(
    { [file]: text },
    reuse ? [[second, {}, branch]] : []
  )
  const before = stored()
  const refusal = { reason: 'damaged', damage: { file, kind } }
  expect.soft(await service.list(root)).toMatchObject({ value: { lockedBranches: [branch] } })
  expect.soft(await service.permits(root, 'other')).toHaveProperty('value')
  expect.soft(await service.permits(root, branch)).toMatchObject(refusal)
  expect.soft(await create(branch, { reuse })).toMatchObject(refusal)
  expect.soft(stored()).toBe(before)
  expect.soft(assign).not.toHaveBeenCalled()
  expect(createWorktree).not.toHaveBeenCalled()
})
