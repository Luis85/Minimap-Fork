// Der Zielordner einer Kopie in einen Worktree (agenten-zugriff/65, M2-84): Wird er gleich nach dem Anlegen gegen einen
// Verweis aus dem Baum hinaus getauscht, entsteht dort nichts, auch wenn der Ort dahinter offen ist.
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { agentView } from '@src/main/ports/data-folder'
import { dataFolderWorld, linkTo, type DataFolderWorld } from '@tests/files/data-folder-world'

const { after } = vi.hoisted(() => ({ after: { made: async () => {} } }))
vi.mock('@src/main/adapters/node-files/make-folders', async (original) => {
  const { makeFolders } = await original<typeof import('@src/main/adapters/node-files/make-folders')>()
  return {
    makeFolders: async (...args: Parameters<typeof makeFolders>) => {
      const made = await makeFolders(...args)
      await after.made()
      return made
    }
  }
})

let world: DataFolderWorld | undefined
afterEach(async () => {
  after.made = async () => {}
  await world?.dispose()
  world = undefined
})

it.each(['copyFile', 'copyPlainFile'] as const)('%s', async (way) => {
  world = await dataFolderWorld('above', {}, { beside: { 'quelle.md': 'offen' } })
  const [tree, elsewhere] = [join(world.root, 'baum'), join(world.root, 'woanders')]
  await Promise.all([mkdir(tree), mkdir(elsewhere)])
  await writeFile(join(elsewhere, 'da.md'), 'bleibt')
  const files = agentView({ ...nodeGitFiles, dataFolder: world.rule })
  const from = join(world.environment, 'quelle.md')

  expect(await files[way](from, join(tree, 'offen', 'neu.md'), tree)).toBe('copied')
  expect(await files[way](from, join(tree, 'oben.md'), tree)).toBe('copied')

  after.made = async () => {
    await rename(join(tree, 'unten'), join(tree, 'beiseite'))
    await linkTo(elsewhere, join(tree, 'unten'))
  }
  expect(await files[way](from, join(tree, 'unten', 'neu.md'), tree)).not.toBe('copied')
  expect(await readdir(elsewhere)).toEqual(['da.md'])
  expect(await readFile(join(elsewhere, 'da.md'), 'utf8')).toBe('bleibt')
})
