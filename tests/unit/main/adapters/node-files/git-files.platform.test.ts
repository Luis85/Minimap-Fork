import { chmod, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, sep } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tryFileSymlink } from '@tests/file-symlink'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'

describe('nodeGitFiles.copyFile: die Datei des Tickets in einen Worktree (worktree-management/04)', () => {
  let root: string
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'minimap-git-files-'))
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  it('legt fehlende Ordner an und ersetzt eine vorhandene Datei', async () => {
    const from = join(root, 'ticket.md')
    const worktree = join(root, 'wt')
    const to = join(worktree, '.scratch', 'f', 'issues', 'ticket.md')
    await mkdir(worktree)
    await writeFile(from, 'neu')
    expect(await nodeGitFiles.copyFile(from, to, worktree)).toBe('copied')
    await writeFile(from, 'neuer')
    expect(await nodeGitFiles.copyFile(from, to, worktree)).toBe('copied')
    expect(await readFile(to, 'utf8')).toBe('neuer')
  })

  it('ohne Quelle: `failed`, keine Ausnahme', async () => {
    expect(await nodeGitFiles.copyFile(join(root, 'fehlt.md'), join(root, 'x.md'), root)).toBe('failed')
  })

  it('führt ein Ordner im Worktree über eine Verknüpfung hinaus, kopiert es nichts: `outside`', async () => {
    const worktree = join(root, 'wt')
    const elsewhere = join(root, 'draussen')
    await mkdir(worktree)
    await mkdir(elsewhere)
    // Eine Verzeichnisverbindung: unter Windows ohne besonderes Recht.
    await symlink(elsewhere, join(worktree, '.scratch'), 'junction')
    await writeFile(join(root, 'ticket.md'), 'neu')
    const to = join(worktree, '.scratch', 'f', 'issues', 'ticket.md')
    expect(await nodeGitFiles.copyFile(join(root, 'ticket.md'), to, worktree)).toBe('outside')
    expect(await readdir(elsewhere)).toEqual([])
  })
})

describe('nodeGitFiles für die Vorbereitung eines Worktrees (worktree-management/06)', () => {
  let root: string
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'minimap-prepare-files-'))
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  it('readConfig liest eine kleine Datei und sagt nichts, wenn sie fehlt oder ein Ordner ist', async () => {
    await writeFile(join(root, 'worktree.json'), '{}')
    expect(await nodeGitFiles.readConfig(join(root, 'worktree.json'))).toBe('{}')
    expect(await nodeGitFiles.readConfig(join(root, 'fehlt.json'))).toBeUndefined()
    expect(await nodeGitFiles.readConfig(root)).toBeUndefined()
  })

  it('readConfig liest nichts über 256 KB', async () => {
    await writeFile(join(root, 'gross.json'), 'x'.repeat(256 * 1024 + 1))
    expect(await nodeGitFiles.readConfig(join(root, 'gross.json'))).toBeUndefined()
  })

  it('listFiles nennt alle Dateien darunter, relativ mit /', async () => {
    await mkdir(join(root, 'a', 'b'), { recursive: true })
    await writeFile(join(root, 'a', 'eins.txt'), '1')
    await writeFile(join(root, 'a', 'b', 'zwei.txt'), '2')
    expect((await nodeGitFiles.listFiles(root))?.sort()).toEqual(['a/b/zwei.txt', 'a/eins.txt'])
    expect(await nodeGitFiles.listFiles(join(root, 'fehlt'))).toBeUndefined()
  })

  it('copyPlainFile kopiert, legt Ordner an und ersetzt nichts', async () => {
    await writeFile(join(root, '.env'), 'A=1')
    const to = join(root, 'wt', 'x', '.env')
    expect(await nodeGitFiles.copyPlainFile(join(root, '.env'), to)).toBe('copied')
    expect(await readFile(to, 'utf8')).toBe('A=1')
    await writeFile(join(root, '.env'), 'A=2')
    expect(await nodeGitFiles.copyPlainFile(join(root, '.env'), to)).toBe('skipped')
    expect(await readFile(to, 'utf8')).toBe('A=1')
    expect(await nodeGitFiles.copyPlainFile(join(root, 'fehlt'), join(root, 'y'))).toBe('failed')
  })

  it('copyPlainFile mit Worktree: Ein Ziel hinter einer Verknüpfung wird übersprungen, nichts landet draußen', async () => {
    const worktree = join(root, 'wt')
    const elsewhere = join(root, 'draussen')
    await mkdir(worktree)
    await mkdir(elsewhere)
    await symlink(elsewhere, join(worktree, 'node_modules'), 'junction')
    await writeFile(join(root, '.env'), 'A=1')
    const to = join(worktree, 'node_modules', 'x', '.env')
    expect(await nodeGitFiles.copyPlainFile(join(root, '.env'), to, worktree)).toBe('skipped')
    expect(await readdir(elsewhere)).toEqual([])
  })

  it('Verknüpfungen: weder gelistet noch kopiert', async ({ skip }) => {
    skip(process.platform === 'win32', 'nicht unter Windows: Verweise auf Dateien brauchen dort besondere Rechte')
    await writeFile(join(root, 'ziel.txt'), 'z')
    await symlink(join(root, 'ziel.txt'), join(root, 'link.txt'))
    expect(await nodeGitFiles.readTextInside!(root, 'link.txt', 32)).toBeUndefined()
    expect(await nodeGitFiles.readReviewFile!(root, 'link.txt', 32)).toEqual({ reason: 'unreadable' })
    expect(await nodeGitFiles.listFiles(root)).toEqual(['ziel.txt'])
    expect(await nodeGitFiles.copyPlainFile(join(root, 'link.txt'), join(root, 'kopie.txt'))).toBe('skipped')
  })

  it('readTextInside liest Dateien im Ordner und verweigert Verknüpfungs-Ordner nach außen', async () => {
    const repo = join(root, 'repo')
    const elsewhere = join(root, 'draussen')
    await mkdir(join(repo, 'sub'), { recursive: true })
    await mkdir(elsewhere)
    await writeFile(join(repo, 'sub', 'ok.txt'), 'inhalt')
    await writeFile(join(elsewhere, 'geheim.txt'), 'secret')
    await symlink(elsewhere, join(repo, 'ausbruch'), 'junction')
    const read = (relative: string, max = 1024) => nodeGitFiles.readReviewFile!(repo, relative, max)
    await writeFile(join(repo, '-p'), 'Inhalt')
    expect(await nodeGitFiles.readTextInside!(repo, '-p', 32)).toBe('Inhalt')
    expect(await read('-p')).toEqual({ reason: 'unreadable' })
    expect(await read('sub/ok.txt', 6)).toEqual({ text: 'inhalt' })
    expect(await read('sub/ok.txt', 5)).toEqual({ reason: 'too-large' })
    expect(await read('ausbruch/geheim.txt')).toEqual({ reason: 'unreadable' })
    expect(await read('../draussen/geheim.txt')).toEqual({ reason: 'unreadable' })
    await writeFile(join(repo, 'bild'), 'x\0x')
    expect(await read('bild')).toEqual({ reason: 'binary' })
    expect(await nodeGitFiles.readTextInside!(repo, 'sub/ok.txt', 1024)).toBe('inhalt')
    expect(await nodeGitFiles.readTextInside!(repo, 'ausbruch/geheim.txt', 1024)).toBeUndefined()
    expect(await nodeGitFiles.readTextInside!(repo, '../draussen/geheim.txt', 1024)).toBeUndefined()
  })

  it('readTextInside fragt für einen Agenten nach dem wirklichen Ort und liest nichts Gesperrtes (git/08)', async () => {
    const repo = join(await realpath(root), 'repo')
    const data = join(repo, 'daten')
    await mkdir(data, { recursive: true })
    await writeFile(join(data, 'schluessel'), 'geheim')
    await writeFile(join(repo, 'ok.txt'), 'inhalt')
    await symlink(data, join(repo, 'umweg'), 'junction')
    // Die Tür fragt unter Linux nach dem offenen Ordner (`/proc/self/fd`); wie die echte Regel zählt sein wirklicher Ort.
    const closed = async (path: string) => (await realpath(dirname(path))).startsWith(data)
    const seen = nodeGitFiles.guarded!(closed) as typeof nodeGitFiles
    expect(await seen.readTextInside!(repo, 'ok.txt', 1024)).toBe('inhalt')
    expect(await seen.readTextInside!(repo, 'daten/schluessel', 1024)).toBeUndefined()
    expect(await seen.readTextInside!(repo, 'umweg/schluessel', 1024)).toBeUndefined()
    expect(await seen.readTextInside!(repo, '../repo/ok.txt', 1024)).toBeUndefined()
  })
})

describe('nodeGitFiles.readStartInside: der Anfang einer nicht verfolgten Datei (worktree-management/30)', () => {
  let root: string
  let worktree: string
  let elsewhere: string
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'minimap-start-inside-'))
    worktree = join(root, 'wt')
    elsewhere = join(root, 'draussen')
    await mkdir(join(worktree, 'sub'), { recursive: true })
    await mkdir(elsewhere)
    await writeFile(join(elsewhere, 'geheim.txt'), 'secret')
  })
  afterEach(() => rm(root, { recursive: true, force: true }))
  const read = (relative: string, max = 1024) => nodeGitFiles.readStartInside(worktree, relative, max)

  it('liest eine Datei ganz oder nur ihren Anfang, ohne halbes Zeichen', async () => {
    await writeFile(join(worktree, 'sub', 'ok.txt'), 'abö')
    expect(await read('sub/ok.txt')).toEqual({ text: 'abö', truncated: false })
    expect(await read('sub/ok.txt', 3)).toEqual({ text: 'ab', truncated: true })
  })

  it('nennt eine Binärdatei binär', async () => {
    await writeFile(join(worktree, 'bild.bin'), Buffer.from([1, 0, 2]))
    expect(await read('bild.bin')).toBe('binary')
  })

  it('liest nichts, was fehlt, ein Ordner ist oder aus dem Worktree führt', async () => {
    await symlink(elsewhere, join(worktree, 'ausbruch'), 'junction')
    for (const relative of [
      'fehlt.txt',
      'sub',
      'sub/',
      '',
      'ausbruch/geheim.txt',
      '../draussen/geheim.txt',
      join(elsewhere, 'geheim.txt')
    ])
      expect(await read(relative), relative).toBeUndefined()
  })

  it('folgt keinem Verweis auf einen Ordner am Ende', async () => {
    await symlink(elsewhere, join(worktree, 'ordner'), 'junction')
    expect(await read('ordner')).toBeUndefined()
  })

  it('folgt keinem Verweis auf eine Datei am Ende', async (context) => {
    if (!(await tryFileSymlink(join(elsewhere, 'geheim.txt'), join(worktree, 'link.txt'))))
      return context.skip('Windows erlaubt hier keine Verweise auf Dateien')
    expect(await read('link.txt')).toBeUndefined()
  })
})

const realpathBefore = vi.hoisted(() => ({ run: undefined as ((path: string) => Promise<void>) | undefined }))
vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>()
  return {
    ...fs,
    realpath: async (...args: Parameters<typeof fs.realpath>) => {
      const [path] = args
      if (typeof path === 'string') await realpathBefore.run?.(path)
      return fs.realpath(...args)
    }
  }
})

describe('nodeGitFiles.realPath: beobachtetes Fehlen eines Arbeitsordners (M2-91)', () => {
  let root: string
  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-worktree-path-')))
  })
  afterEach(async () => {
    realpathBefore.run = undefined
    await rm(root, { recursive: true, force: true })
  })

  it('meldet den leeren Platz nur mit bestehendem Elternordner und beantwortet die Rückkehr normal', async () => {
    const path = join(root, 'arbeit')
    const gitPath = process.platform === 'win32' ? path.replaceAll('\\', '/') : path
    const onAbsent = vi.fn()
    expect(await nodeGitFiles.realPath(gitPath, { onAbsent })).toBeUndefined()
    expect(onAbsent).toHaveBeenCalledExactlyOnceWith()
    await mkdir(path)
    expect(await nodeGitFiles.realPath(gitPath, { onAbsent })).toBe(path)
    expect(onAbsent).toHaveBeenCalledTimes(1)
  })

  it('meldet weder fehlende Eltern noch ENOTDIR oder Schreibweisen mit einem Umweg', async () => {
    const file = join(root, 'datei')
    await writeFile(file, '')
    const onAbsent = vi.fn()
    for (const path of [
      join(root, 'fehlt', 'arbeit'),
      join(file, 'arbeit'),
      root + sep + '.' + sep + 'arbeit',
      join(root, 'arbeit') + sep,
      join(basename(root), 'arbeit')
    ]) {
      expect(await nodeGitFiles.realPath(path, { onAbsent }), path).toBeUndefined()
      expect(onAbsent, path).not.toHaveBeenCalled()
    }
  })

  it('meldet weder einen kaputten letzten Verweis noch den Ort unter einem umgeleiteten Elternordner', async ({
    skip
  }) => {
    const onAbsent = vi.fn()
    const other = join(root, 'anderswo')
    const redirect = join(root, 'umweg')
    await mkdir(other)
    await symlink(other, redirect, 'junction')
    expect(await nodeGitFiles.realPath(join(redirect, 'arbeit'), { onAbsent })).toBeUndefined()
    expect(onAbsent).not.toHaveBeenCalled()
    const dangling = join(root, 'link')
    if (!(await tryFileSymlink(join(root, 'fehlt'), dangling))) return skip('Windows erlaubt hier keine Dateiverweise')
    expect(await nodeGitFiles.realPath(dangling, { onAbsent })).toBeUndefined()
    expect(onAbsent).not.toHaveBeenCalled()
  })

  it('meldet einen fehlenden Namen unter einem Elternordner ohne Suchrecht nicht (EACCES)', async ({ skip }) => {
    skip(process.platform === 'win32' || process.getuid?.() === 0, 'braucht POSIX-Verzeichnisrechte ohne root')
    const parent = join(root, 'geschlossen')
    const path = join(parent, 'arbeit')
    const onAbsent = vi.fn()
    await mkdir(parent)
    await chmod(parent, 0o600)
    try {
      await expect(realpath(path)).rejects.toHaveProperty('code', 'EACCES')
      expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
      expect(onAbsent).not.toHaveBeenCalled()
    } finally {
      await chmod(parent, 0o700)
    }
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).toHaveBeenCalledExactlyOnceWith()
  })

  it('meldet nach verweigerter Auflösung (EPERM) trotz leerem Platz kein Fehlen', async () => {
    const path = join(root, 'arbeit')
    const onAbsent = vi.fn()
    realpathBefore.run = async (probe) => {
      if (probe === path) throw Object.assign(new Error('EPERM'), { code: 'EPERM' })
    }
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).not.toHaveBeenCalled()
    realpathBefore.run = undefined
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).toHaveBeenCalledExactlyOnceWith()
  })

  it('meldet kein Fehlen bei ausgetauschtem Elternordner trotz gleichem Pfad', async () => {
    const parent = join(root, 'eltern')
    const path = join(parent, 'arbeit')
    const onAbsent = vi.fn()
    await mkdir(parent)
    let checked = 0
    realpathBefore.run = async (probe) => {
      if (probe !== parent || ++checked !== 2) return
      await rename(parent, join(root, 'vorher'))
      await mkdir(parent)
    }
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).not.toHaveBeenCalled()
    realpathBefore.run = undefined
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).toHaveBeenCalledExactlyOnceWith()
  })

  it('liefert durch die geschützte Variante keinen neuen Hinweis auf den fehlenden Namen', async () => {
    const path = join(root, 'arbeit')
    const onAbsent = vi.fn()
    const guarded = nodeGitFiles.guarded!(() => true) as typeof nodeGitFiles
    expect(await guarded.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).not.toHaveBeenCalled()
    expect(await nodeGitFiles.realPath(path, { onAbsent })).toBeUndefined()
    expect(onAbsent).toHaveBeenCalledExactlyOnceWith()
  })
})

describe('nodeGitFiles.sureKind: „gibt es nicht“ und „nicht feststellbar“ (git/08)', () => {
  let root: string
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'minimap-git-files-'))
    await mkdir(join(root, 'ordner'))
    await writeFile(join(root, 'datei'), '')
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  it.each([
    ['ordner', 'directory'],
    ['datei', 'file'],
    ['fehlt', 'missing'],
    ['fehlt/HEAD', 'missing'],
    ['datei/HEAD', 'missing']
  ] as const)('%s ist %s', async (name, kind) => {
    expect(await nodeGitFiles.sureKind!(join(root, name))).toBe(kind)
    expect(await nodeGitFiles.kind(join(root, name))).toBe(kind === 'missing' ? undefined : kind)
  })

  it('ein Verweis ins Leere oder auf sich selbst ist unknown, nicht missing', async () => {
    await symlink(join(root, 'weg'), join(root, 'leer'), 'junction')
    await symlink(join(root, 'kreis'), join(root, 'kreis'), 'junction')
    for (const name of ['leer', 'kreis']) {
      expect(await nodeGitFiles.sureKind!(join(root, name)), name).toBe('unknown')
      expect(await nodeGitFiles.kind(join(root, name)), name).toBeUndefined()
    }
  })
})
