/**
 * Ein Ordner in der Liste „Dateien mit Zugangsdaten“ (agenten-zugriff/73, E360) mit echtem `git`: Verschiebt jemand eine
 * Datei heraus, bleibt ihr alter Pfad in Diff, Verlauf, Stash, Herkunft und Pull Request gesperrt.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import { createCommitSuggest } from '@src/main/git/commit-suggest'
import { repositoryView } from '@src/main/git/repository-view'
import { agentView, type PathCaller } from '@src/main/ports/data-folder'
import { cutDiff } from '@src/main/pull-requests/changed-files'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { CredentialFiles } from '@src/shared/credential-files'
import { gitReadings, worktreeReadings } from '@tests/support/git-operations'
import { realGitRepo } from './real-git'

const refused = { ok: false, reason: 'credential-file' }
const LIMIT = { timeout: 60_000 }
const TEXT = Array.from({ length: 12 }, (_line, index) => `GEHEIM ${index}\n`).join('')
const agent: PathCaller = { kind: 'external' }

/** Ein Repository, in dem `teil/secrets/a.txt` und `secrets/a.txt` eingecheckt sind. */
async function repository(list: CredentialFiles = { patterns: ['secrets/'], exceptions: [] }) {
  const { repo, cli, git } = await realGitRepo()
  const dataFolder = createDataFolder({
    credentialFiles: () => list,
    ...{ places: realPlaces, platform: pathPlatform, personalFiles: [] },
    ...{ folder: join(repo, '..', 'daten'), sandboxes: join(repo, '..', 'sandboxes') }
  })
  const files = { ...nodeGitFiles, dataFolder }
  await git('config', 'user.name', 'Ada')
  await git('config', 'user.email', 'ada@example.invalid')
  for (const folder of ['secrets', 'teil/secrets']) {
    await mkdir(join(repo, folder), { recursive: true })
    await writeFile(join(repo, folder, 'a.txt'), TEXT)
  }
  await git('add', '.')
  await git('commit', '-qm', 'eins')
  const readings = gitReadings({ cli, files, platform: pathPlatform })
  const seen = (folder = repo) => readings.reading(absolutePath(folder), agent)
  const view = async (folder = repo) =>
    (await repositoryView(folder, { files, platform: pathPlatform }, agent))!.at(null).then((at) => at!)
  const head = async () => (await git('rev-parse', 'HEAD')).trim()
  const trees = (folder: string) =>
    worktreeReadings({ cli, files, platform: pathPlatform }).worktreeReading(absolutePath(folder), agent)
  return { repo, cli, git, files, seen, trees, view, head }
}

it('der alte Pfad sperrt nach dem Verschieben: vorgemerkt, im Commit, im Stash, in der Herkunft', LIMIT, async () => {
  const { git, seen, head } = await repository()
  const first = await head()
  await git('mv', 'secrets/a.txt', 'offen.txt')
  const moved = { path: 'offen.txt', from: 'secrets/a.txt' }
  expect(await seen().diff({ kind: 'staged', ...moved })).toEqual(refused)
  expect(await seen().diff({ kind: 'staged', path: 'offen.txt', from: null })).toEqual(refused)
  await git('stash')
  const [stash] = (await git('stash', 'list', '--format=%H')).split('\n')
  expect(await seen().diff({ kind: 'stash', index: 0, hash: stash!, ...moved })).toEqual(refused)
  await git('stash', 'pop', '-q', '--index')
  await git('commit', '-qm', 'zwei')
  const second = await head()
  expect(await seen().diff({ kind: 'commit', hash: second, ...moved })).toEqual(refused)
  expect(await seen().diff({ kind: 'commit', hash: first, path: 'secrets/a.txt', from: null })).toEqual(refused)
  expect(await seen().diff({ kind: 'commit', hash: first, path: 'secrets/', from: null })).toMatchObject({ ok: false })
  expect(await seen().inspect({ kind: 'file', hash: first, path: 'secrets/a.txt' })).toEqual(refused)
  expect(await seen().inspect({ kind: 'blame', hash: second, path: 'offen.txt' })).toEqual(refused)
  // Weiter unten im Repository ist es ein gewöhnlicher Ordner.
  const other = { kind: 'file', hash: first, path: 'teil/secrets/a.txt' } as const
  expect(await seen().inspect(other)).toMatchObject({ ok: true, text: TEXT })
})

it('ist nur ein Unterordner geöffnet, zählt der Ordner ab dort und ab dem Repository', LIMIT, async () => {
  const { repo, seen } = await repository()
  await writeFile(join(repo, 'teil/secrets/a.txt'), 'GEHEIM neu\n')
  const path = 'teil/secrets/a.txt'
  expect(await seen(join(repo, 'teil')).diff({ kind: 'unstaged', path, from: null })).toEqual(refused)
  expect(await seen(join(repo, 'teil')).inspect({ kind: 'working', path })).toEqual(refused)
  expect(await seen(join(repo, 'secrets')).inspect({ kind: 'working', path: 'secrets/a.txt' })).toEqual(refused)
  expect(await seen().inspect({ kind: 'working', path })).toMatchObject({ ok: true })
})

it('eine Ausnahme als Pfad gilt ab dem geöffneten Unterordner auch beim Lesen der Arbeitskopie', LIMIT, async () => {
  const { repo, git, files, seen, trees } = await repository({ patterns: ['.env'], exceptions: ['fixtures/.env'] })
  const tree = join(repo, '..', 'baum')
  await git('worktree', 'add', '-q', tree)
  for (const folder of ['teil/fixtures', 'teil/tief/fixtures'])
    for (const root of [repo, tree]) {
      await mkdir(join(root, folder), { recursive: true })
      await writeFile(join(root, folder, '.env'), 'BEISPIEL=1\n')
    }
  const part = join(repo, 'teil')
  const path = 'teil/fixtures/.env'
  expect(await agentView(files, agent).readTextInside(part, 'fixtures/.env', 100)).toBe('BEISPIEL=1\n')
  expect(await seen(part).inspect({ kind: 'working', path })).toMatchObject({ ok: true, text: 'BEISPIEL=1\n' })
  const patch = { ok: true, patch: expect.stringContaining('BEISPIEL') }
  expect(await seen(part).diff({ kind: 'untracked', path, from: null })).toMatchObject(patch)
  const comparison = { kind: 'uncommitted' } as const
  for (const worktree of [null, tree])
    expect(await trees(part).diff({ worktree, comparison, path }), String(worktree)).toMatchObject(patch)
  // Weiter unten beginnt kein Projekt, und ist das Repository selbst geöffnet, gilt sie erst ab dort.
  const deep = 'teil/tief/fixtures/.env'
  expect(await seen(part).inspect({ kind: 'working', path: deep })).toEqual(refused)
  expect(await trees(part).diff({ worktree: tree, comparison, path: deep })).toEqual(refused)
  expect(await seen().inspect({ kind: 'working', path })).toEqual(refused)
})

it('ein Pull Request und eine Notiz nennen die verschobene Datei nur', LIMIT, async () => {
  const { git, view, head } = await repository()
  const base = await head()
  await git('mv', 'secrets/a.txt', 'offen.txt')
  await writeFile(join((await git('rev-parse', '--show-toplevel')).trim(), 'offen.txt'), `${TEXT}GEHEIM neu\n`)
  await git('commit', '-qam', 'zwei')
  const diff = await git('diff', '-M', base, 'HEAD')
  expect(diff).toContain('GEHEIM')
  const cut = await cutDiff({ diff }, await view())
  expect(cut).toMatchObject({ credentialFiles: ['offen.txt'] })
  expect(cut.diff).not.toContain('GEHEIM')
  const { isCredential } = await view()
  expect(['secrets/a.txt', 'teil/secrets/a.txt', 'offen.txt'].map(isCredential)).toEqual([true, false, false])
})

it('der Vorschlag für eine Commit-Nachricht bekommt den Inhalt nicht', LIMIT, async () => {
  const { repo, cli, git, files } = await repository()
  await git('mv', 'secrets/a.txt', 'offen.txt')
  await writeFile(join(repo, 'offen.txt'), `${TEXT}GEHEIM neu\n`)
  await writeFile(join(repo, 'b.txt'), 'gewöhnlich\n')
  await git('add', '.')
  let asked = ''
  const suggest = createCommitSuggest({
    ...{ cli, files, platform: pathPlatform, promptText: catalogueTexts('de') },
    commitTurns: () => async (_folder: unknown, prompt: string) => {
      asked = prompt
      return { ok: false, reason: 'failed' }
    }
  } as never)
  await suggest.suggest(absolutePath(repo), 1, 1)
  expect(asked).toContain('gewöhnlich')
  expect(asked).not.toContain('GEHEIM')
})
