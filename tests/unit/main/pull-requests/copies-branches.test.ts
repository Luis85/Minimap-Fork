/** Sperren für alle Branches einer Akte, solange ihre maßgebliche Kopie nicht feststeht (M2-90, M2-91). */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { lockedBy } from '@src/main/pull-requests/place'
import { copiesFor, damagedFor, lockedBranches } from '@src/main/pull-requests/second-record'
import { WHOLE_REPOSITORY, type RepositoryView } from '@src/main/ports/repository-view'
import { absolutePath } from '@src/shared/brands'
import { fakeGit } from '@tests/fakes/git'

const id = 'pr-csv'
const file = `.minimap/pull-requests/${id}.md`
const record = (branch: string) =>
  `---\nschema_version: 3\nid: ${id}\ntitle: CSV\nstage: design\nbranch: ${branch}\nbase: main\n---\n\n# CSV\n`

let folder: string
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-kopien-branches-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

async function project() {
  const root = absolutePath(join(folder, 'haupt'))
  const second = absolutePath(join(folder, 'andere-fassung'))
  const hidden = absolutePath(join(folder, 'nicht-bestaetigt'))
  const paths = [root, second, hidden]
  const branches = ['main', 'neu', 'csv']
  const confirmed = new Set([root, second])
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: paths
      .map((path, at) => `worktree ${path}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/${branches[at]}\n\n`)
      .join('')
  })
  git.nativeFolders.list = async () => ({
    value: [...confirmed].map((path) => ({ path, key: path, busy: false }))
  })
  for (const path of paths) await mkdir(join(path, '.minimap/pull-requests'), { recursive: true })
  return {
    root,
    second,
    hidden,
    confirmed,
    git,
    open: (view?: RepositoryView) => scan(environmentFiles, root, git, view)
  }
}

it('M2-90 sperrt beide Branches eines Kopienkonflikts und gibt sie nach der Angleichung frei', async () => {
  const { root, second, hidden, open } = await project()
  const firstText = record('eins')
  await writeFile(join(root, file), firstText)
  await writeFile(join(second, file), record('neu'))
  await writeFile(join(hidden, file), record('verborgen'))
  const catalog = await open()
  expect(catalog.records.get(id)?.item).toMatchObject({
    branch: 'eins',
    damage: { kind: 'copies', file, folder: second }
  })
  expect(catalog.invalid).toBe(0)
  expect(await lockedBranches(environmentFiles, catalog)).toEqual(['eins', 'neu'])
  expect(copiesFor(catalog, 'eins')).toEqual({ kind: 'copies', file, folder: second })
  expect(copiesFor(catalog, 'neu')).toEqual(copiesFor(catalog, 'eins'))
  expect(copiesFor(catalog, 'verborgen')).toBeUndefined()
  expect(copiesFor(catalog, 'anders')).toBeUndefined()

  await writeFile(join(second, file), firstText)
  const repaired = await open()
  expect(repaired.records.get(id)?.item.damage).toBeUndefined()
  expect(repaired.invalid).toBe(0)
  expect(await lockedBranches(environmentFiles, repaired)).toEqual([])
})

it.each(['Arbeitskopie', 'Eintrag'])(
  'git/14 lässt bei gesperrter %s keinen Branch der zweiten Fassung ins Ergebnis',
  async (kind) => {
    const { root, second, open } = await project()
    await writeFile(join(root, file), record('eins'))
    await writeFile(join(second, file), record('neu'))
    let granted = false
    const restricted: RepositoryView = {
      ...WHOLE_REPOSITORY,
      whole: false,
      at: async (path) => {
        if (path !== second || granted) return WHOLE_REPOSITORY
        if (kind === 'Arbeitskopie') return undefined
        return { ...WHOLE_REPOSITORY, shut: async (entry) => entry === file }
      }
    }
    const visible = await open(restricted)
    expect(visible.records.get(id)?.item).toMatchObject({ branch: 'eins' })
    expect(visible.records.get(id)?.item.damage).toBeUndefined()
    expect(await lockedBranches(environmentFiles, visible)).toEqual([])
    expect(copiesFor(visible, 'neu')).toBeUndefined()

    granted = true
    const grantedCatalog = await open(restricted)
    expect(await lockedBranches(environmentFiles, grantedCatalog)).toEqual(['eins', 'neu'])
    expect(copiesFor(grantedCatalog, 'neu')).toMatchObject({ kind: 'copies', file, folder: second })
  }
)

it('git/14 prüft den Ort beim erneuten Lesen des Branches einer beschädigten Akte', async () => {
  const { second, open } = await project()
  const damaged = record('neu').replace('stage: design', 'stage: geplant')
  await writeFile(join(second, file), damaged)
  let granted = true
  const restricted: RepositoryView = {
    ...WHOLE_REPOSITORY,
    whole: false,
    at: async (path) =>
      path === second ? { ...WHOLE_REPOSITORY, shut: async (entry) => !granted && entry === file } : WHOLE_REPOSITORY
  }
  const visible = await open(restricted)
  expect(await lockedBranches(environmentFiles, visible)).toEqual(['neu'])
  granted = false
  expect(await lockedBranches(environmentFiles, visible)).toEqual([])
  expect(await damagedFor(environmentFiles, visible, 'neu')).toBeUndefined()
})

it.each([1, 2])(
  'M2-91 sperrt %i gleiche sichtbare Kopien ohne Ordnerangabe, bis der Branchordner sichtbar ist',
  async (count) => {
    const { root, second, hidden, confirmed, open } = await project()
    const text = record('csv')
    const secret = record('verborgen')
    await writeFile(join(root, file), text)
    if (count === 2) await writeFile(join(second, file), text)
    await writeFile(join(hidden, file), secret)

    const catalog = await open()
    expect(catalog.invalid).toBe(0)
    const shown = catalog.records.get(id)!
    expect(shown.item.damage).toEqual({ kind: 'copies', file })
    expect(lockedBy(catalog, shown.item)).toBe('copies')
    expect(await lockedBranches(environmentFiles, catalog)).toEqual(['csv'])
    expect(copiesFor(catalog, 'csv')).toEqual({ kind: 'copies', file })
    expect(copiesFor(catalog, 'verborgen')).toBeUndefined()
    expect(await persist(environmentFiles, shown.root, { ...shown.item, stage: 'in-review' }, shown)).toEqual({
      reason: 'copies'
    })
    expect(await readFile(join(root, file), 'utf8')).toBe(text)
    if (count === 2) expect(await readFile(join(second, file), 'utf8')).toBe(text)
    expect(await readFile(join(hidden, file), 'utf8')).toBe(secret)

    await writeFile(join(hidden, file), text)
    confirmed.add(hidden)
    const openCatalog = await open()
    const source = openCatalog.records.get(id)!
    expect(source.root).toBe(hidden)
    expect(source.item.damage).toBeUndefined()
    expect(lockedBy(openCatalog, source.item)).toBeUndefined()
    expect(await lockedBranches(environmentFiles, openCatalog)).toEqual([])
    expect(await persist(environmentFiles, source.root, { ...source.item, stage: 'in-review' }, source)).toHaveProperty(
      'value'
    )
    expect(await readFile(join(hidden, file), 'utf8')).toContain('stage: in-review')
    expect(await readFile(join(root, file), 'utf8')).toBe(text)
  }
)

it.each(['denied', 'failed', 'outside'] as const)(
  'M2-91 schützt die sichtbare Fassung bei Listenfehler %s im Branchordner',
  async (reason) => {
    const { root, second, git, open } = await project()
    const own = record('neu')
    const foreign = own.replace('title: CSV', 'title: Andere Fassung')
    await writeFile(join(root, file), own)
    await writeFile(join(second, file), foreign)
    const list: typeof environmentFiles.list = async (path, entry, options) =>
      path === second ? { reason } : environmentFiles.list(path, entry, options)
    const blocked = await scan({ ...environmentFiles, list }, root, git)
    const shown = blocked.records.get(id)!
    expect(blocked.invalid).toBe(1)
    expect(lockedBy(blocked, shown.item)).toBe('copies')
    expect(blocked.branches.has('neu')).toBe(false)
    expect(await lockedBranches(environmentFiles, blocked)).toEqual(['neu'])
    expect(await persist(environmentFiles, root, { ...shown.item, stage: 'in-review' }, shown)).toEqual({
      reason: 'copies'
    })
    expect(await readFile(join(root, file), 'utf8')).toBe(own)
    expect(await readFile(join(second, file), 'utf8')).toBe(foreign)
    const restored = await open()
    expect(restored.records.get(id)).toMatchObject({ root: second, item: { title: 'Andere Fassung' } })
    expect(restored.records.get(id)!.item.damage).toBeUndefined()
  }
)

it('M2-91 sperrt eine als prunable gemeldete Arbeitskopie trotz nativ bestätigtem Ordner', async () => {
  const { root, second, git, open } = await project()
  const text = record('neu')
  await writeFile(join(root, file), text)
  await writeFile(join(second, file), text.replace('title: CSV', 'title: Nicht öffnen'))
  const visible = git.workflow.listWorktrees
  const entries = await visible(root)
  if ('reason' in entries) throw Error(entries.reason)
  git.workflow.listWorktrees = async () => ({
    value: entries.value.replace(
      'refs/heads/neu\n',
      'refs/heads/neu\nprunable gitdir file points to non-existent location\n'
    )
  })
  const read: string[] = []
  const list: typeof environmentFiles.list = async (path, entry, options) => {
    read.push(path)
    return environmentFiles.list(path, entry, options)
  }
  const blocked = await scan({ ...environmentFiles, list }, root, git)
  expect(read).not.toContain(second)
  expect(blocked.records.get(id)?.item.title).toBe('CSV')
  expect(blocked.records.get(id)?.item.damage).toEqual({ kind: 'copies', file })
  expect(await lockedBranches(environmentFiles, blocked)).toEqual(['neu'])
  expect(blocked.branches.has('neu')).toBe(false)
  git.workflow.listWorktrees = visible
  expect((await open()).records.get(id)?.root).toBe(second)
})

it('lässt die geöffnete Fassung gelten, wenn nachweislich nur das Aktenverzeichnis fehlt', async () => {
  const { root, second, open } = await project()
  await writeFile(join(root, file), record('neu'))
  await rm(join(second, '.minimap/pull-requests'), { recursive: true })
  const catalog = await open()
  expect(catalog.invalid).toBe(0)
  expect(catalog.branches.get('neu')).toBe(second)
  expect(catalog.records.get(id)?.root).toBe(root)
  expect(catalog.records.get(id)?.item.damage).toBeUndefined()
  expect(await lockedBranches(environmentFiles, catalog)).toEqual([])
})

it.each([2, 3])('M2-90 behält bei %i Fassungen die Sperre neben einem Schaden bei', async (count) => {
  const { root, second, hidden, confirmed, open } = await project()
  const original = record('eins')
  const broken =
    count === 2
      ? original.replace('base: main', 'base: main\nfoo: a\nfoo: a')
      : record('csv').replace('design', 'kaputt')
  await writeFile(join(root, file), count === 2 ? broken : original)
  await writeFile(join(second, file), record('neu'))
  if (count === 3) {
    confirmed.add(hidden)
    await writeFile(join(hidden, file), broken)
  }
  const catalog = await open()
  const item = catalog.records.get(id)!.item
  expect(lockedBy(catalog, item)).toBe('damaged')
  const damaged = count === 2 ? 'eins' : 'csv'
  expect(await damagedFor(environmentFiles, catalog, damaged)).toMatchObject({ file })
  expect(await damagedFor(environmentFiles, catalog, 'neu')).toBeUndefined()
  expect(copiesFor(catalog, 'neu')).toMatchObject({ kind: 'copies', file })
  expect(await lockedBranches(environmentFiles, catalog)).toEqual(
    count === 2 ? ['eins', 'neu'] : ['csv', 'eins', 'neu']
  )
  expect(copiesFor(catalog, 'frei')).toBeUndefined()
})

it('M2-91 gibt nur einen übereinstimmend als entfernt bestätigten Arbeitsordner frei', async () => {
  const { root, second, hidden, git, confirmed, open } = await project()
  const text = record('neu')
  await writeFile(join(root, file), text)
  await rm(second, { recursive: true })
  confirmed.delete(second)
  const list = git.nativeFolders.list
  const entries = await git.workflow.listWorktrees(root)
  if ('reason' in entries) throw Error(entries.reason)
  const stale = entries.value.replace(
    'refs/heads/neu\n',
    'refs/heads/neu\nprunable gitdir file points to non-existent location\n'
  )
  // Gleicher zur Entfernung vorgemerkter Ordner, aber ohne passenden Nachweis oder mit fehlgeschlagener Liste.
  git.workflow.listWorktrees = async () => ({ value: stale })
  expect((await open()).records.get(id)?.item.damage?.kind).toBe('copies')
  git.nativeFolders.list = async (project, options) => {
    options?.onAbsentLinked(hidden)
    return list(project)
  }
  expect((await open()).records.get(id)?.item.damage?.kind).toBe('copies')
  git.nativeFolders.list = async (_project, options) => {
    options?.onAbsentLinked(second)
    return { reason: 'missing-folder' }
  }
  expect((await open()).records.get(id)?.item.damage?.kind).toBe('copies')
  git.nativeFolders.list = async (project, options) => {
    options?.onAbsentLinked(second)
    return list(project)
  }
  git.workflow.listWorktrees = async () => entries
  expect((await open()).records.get(id)?.item.damage?.kind).toBe('copies')
  git.workflow.listWorktrees = async () => ({ value: stale })
  const free = await open()
  expect(free.records.get(id)?.item.damage).toBeUndefined()
  expect(free.branches.has('neu')).toBe(false)
  expect(await lockedBranches(environmentFiles, free)).toEqual([])
  expect(await readFile(join(root, file), 'utf8')).toBe(text)
  // Nach dem Scan gilt der Nachweis nicht weiter.
  git.nativeFolders.list = list
  expect((await open()).records.get(id)?.item.damage?.kind).toBe('copies')
})

it('git/14 liest beim doppelten Checkout den erreichbaren Ordner, ohne die verborgene Akte zu verraten', async () => {
  const { root, second, hidden, git, confirmed } = await project()
  confirmed.add(hidden)
  const original = await git.workflow.listWorktrees(root)
  if ('reason' in original) throw Error(original.reason)
  git.workflow.listWorktrees = async () => ({ value: original.value.replace('refs/heads/neu\n', 'refs/heads/csv\n') })
  await writeFile(join(second, file), record('sichtbar'))
  await writeFile(join(hidden, file), record('verborgen'))
  let granted = false
  const restricted: RepositoryView = {
    ...WHOLE_REPOSITORY,
    whole: false,
    at: async (path) => (path === hidden && !granted ? undefined : WHOLE_REPOSITORY)
  }
  const read: string[] = []
  const files = {
    ...environmentFiles,
    list: (...args: Parameters<typeof environmentFiles.list>) => {
      read.push(args[0])
      return environmentFiles.list(...args)
    }
  }
  const visible = await scan(files, root, git, restricted)
  expect(visible.records.get(id)).toMatchObject({ root: second, item: { branch: 'sichtbar' } })
  expect(visible.records.get(id)?.item.damage).toBeUndefined()
  expect(read).not.toContain(hidden)
  expect(await lockedBranches(files, visible)).toEqual([])
  expect(copiesFor(visible, 'verborgen')).toBeUndefined()

  granted = true
  const opened = await scan(files, root, git, restricted)
  expect(read).toContain(hidden)
  expect(await lockedBranches(files, opened)).toEqual(['sichtbar', 'verborgen'])
  expect(copiesFor(opened, 'sichtbar')).toMatchObject({ kind: 'copies', file, folder: hidden })
})

it('unterscheidet einen Backslash im POSIX-Ordnernamen vom Pfadtrenner', async () => {
  const root = absolutePath('/repo')
  const literal = absolutePath('/kopie\\teil')
  const nested = absolutePath('/kopie/teil')
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: `worktree ${root}\nbranch refs/heads/main\n\nworktree ${literal}\nbranch refs/heads/csv\n\nworktree ${nested}\nbranch refs/heads/csv\n\n`
  })
  git.nativeFolders.list = async () => ({
    value: [root, literal, nested].map((path) => ({ path, key: path, busy: false }))
  })
  const paths: string[] = []
  const list: typeof environmentFiles.list = async (path) => {
    paths.push(path)
    return { reason: 'missing' }
  }
  const catalog = await scan({ ...environmentFiles, list }, root, git)
  expect(paths.sort()).toEqual([root, literal, nested].sort())
  expect(catalog.branches.has('csv')).toBe(false)
  expect(catalog.duplicateCheckouts.has('csv')).toBe(true)
})

it('erkennt Git- und Native-Schreibweise eines Windows-Ordners als dasselbe Ziel', async () => {
  const root = absolutePath('C:\\repo')
  const checkout = absolutePath('C:\\kopie\\teil')
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: 'worktree C:/repo\nbranch refs/heads/main\n\nworktree C:/kopie/teil\nbranch refs/heads/csv\n\n'
  })
  git.nativeFolders.list = async () => ({
    value: [root, checkout].map((path) => ({ path, key: path, busy: false }))
  })
  const list: typeof environmentFiles.list = async () => ({ reason: 'missing' })
  const catalog = await scan({ ...environmentFiles, list }, root, git)
  expect(catalog.branches.get('csv')).toBe(checkout)
  expect(catalog.duplicateCheckouts.has('csv')).toBe(false)
})
