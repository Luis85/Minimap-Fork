import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { claudeProjectSlug, nativeFolderFactsReader } from '@src/main/adapters/node-files/native-folder-facts'

let base: string
beforeEach(async () => {
  base = await realpath(await mkdtemp(join(tmpdir(), 'minimap-ort-')))
})
afterEach(async () => {
  await rm(base, { recursive: true, force: true })
})

/** Ein `git`, das nur die gefragten Befehle kennt; alles andere scheitert wie außerhalb eines Repositorys. */
function host(answers: Record<string, string>) {
  return {
    claudeDir: () => join(base, 'claude'),
    runGit: vi.fn(async (args: readonly string[]) => {
      const key = args.filter((arg) => !arg.startsWith('-') && !arg.includes('=')).join(' ')
      const found = Object.entries(answers).find(([command]) => key.endsWith(command))
      return found ? { stdout: found[1], stderr: '', exitCode: 0 } : { stdout: '', stderr: 'fatal', exitCode: 128 }
    })
  }
}
async function memoryOf(root: string) {
  const folder = join(base, 'claude', 'projects', claudeProjectSlug(root), 'memory')
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'MEMORY.md'), '- Notiz\n')
  return join(folder, 'MEMORY.md')
}

it('bildet den Projektordner wie Claude Code', () => {
  expect(claudeProjectSlug('/home/luis/Minimap')).toBe('-home-luis-Minimap')
  expect(claudeProjectSlug('C:\\Projects\\mini_map.v2')).toBe('C--Projects-mini-map-v2')
})

it('liest Repository und Gedächtnis am Hauptordner, auch aus einem Worktree', async () => {
  const main = join(base, 'repo')
  const tree = absolutePath(join(main, '.claude', 'worktrees', 'a'))
  const file = await memoryOf(main)
  const shell = { openPath: vi.fn(async () => null) }
  const git = host({
    'rev-parse': join(main, '.git') + '\n',
    'remote get-url origin': 'git@github.com:MichaelKayos/Minimap.git\n'
  })
  const facts = nativeFolderFactsReader(git, shell)
  expect(await facts.facts('claude', tree)).toEqual({
    repository: { name: 'MichaelKayos/Minimap', url: 'https://github.com/MichaelKayos/Minimap' },
    memory: true
  })
  expect(await facts.openMemory('claude', tree)).toBe(true)
  expect(shell.openPath).toHaveBeenCalledWith(file)
})

it('ohne Git: kein Repository, Gedächtnis am Ordner selbst', async () => {
  const folder = absolutePath(join(base, 'notizen'))
  await memoryOf(folder)
  const facts = nativeFolderFactsReader(host({}), { openPath: async () => null })
  expect(await facts.facts('claude', folder)).toEqual({ memory: true })
})

it('Codex und fehlende Datei: kein Gedächtnis, nichts geöffnet, nichts geschrieben', async () => {
  const folder = absolutePath(join(base, 'leer'))
  await memoryOf(folder)
  const shell = { openPath: vi.fn(async () => null) }
  const facts = nativeFolderFactsReader(host({}), shell)
  expect(await facts.facts('codex', folder)).toEqual({ memory: false })
  expect(await facts.openMemory('codex', folder)).toBe(false)
  expect(await facts.facts('claude', absolutePath(join(base, 'anders')))).toEqual({ memory: false })
  expect(shell.openPath).not.toHaveBeenCalled()
  expect(await readdir(join(base, 'claude', 'projects'))).toEqual([claudeProjectSlug(folder)])
})
