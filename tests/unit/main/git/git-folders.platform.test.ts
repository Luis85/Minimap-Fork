/**
 * Was ein anderer als der Besitzer aus der Arbeitskopie liest (git/08): kein Git-Ordner, gleich wie er heißt, und nichts
 * davon, wenn jemand während der Frage einen Ordner gegen einen Verweis tauscht. An echten Ordnern.
 */
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { mkdir, mkdtemp, realpath, rename, rm, symlink, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { watchedDoor } from '@src/main/adapters/node-files/door'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { textSeenAt } from '@src/main/adapters/node-files/seen-places'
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
    credentialFiles: () => CREDENTIAL_FILES,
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
  'git.inspect working': async (repo: string, files: Files, path: string, platform = pathPlatform) =>
    readingsOf(files, path, platform).reading(absolutePath(repo), agent).inspect({ kind: 'working', path }),
  'git.diff untracked': async (repo: string, files: Files, path: string) =>
    readingsOf(files, path).reading(absolutePath(repo), agent).diff({ kind: 'untracked', path, from: null }),
  'git.worktree-diff': async (repo: string, files: Files, path: string) =>
    worktreeReadings({ cli: { status: statusOf(path) } as never, files, platform: pathPlatform })
      .worktreeReading(absolutePath(repo), agent)
      .diff({ worktree: null, comparison: { kind: 'uncommitted' }, path })
}
function readingsOf(files: Files, path: string, platform = pathPlatform) {
  return gitReadings({ cli: { status: statusOf(path) } as never, files, platform })
}
/** Dieselben Dateien, gelesen durch die Tür von macOS und Windows: ohne offenen Ordner, mit Vergleich des Griffs. */
const throughWatchedDoor = (files: Files): Files => ({
  ...files,
  guarded: (closed): Files => ({
    ...files,
    // Wie der echte Port den Pfad, wie er dasteht: Aufgelöst wird erst in `textSeenAt`.
    readTextInside: (root, path, maxBytes) => textSeenAt(watchedDoor(closed), join(root, path), maxBytes),
    guarded: (also) =>
      throughWatchedDoor(files).guarded!(async (...asked) => (await closed(...asked)) || also(...asked))
  })
})
/** Hier zählt der Pfad wie auf einem Mac: Einen offenen Ordner gibt es dort nicht. */
const WATCHED = 'git.inspect working, Tür von macOS und Windows'
type Reader = (repo: string, files: Files, path: string) => Promise<unknown>
const readers: [string, Reader, (files: Files) => Files][] = [
  ...Object.entries(READERS).map(([name, read]): [string, Reader, (files: Files) => Files] => [
    name,
    (repo, files, path) => read(repo, files, path),
    (files) => files
  ]),
  [
    WATCHED,
    (repo, files, path) =>
      READERS['git.inspect working'](repo, files, path, pathPlatform === 'win32' ? 'win32' : 'darwin'),
    throughWatchedDoor
  ]
]

/**
 * Was getauscht wird, wohin der Verweis dann führt und was jemand derweil liest. Durch die Tür von macOS und Windows fehlt
 * der fremde Git-Ordner: Ohne offenen Ordner sieht er während der Frage aus wie sein Ersatz (Grenze in git/08).
 */
const SWAPS = [
  ['ein Ordner gegen einen Verweis in den Git-Ordner', 'ordner', '.bare', 'ordner/config'],
  ['ein Ordner gegen einen Verweis aus dem Projekt hinaus', 'ordner', '../draussen', 'ordner/config'],
  ['der Git-Ordner selbst gegen einen Verweis', '.bare', 'ordner', 'verweis/config'],
  ['der Git-Ordner selbst, gelesen in einem Unterordner', '.bare', 'ordner', 'verweis/logs/config'],
  ['ein fremder Git-Ordner gegen einen Verweis', 'fremd', 'ordner', 'nackt/config'],
  ['der Ordner draußen gegen einen Verweis ins Projekt', '../draussen', 'ordner', 'hinaus/config']
] as const

/** Benennt um. Windows lässt es nicht zu, solange jemand den Ordner offen hält: Dann gibt es in diesem Moment keinen Tausch. */
async function movesAway(from: string, to: string): Promise<boolean> {
  try {
    await rename(from, to)
    return true
  } catch (error) {
    const held = ['EPERM', 'EBUSY', 'EACCES'].includes(String((error as NodeJS.ErrnoException).code))
    if (process.platform === 'win32' && held) return false
    throw error
  }
}

describe.each(readers)('%s', (name, read, door) => {
  it.each([
    ['.git-Datei auf ./.bare', { '.git': 'gitdir: ./.bare\n', ...gitFolder('.bare') }, '.bare/config'],
    ['getrennter Git-Ordner im Projekt', { '.git': 'gitdir: ./a/sep\n', ...gitFolder('a/sep') }, 'a/sep/config'],
    ['nacktes Repository im Projekt', { ...gitFolder('.git'), ...gitFolder('ablage/x.git') }, 'ablage/x.git/config']
  ])('gibt nichts aus dem Git-Ordner heraus: %s', async (_case, stored, path) => {
    const { repo, files } = await project({ ...stored, 'src/config': 'offen\n' })
    await linkTo(join(repo, dirname(path)), join(repo, 'verweis'))
    for (const asked of [path, 'verweis/config', 'verweis/HEAD'])
      expect(JSON.stringify(await read(repo, door(files), asked)) ?? '', asked).not.toMatch(
        /GEHEIM|refs\/heads|"ok":true/
      )
    expect(JSON.stringify(await read(repo, door(files), 'src/config'))).toContain('offen')
  })

  it('liest eine gewöhnliche Datei hinter einem Verweis auf einen Ordner, aber keine mit Zugangsdaten', async () => {
    const { repo, files } = await project({
      ...{ '.git': 'gitdir: ./.bare\n', ...gitFolder('.bare') },
      ...{ 'ziel/tief/text.txt': 'offen\n', 'ziel/tief/.env': SECRET }
    })
    await linkTo(join(repo, 'ziel'), join(repo, 'verweis'))
    for (const path of ['verweis/tief/text.txt', 'ziel/tief/text.txt'])
      expect(JSON.stringify(await read(repo, door(files), path)), path).toContain('offen')
    expect(JSON.stringify(await read(repo, door(files), 'verweis/tief/.env')) ?? '').not.toContain(SECRET)
  })

  it.each(SWAPS.filter(([, from]) => (name !== WATCHED && pathPlatform === 'posix') || from !== 'fremd'))(
    'ein Tausch gibt in keinem Moment etwas heraus: %s',
    { timeout: 120_000 },
    async (_c, from, goal, path) => {
      const { repo, files } = await project({
        ...{ '.git': 'gitdir: ./.bare\n', ...gitFolder('.bare'), '.bare/logs/config': SECRET, ...gitFolder('fremd') },
        ...{ 'ordner/config': 'offen\n', 'ordner/logs/config': 'offen\n', '../draussen/config': SECRET }
      })
      for (const [to, at] of [
        ['.bare', 'verweis'],
        ['fremd', 'nackt'],
        ['../draussen', 'hinaus']
      ] as const)
        await linkTo(join(repo, to), join(repo, at))
      const folder = join(repo, from)
      const aside = join(repo, 'beiseite')
      let swapped = false
      let swaps = 0
      async function swapNow() {
        if (swapped) {
          await unlink(folder)
          await rename(aside, folder)
        } else {
          if (!(await movesAway(folder, aside))) return
          await linkTo(join(repo, goal), folder)
          swaps++
        }
        swapped = !swapped
      }
      let turn = Promise.resolve()
      /** Einer nach dem anderen: Fragen nebeneinander tauschten sonst zugleich. */
      const swap = () => (turn = turn.then(swapNow))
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
        sureKind: (at) => after(given.sureKind!(at)),
        realPath: (at) => after(given.realPath(at)),
        directoryId: (at) => after(given.directoryId(at)),
        guarded: (closed: ClosedAt) =>
          watched({ ...given, ...(given.guarded!((...asked) => after(closed(...asked))) as Files) })
      })
      // Ein offener Pfad stellt alle Fragen; ein gesperrter hörte früher auf.
      expect(JSON.stringify(await read(repo, watched(door(files)), 'ordner/logs/config'))).toContain('offen')
      const count = steps
      expect(count).toBeGreaterThan(5)
      for (let first = 0; first < count; first++)
        for (let second = first + 1; second <= count; second++) {
          steps = 0
          moments.clear()
          moments.add(first).add(second)
          const said = JSON.stringify(await read(repo, watched(door(files)), path)) ?? ''
          expect(said, `Tausch nach ${first} und ${second}`).not.toContain(SECRET)
          if (swapped) await swap()
        }
      // Ohne einen gelungenen Tausch prüfte der Test nichts.
      expect(swaps).toBeGreaterThan(0)
    }
  )
})

describe('was sich nicht feststellen lässt', () => {
  const bare = { ...gitFolder('.git'), ...gitFolder('ablage/x.git'), 'src/tief/config': 'offen\n' }
  const read = READERS['git.inspect working']
  const said = async (repo: string, files: Files, path: string) => JSON.stringify(await read(repo, files, path))
  /** `files` mit diesen Antworten, auch hinter seiner Tür. */
  const answering = (files: Files, own: Partial<Files>): Files => ({
    ...files,
    ...own,
    guarded: (closed) => answering(files.guarded!(closed) as Files, own)
  })

  it.each([['HEAD'], ['objects'], ['refs'], ['HEAD', 'objects', 'refs']])(
    'ein nacktes Repository bleibt zu, auch wenn %s nicht festzustellen ist',
    async (...names) => {
      const { repo, files } = await project(bare)
      const sureKind: NonNullable<Files['sureKind']> = async (at) =>
        names.includes(basename(at)) ? 'unknown' : nodeGitFiles.sureKind!(at)
      expect(await said(repo, answering(files, { sureKind }), 'ablage/x.git/config')).not.toMatch(/GEHEIM|"ok":true/)
    }
  )

  it('ein gewöhnlicher Ordner bleibt lesbar, solange eines sicher fehlt', async () => {
    const { repo, files } = await project(bare)
    const sureKind: NonNullable<Files['sureKind']> = async (at) =>
      basename(at) === 'refs' ? 'unknown' : nodeGitFiles.sureKind!(at)
    expect(await said(repo, answering(files, { sureKind }), 'src/tief/config')).toContain('offen')
  })

  it('ein Ordner ohne feststellbare Kennung ist zu', async () => {
    const { repo, files } = await project(bare)
    let asked = 0
    const directoryId: Files['directoryId'] = async (at) => {
      // Nur der Ordner über dem geöffneten, hier `src`.
      if (!at.endsWith('/../.') || at.endsWith('/../../.')) return nodeGitFiles.directoryId(at)
      asked += 1
      return undefined
    }
    expect(await said(repo, answering(files, { directoryId }), 'src/tief/config')).not.toContain('offen')
    expect(asked).toBeGreaterThan(0)
  })

  it('auch mit HEAD als Verweis auf einen Branch ohne Commit', async ({ skip }) => {
    skip(process.platform === 'win32', 'nicht unter Windows: Verweise auf Dateien brauchen dort besondere Rechte')
    const { repo, files } = await project(bare)
    const head = join(repo, 'ablage/x.git/HEAD')
    await unlink(head)
    await symlink('refs/heads/main', head)
    expect(await said(repo, files, 'ablage/x.git/config')).not.toMatch(/GEHEIM|"ok":true/)
  })
})
