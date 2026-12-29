/**
 * Was ein anderer als der Besitzer von einem Repository sieht (git/08): nur seine Umgebung, und eine Datei zählt auch an
 * ihrem Ort im Hauptordner und unter ihrem alten Namen.
 */
import { noCredentials } from '@tests/fakes/no-credentials'
import { describe, expect, it, vi } from 'vitest'
import { repositoryView } from '@src/main/git/repository-view'
import type { DataFolder, PathCaller } from '@src/main/ports/data-folder'
import type { GitFiles } from '@src/main/ports/git-files'

const agent: PathCaller = { kind: 'external' }

/** Dateien mit einem Datenordner unter `closed`; `texts` sind `.git`-Dateien und `commondir`. */
function files(folders: readonly string[], texts: Record<string, string>, closed: string): GitFiles {
  const inside = (path: string) => path === closed || path.startsWith(`${closed}/`)
  const dataFolder = {
    ...noCredentials,
    closed: async (path: string) => inside(path),
    closedInRepository: async (main: string, path: string) => inside(`${main}/${path}`),
    closedInRepositoryFolder: async (main: string, folder: string) => (name: string) =>
      inside([main, folder, name].filter((part) => part !== '').join('/'))
  } as unknown as DataFolder
  return {
    kind: async (path) => (folders.includes(path) ? 'directory' : path in texts ? 'file' : undefined),
    readText: async (path) => texts[path],
    dataFolder
  }
}
const viewOn = (environment: string, given: GitFiles, viewer = agent) =>
  repositoryView(environment, { files: given, platform: 'posix' }, viewer)

describe('repositoryView', () => {
  it('der Besitzer sieht alles, ohne eine Frage', async () => {
    const view = await viewOn('/daten/x', files([], {}, '/daten'), { kind: 'owner' })
    expect(view?.whole).toBe(true)
    expect(await view?.shut('../daten/schluessel')).toBe(false)
  })

  it('ist die Umgebung zu, gibt es keine Sicht', async () => {
    expect(await viewOn('/daten/x', files(['/daten/x/.git'], {}, '/daten'))).toBeUndefined()
  })

  it('liegt der Git-Ordner im Datenordner, gibt es keine Sicht', async () => {
    const given = files([], { '/p/.git': 'gitdir: /daten/fremd/.git\n' }, '/daten')
    expect(await viewOn('/p', given)).toBeUndefined()
  })

  it('in einem Worktree zählt auch der Ort der Datei im Hauptordner', async () => {
    const texts = { '/wt/.git': 'gitdir: /haupt/.git/worktrees/wt\n', '/haupt/.git/worktrees/wt/commondir': '../..\n' }
    const view = await viewOn('/wt', files(['/haupt/.git'], texts, '/haupt/daten'))
    expect(await view?.shut('daten/schluessel')).toBe(true)
    expect(await view?.shut('src/a.ts')).toBe(false)
  })

  it.each([
    ['einem getrennten Git-Ordner', '/ablage/sep.git/worktrees/wt', '../..\n'],
    ['einem nackten Repository', '/ablage/projekt.git/worktrees/wt', '/ablage/projekt.git\n'],
    ['einem Submodul', '/haupt/.git/modules/teil/worktrees/wt', '../..\n'],
    ['einem Submodul in einem Worktree', '/haupt/.git/worktrees/wt/modules/teil', undefined]
  ])('in einem Worktree von %s steht der Hauptordner nicht fest: keine Sicht', async (_case, gitDir, common) => {
    const texts = { '/wt/.git': `gitdir: ${gitDir}\n`, ...(common && { [`${gitDir}/commondir`]: common }) }
    expect(await viewOn('/wt', files([], texts, '/haupt/daten'))).toBeUndefined()
    expect((await viewOn('/wt', files([], texts, '/haupt/daten'), { kind: 'owner' }))?.whole).toBe(true)
  })

  it('der Haupt-Checkout mit getrenntem Git-Ordner bleibt lesbar, ohne den Datenordner', async () => {
    const view = await viewOn('/haupt', files([], { '/haupt/.git': 'gitdir: /ablage/sep.git\n' }, '/haupt/daten'))
    expect(await view?.shut('daten/schluessel')).toBe(true)
    expect(await view?.shut('src/a.ts')).toBe(false)
  })

  it('ist die Umgebung ein Unterordner, zählen die Pfade ihres Checkouts ab dem obersten Ordner', async () => {
    const view = await viewOn('/p/sub', files(['/p/.git'], {}, '/p/sub/sub'))
    const at = await view?.at(null)
    expect(await at?.shut('sub/x.txt')).toBe(false)
    expect(await at?.shut('sub/sub/x.txt')).toBe(true)
    expect(await at?.shut('x.txt')).toBe(true)
  })

  it('eine Umbenennung ist zu, wenn einer ihrer Namen zu ist', async () => {
    const view = await viewOn('/p', files(['/p/.git'], {}, '/p/daten'))
    const rows = [
      { path: 'a', from: 'daten/a' },
      { path: 'daten/b', from: 'b' },
      { path: 'c', from: 'd' },
      { path: 'e' }
    ]
    expect(await view?.open(rows)).toEqual([{ path: 'c', from: 'd' }, { path: 'e' }])
  })

  it('ist die Umgebung ein Unterordner, bleibt der Rest des Repositorys zu', async () => {
    const view = await viewOn('/p/app', files(['/p/.git'], {}, '/daten'))
    expect(await view?.shut('app/a.ts')).toBe(false)
    expect(await view?.shut('andere/a.ts')).toBe(true)
    expect(await view?.shut('app/../andere/a.ts')).toBe(true)
  })

  it('prüft auch lange Listen ganz und in ihrer Folge', async () => {
    const view = await viewOn('/p', files(['/p/.git'], {}, '/p/daten'))
    const rows = Array.from({ length: 200 }, (_, at) => ({ path: at % 2 ? `daten/${at}` : `src/${at}` }))
    expect(await view?.open(rows)).toEqual(rows.filter((_, at) => at % 2 === 0))
  })

  it('fragt für 20.000 neue Dateien einmal je Ordner, nicht einmal je Datei', async () => {
    const given = files(['/p/.git'], {}, '/p/daten')
    const rule = given.dataFolder!
    const folder = vi.spyOn(rule, 'closedInRepositoryFolder')
    const single = [vi.spyOn(rule, 'closedInRepository'), vi.spyOn(rule, 'closed')]
    const view = await viewOn('/p', given)
    for (const one of single) one.mockClear()
    const rows = Array.from({ length: 20_000 }, (_, at) => ({ path: `neu/${at % 4}/${at}.txt` }))
    expect(await view?.open(rows)).toHaveLength(20_000)
    expect(folder.mock.calls.map(([, name]) => name)).toEqual(['neu/0', 'neu/1', 'neu/2', 'neu/3'])
    for (const one of single) expect(one).not.toHaveBeenCalled()
  })

  it.each([
    ['einer .git-Datei auf ./.bare', 'gitdir: ./.bare\n', '.bare'],
    ['einem getrennten Git-Ordner im Arbeitsordner', 'gitdir: /p/ablage/sep\n', 'ablage/sep']
  ])('der Git-Ordner bleibt zu, auch wenn er nicht .git heißt: bei %s', async (_case, text, folder) => {
    const view = await viewOn('/p', files([], { '/p/.git': text }, '/daten'))
    const rows = [{ path: `${folder}/config` }, { path: 'neu', from: `${folder}/HEAD` }, { path: 'a.ts' }]
    expect(await view?.shut(`${folder}/config`)).toBe(true)
    expect(await view?.shutEntry(`${folder}/config`)).toBe(true)
    expect(await view?.shut(`${folder}-neben/config`)).toBe(false)
    expect(await view?.open(rows)).toEqual([{ path: 'a.ts' }])
    expect(await (await view?.at(null))?.open(rows)).toEqual([{ path: 'a.ts' }])
  })

  it('ein Eintrag der Umgebung zählt ab ihr, auch wenn sie nur ein Unterordner des Repositorys ist', async () => {
    const view = await viewOn('/p/teil', files(['/p/.git'], {}, '/p/teil/daten'))
    expect(await view?.shutEntry('daten/a.md')).toBe(true)
    expect(await view?.shutEntry('a.md')).toBe(false)
    expect(await view?.shutEntry('../a.md')).toBe(true)
  })
})

describe('repositoryView.at: ein Worktree neben dem Hauptordner (git/12)', () => {
  const view = async () => (await viewOn('/p', files(['/p/.git'], {}, '/p/daten')))!

  it('eine Datei zählt an ihrem Ort im Hauptordner und im Worktree', async () => {
    const tree = await (await view()).at('/wt')
    expect(await tree?.shut('daten/a')).toBe(true)
    expect(await tree?.shut('src/a')).toBe(false)
    expect(await tree?.open([{ path: 'neu', from: 'daten/a' }, { path: 'src/a' }])).toEqual([{ path: 'src/a' }])
  })

  it('ein Worktree im Datenordner ist ganz zu', async () => {
    expect(await (await view()).at('/p/daten/wt')).toBeUndefined()
  })

  it('eine Datei, die im anderen Stand ein Ordner mit etwas Gesperrtem war, fehlt: Ihr Diff zeigte es mit', async () => {
    const given = await viewOn('/p', files(['/p/.git'], {}, '/p/x/daten'))
    const rows = [{ path: 'x' }, { path: 'x/daten/a' }, { path: 'x/b' }, { path: 'neu', from: 'x' }]
    for (const folder of ['/wt', null]) expect(await (await given!.at(folder))?.open(rows)).toEqual([{ path: 'x/b' }])
  })

  it('der Besitzer sieht auch dort alles', async () => {
    const own = await viewOn('/p', files(['/p/.git'], {}, '/p/daten'), { kind: 'owner' })
    const tree = await own?.at('/p/daten/wt')
    expect(await tree?.open([{ path: 'daten/a' }])).toEqual([{ path: 'daten/a' }])
  })
})
