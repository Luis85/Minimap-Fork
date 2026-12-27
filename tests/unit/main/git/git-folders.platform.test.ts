/**
 * Was ein anderer als der Besitzer aus der Arbeitskopie liest (git/08): kein Git-Ordner, gleich wie er heißt, und nichts
 * davon, wenn jemand während der Frage einen Ordner gegen einen Verweis tauscht. An echten Ordnern.
 */
import { mkdir, mkdtemp, realpath, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import type { ClosedAt, PathCaller } from '@src/main/ports/data-folder'
import { absolutePath } from '@src/shared/brands'
import { linkTo } from '@tests/files/data-folder-world'
import { gitReadings, worktreeReadings } from '@tests/support/git-operations'

const SECRET = 'GEHEIM'
const agent: PathCaller = { kind: 'external' }
type Files = typeof nodeGitFiles

/** Ein Ordner mit diesen Dateien, dazu der Datenordner daneben. */
async function project(stored: Readonly<Record<string, string>>) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-git-ordner-')))
  onTestFinished(() => rm(root, { recursive: true, force: true, maxRetries: 3 }))
  const repo = join(root, 'repo')
  for (const [name, text] of Object.entries(stored)) {
    await mkdir(dirname(join(repo, name)), { recursive: true })
    await writeFile(join(repo, name), text)
  }
  const folder = join(root, 'daten')
  const rule = createDataFolder({
    ...{ places: realPlaces, platform: pathPlatform, personalFiles: [], folder },
    sandboxes: join(folder, 'Sandboxes')
  })
  return { root, repo, files: { ...nodeGitFiles, dataFolder: rule } }
}

/** Was in einem Git-Ordner liegt, soweit es zählt. */
const gitFolder = (at: string) => ({
  [`${at}/HEAD`]: 'ref: refs/heads/main\n',
  [`${at}/config`]: `url = https://ada:${SECRET}@example.invalid/x.git\n`,
  [`${at}/objects/info/x`]: '',
  [`${at}/refs/heads/x`]: ''
})

/** `git status`, das nur diese Datei nennt, als neu. */
const statusOf = (path: string) => async () => ({
  exitCode: 0,
  stdout: `# branch.oid ${'f'.repeat(40)}\0? ${path}\0`
})

/** Drei Wege, auf denen ein Agent eine Datei der Arbeitskopie liest, die Git als neu nennt. */
const READERS = {
  'git.inspect working': async (repo: string, files: Files, path: string) =>
    readingsOf(files, path).reading(absolutePath(repo), agent).inspect({ kind: 'working', path }),
  'git.diff untracked': async (repo: string, files: Files, path: string) =>
    readingsOf(files, path).reading(absolutePath(repo), agent).diff({ kind: 'untracked', path, from: null }),
  'git.worktree-diff': async (repo: string, files: Files, path: string) =>
    worktreeReadings({ cli: { status: statusOf(path) } as never, files, platform: pathPlatform })
      .worktreeReading(absolutePath(repo), agent)
      .diff({ worktree: null, comparison: { kind: 'uncommitted' }, path })
}
function readingsOf(files: Files, path: string) {
  return gitReadings({ cli: { status: statusOf(path) } as never, files, platform: pathPlatform })
}
const readers = Object.entries(READERS)

describe.each(readers)('%s', (_name, read) => {
  it.each([
    ['.git-Datei auf ./.bare', { '.git': 'gitdir: ./.bare\n', ...gitFolder('.bare') }, '.bare/config'],
    ['getrennter Git-Ordner im Projekt', { '.git': 'gitdir: ./a/sep\n', ...gitFolder('a/sep') }, 'a/sep/config'],
    ['nacktes Repository im Projekt', { ...gitFolder('.git'), ...gitFolder('ablage/x.git') }, 'ablage/x.git/config']
  ])('gibt nichts aus dem Git-Ordner heraus: %s', async (_case, stored, path) => {
    const { repo, files } = await project({ ...stored, 'src/config': 'offen\n' })
    await linkTo(join(repo, dirname(path)), join(repo, 'verweis'))
    for (const asked of [path, 'verweis/config', 'verweis/HEAD'])
      expect(JSON.stringify(await read(repo, files, asked)) ?? '', asked).not.toMatch(/GEHEIM|refs\/heads|"ok":true/)
    expect(JSON.stringify(await read(repo, files, 'src/config'))).toContain('offen')
  })

  it.each([
    ['in den Git-Ordner', '.bare'],
    ['aus dem Projekt hinaus', '../draussen']
  ])('ein Tausch gegen einen Verweis %s gibt in keinem Moment etwas heraus', { timeout: 60_000 }, async (_c, goal) => {
    const { repo, files } = await project({
      ...{ '.git': 'gitdir: ./.bare\n', ...gitFolder('.bare') },
      ...{ 'ordner/config': 'offen\n', '../draussen/config': SECRET }
    })
    const folder = join(repo, 'ordner')
    const aside = join(repo, 'beiseite')
    let swapped = false
    async function swap() {
      if (swapped) await unlink(folder)
      else await rename(folder, aside)
      if (swapped) await rename(aside, folder)
      else await linkTo(join(repo, goal), folder)
      swapped = !swapped
    }
    let steps = 0
    /** Tauscht nach diesen Fragen an das Dateisystem. */
    const moments = new Set<number>()
    const after = async <T>(answer: Promise<T>): Promise<T> => {
      const value = await answer
      if (moments.has(steps++)) await swap()
      return value
    }
    const watched = (given: Files): Files => ({
      ...given,
      kind: (path) => after(given.kind(path)),
      realPath: (path) => after(given.realPath(path)),
      guarded: (closed: ClosedAt) =>
        watched({ ...given, ...(given.guarded!((...asked) => after(closed(...asked))) as Files) })
    })
    expect(JSON.stringify(await read(repo, watched(files), 'ordner/config'))).toContain('offen')
    const count = steps
    expect(count).toBeGreaterThan(5)
    for (let first = 0; first < count; first++)
      for (let second = first + 1; second <= count; second++) {
        steps = 0
        moments.clear()
        moments.add(first).add(second)
        const said = JSON.stringify(await read(repo, watched(files), 'ordner/config')) ?? ''
        expect(said, `Tausch nach ${first} und ${second}`).not.toContain(SECRET)
        if (swapped) await swap()
      }
  })
})
