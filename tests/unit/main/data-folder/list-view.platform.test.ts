/**
 * Die Sicht für eine lange Liste (performance/18): Sie sieht je Ordner einmal nach und muss trotzdem für jeden Pfad
 * dasselbe sagen wie der einzelne Blick, auch bei Verweisen und Schreibweisen, die nicht aufgelöst sind.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pathPlatform } from '@src/main/adapters/platform'
import { repositoryView } from '@src/main/git/repository-view'
import {
  dataFolderWorld,
  linkTo,
  OTHER_CALLERS,
  SITUATIONS,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'

const LIMIT = { timeout: 60_000 }
let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

async function opened(situation: Situation) {
  const made = await dataFolderWorld(
    situation,
    { 'ordner/geheim.md': 'x' },
    { beside: { '.git/HEAD': 'ref: refs/heads/main\n', 'src/a.ts': '', 'src/tief/b.ts': '' } }
  )
  world = made
  const viewFor = async (kind: (typeof OTHER_CALLERS)[number]) => {
    const viewer = made.caller(kind)
    return repositoryView(made.environment, { files: made.gitFiles, platform: pathPlatform }, viewer)
  }
  return { ...made, viewFor }
}

describe('forList', () => {
  it.each(SITUATIONS)('sagt für jeden Pfad dasselbe wie der einzelne Blick, Umgebung: %s', LIMIT, async (lage) => {
    const { environment, data, entry, viewFor } = await opened(lage)
    const secret = entry('ordner/geheim.md')
    const folder = secret.slice(0, secret.lastIndexOf('/'))
    await linkTo(data, join(environment, 'src', 'verweis'))
    await linkTo(join(environment, 'src', 'tief'), join(environment, 'src', 'harmlos'))
    const paths = [
      ...[secret, folder, `${folder}/`, `${folder}/neu/noch-tiefer.md`, secret.toUpperCase()],
      ...['src/a.ts', 'src/tief/b.ts', 'src/fehlt.ts', 'fehlt/ganz.md', 'README.md', '', '.', '..'],
      ...['src/verweis', 'src/verweis/ablage/x.md', 'src/harmlos', 'src/harmlos/b.ts'],
      ...[`src/../${secret}`, `./${secret}`, `src//a.ts`, '../anderswo/x', '.git/config'],
      // Namen, die nur in einem Text stehen können.
      ...[`src/${'x'.repeat(300)}`, 'src/a\0.ts', 'src/GEHEIM~1']
    ]
    for (const kind of OTHER_CALLERS) {
      const view = await viewFor(kind)
      const list = view?.forList()
      const [one, many] = await Promise.all([view, list].map((v) => Promise.all(paths.map((p) => v?.shutEntry(p)))))
      expect(many, kind).toEqual(one)
      const [alone, listed] = await Promise.all(
        [view, list].map(async (v) => {
          const checkout = await v?.at(null)
          return Promise.all(paths.map((path) => checkout?.shut(path)))
        })
      )
      expect(listed, kind).toEqual(alone)
    }
  })

  it('sieht je Ordner nur einmal nach, gleich wie viele Pfade darin genannt sind', LIMIT, async () => {
    const { rule, viewFor } = await opened('above')
    const folders = vi.spyOn(rule, 'closedInRepositoryFolder')
    const single = vi.spyOn(rule, 'closedInRepository')
    const list = (await viewFor('device'))!.forList()
    const names = Array.from({ length: 200 }, (_, index) => `src/datei-${index}.ts`)
    for (const _worktree of [1, 2, 3]) await Promise.all(names.map((name) => list.shutEntry(name)))
    expect(folders).toHaveBeenCalledTimes(1)
    expect(single).not.toHaveBeenCalled()
  })

  it(
    'jeder Durchgang sieht neu nach: Ein Verweis in den Datenordner, der dazukommt, ist im nächsten zu',
    LIMIT,
    async () => {
      const { environment, data, viewFor } = await opened('above')
      const view = (await viewFor('device'))!
      await mkdir(join(environment, 'akten'))
      expect(await view.forList().shutEntry('akten/pr.md')).toBe(false)
      await writeFile(join(data, 'pr.md'), 'x')
      await linkTo(join(data, 'pr.md'), join(environment, 'akten', 'pr.md'))
      expect(await view.forList().shutEntry('akten/pr.md')).toBe(true)
    }
  )
})
