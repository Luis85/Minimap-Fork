/** Was die Projektkarte und die Features von unveränderten Akten lesen (remote-control/538): je Durchgang nichts. */
import * as v from 'valibot'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createRecordFeatures } from '@src/main/pull-requests/record-features'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { branchName } from '@src/shared/git/checkout-ids'
import { memoryFiles } from '@tests/fakes/memory-files'
import { pull, repository } from '@tests/fakes/watched-pulls'
import { followedMap, gitWithTrees } from './passes.testutil'
import { recorded } from '@tests/support/pull-request-records'

const trees = {
  main: absolutePath('/shop'),
  'feature/pr-a': absolutePath('/shop-a'),
  'feature/pr-b': absolutePath('/shop-b'),
  'feature/pr-c': absolutePath('/shop-c')
}
const ids = ['pr-a', 'pr-b', 'pr-c']
const RECORDS = '.minimap/pull-requests/'

/** Vier Arbeitskopien mit denselben drei Akten; `reads` sind die gelesenen, je Durchgang geleert. */
function setup() {
  const copies = new Map(
    Object.values(trees).map((path) => [path, memoryFiles(Object.assign({}, ...ids.map((id) => recorded(id).file)))])
  )
  const at = (folder: AbsolutePath) => copies.get(folder)!
  const reads: string[] = []
  const files: ReturnType<typeof memoryFiles> = {
    ...at(trees.main),
    list: (folder, ...rest) => at(folder).list(folder, ...rest),
    readText(folder, path, ...rest) {
      if (path.startsWith(RECORDS)) reads.push(`${folder}/${path.slice(RECORDS.length)}`)
      return at(folder).readText(folder, path, ...rest)
    }
  }
  /** Was dieser Durchgang las. */
  async function during(pass: () => Promise<unknown>) {
    reads.length = 0
    await pass()
    return [...reads]
  }
  const change = (folder: AbsolutePath, id: string) =>
    at(folder).update(
      folder,
      entryPath(`${RECORDS}${id}.md`),
      () => recorded(id, { title: 'Neu' }).file[`${RECORDS}${id}.md`]!
    )
  return { files, during, change }
}

it('ohne Änderung liest die Karte keine Akte noch einmal, nach einer Änderung nur diese', async () => {
  const { files, during, change } = setup()
  const map = await followedMap(files, trees)
  onTestFinished(map.stop)
  const quiet = [await during(map.next), await during(map.next), await during(map.next)]
  expect(quiet.map((reads) => reads.length)).toEqual([0, 0, 0])
  await change(trees['feature/pr-b'], 'pr-b')
  expect(await during(map.next)).toEqual(['/shop-b/pr-b.md'])
  expect(await during(map.next)).toEqual([])
})

it('die Features lesen ohne Änderung nichts, auch wenn zwei Umgebungen dieselben Arbeitskopien haben', async () => {
  const { files, during, change } = setup()
  const features = createRecordFeatures({ files, git: gitWithTrees(trees), backlogOf: async () => '.scratch' })
  const pulls = ids.map((id, i) => ({ ...pull(i + 1), branch: v.parse(branchName, `feature/${id}`) }))
  const both = async () => {
    for (const root of [trees.main, trees['feature/pr-a']]) await features.refresh(root, { repository, pulls })
  }
  await both()
  const quiet = [await during(both), await during(both)]
  expect(quiet.map((reads) => reads.length)).toEqual([0, 0])
  await change(trees['feature/pr-a'], 'pr-c')
  expect(await during(both)).toEqual(['/shop-a/pr-c.md'])
})

it('jedes Lesen der Karte trägt in der Aufzeichnung einen Namen', async () => {
  const names: string[] = []
  const log = {
    error: vi.fn(),
    during: <T>(name: string, run: () => T): T => (names.push(name), run())
  }
  const map = await followedMap(setup().files, trees, log)
  onTestFinished(map.stop)
  names.length = 0
  await map.next()
  expect(names).toEqual(['project-map.read'])
})

it('ein Durchgang gilt erst mit seinem ausgelieferten Bild als abgewartet, auch auf einem langsamen Rechner', async () => {
  const { files, change } = setup()
  const map = await followedMap(files, trees, undefined, 60)
  onTestFinished(map.stop)
  await map.next()
  await change(trees['feature/pr-b'], 'pr-b')
  await map.next()
  expect(map.shown()).toContain('Neu')
})
