/**
 * Fenster und Dienst ohne Fenster schreiben Tickets auf demselben Weg (workflow-board/67): die echte Route und
 * `createBoardTickets` über demselben Board, auf echten Ordnern.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import type { PathPlatform } from '@src/shared/path-containment'
import { newTicketFields } from '@src/shared/workflow/new-ticket'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { extensionApiParts } from '@src/main/ipc/routes/extension-api-parts'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createBoard, createBoardTickets } from '@src/main/workflow'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { routeHarness } from '@tests/support/route-harness'

const TICKET = '.scratch/karten/issues/01-eins.md'
const TEXT =
  '# 01: Eins\n\n**What to build:** Etwas.\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n'
const input = {
  feature: 'karten',
  title: '  Zwei: Größe & Maß  ',
  type: 'task',
  description: 'Erste Zeile.\n\n- Punkt „mit“ Umlaut ä'
}

let temp: string

beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-tickets-')))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

/** Ein Projektordner mit einem Feature und einem Ticket. */
async function project(name: string): Promise<AbsolutePath> {
  const folder = absolutePath(join(temp, name))
  await mkdir(join(folder, '.scratch', 'karten', 'issues'), { recursive: true })
  await writeFile(join(folder, TICKET), TEXT)
  return folder
}

interface SetupOptions {
  files?: EnvironmentFiles
  windows?: readonly AbsolutePath[]
  platform?: PathPlatform
}

/** Route und Dienst über einem Board; `refreshed` nennt die Ordner der Fenster, die neu lesen sollten. */
function setup({ files = environmentFiles, windows = [], platform = 'posix' }: SetupOptions = {}) {
  const refreshed: string[] = []
  const board = createBoard({
    files,
    watcher: fakeFileWatcher(),
    scopeOf: () => {
      throw new Error('Der Dienst fragt nach keinem Fensterbereich.')
    },
    log: { error: vi.fn() }
  })
  vi.spyOn(board.watch, 'refreshWorkflow').mockImplementation((page) => void refreshed.push(page.id))
  const pages = windows.map((path) => ({
    environment: { path, name: '' },
    page: { kind: 'window', id: path } as unknown as Page
  }))
  const parts = {
    ...workflowStores(),
    files,
    board,
    pathPlatform: platform,
    registry: {
      environmentOf: ({ id }: Page) => pages.find(({ page }) => page.id === id)?.environment ?? null,
      environmentPages: () => pages
    }
  } as unknown as WorkflowParts
  const route = routeHarness<Page>((router) => routeWorkflow(router, parts))
  const windowOf = (path: AbsolutePath) => pages.find(({ environment }) => environment.path === path)!.page
  const api = extensionApiParts({
    ...parts,
    platform: { id: 'linux' }
  } as unknown as Parameters<typeof extensionApiParts>[0])
  return { route, windowOf, refreshed, board, api, service: createBoardTickets(parts) }
}

const issuesOf = async (folder: string) => (await readdir(join(folder, '.scratch', 'karten', 'issues'))).toSorted()
const numbersOf = async (folder: string) => (await issuesOf(folder)).map((name) => name.slice(0, 2))

describe('dieselbe Eingabe über Fenster und Dienst', () => {
  it('legt Byte für Byte dieselbe Datei an', async () => {
    const [a, b] = [await project('a'), await project('b')]
    const { route, windowOf, service } = setup({ windows: [a] })
    const byWindow = await route.call(workflow.createTicket, input, windowOf(a))
    // Vor der Route prüft und kürzt der Vertrag; ohne Fenster tun es dieselben Felder.
    const byService = await service.create(b, v.parse(v.strictObject(newTicketFields), input))
    expect(byWindow).toMatchObject({ kind: 'created', path: expect.stringMatching(/\/02-/) })
    expect(byService).toEqual(byWindow)
    expect(await issuesOf(b)).toEqual(await issuesOf(a))
    const path = 'path' in byWindow ? byWindow.path : ''
    expect((await readFile(join(b, path!))).equals(await readFile(join(a, path!)))).toBe(true)
  })

  it('ändert Byte für Byte gleich, auch über die API v1 der Erweiterungen', async () => {
    const [a, b, c] = [await project('a'), await project('b'), await project('c')]
    const { route, windowOf, service, api, refreshed } = setup({ windows: [a, c] })
    const { snapshot, config } = await service.read(b)
    const { hash } = snapshot.tickets[0]!
    const change = { kind: 'stage' as const, stage: config.sessionTarget }
    const byWindow = await route.call(workflow.update, { path: TICKET, hash, change }, windowOf(a))
    expect(byWindow.kind).toBe('saved')
    expect(await service.update(b, entryPath(TICKET), hash, change)).toEqual(byWindow)
    expect((await api.tickets.read(c)).map((ticket) => ticket.hash)).toEqual([hash])
    expect(await api.tickets.write(c, entryPath(TICKET), hash, change)).toEqual(byWindow)
    expect(refreshed).toEqual([a, c])
    const written = await readFile(join(a, TICKET))
    expect((await readFile(join(c, TICKET))).equals(written)).toBe(true)
    expect((await readFile(join(b, TICKET))).equals(written)).toBe(true)
    expect(written.toString('utf8')).not.toBe(TEXT)
  })
})

describe('gleichzeitig über Fenster und Dienst', () => {
  it('verliert keine von zwei Änderungen derselben Datei: Die zweite erfährt den neuen Stand', async () => {
    const folder = await project('a')
    const { route, windowOf, service } = setup({ windows: [folder] })
    const { hash } = (await service.read(folder)).snapshot.tickets[0]!
    const tick = (index: number, label: string) => ({ kind: 'criterion' as const, index, label, checked: true })
    const [byWindow, byService] = await Promise.all([
      route.call(workflow.update, { path: TICKET, hash, change: tick(0, 'a') }, windowOf(folder)),
      service.update(folder, entryPath(TICKET), hash, tick(1, 'b'))
    ])
    expect([byWindow.kind, byService.kind].toSorted()).toEqual(['changed', 'saved'])
    // Wer `changed` bekam, wiederholt mit dem Stand aus der Antwort.
    const again =
      byService.kind === 'changed'
        ? await service.update(folder, entryPath(TICKET), byService.ticket!.hash, tick(1, 'b'))
        : await route.call(
            workflow.update,
            { path: TICKET, hash: byWindow.kind === 'changed' ? byWindow.ticket!.hash : '', change: tick(0, 'a') },
            windowOf(folder)
          )
    expect(again.kind).toBe('saved')
    const text = await readFile(join(folder, TICKET), 'utf8')
    expect(text).toContain('- [x] a')
    expect(text).toContain('- [x] b')
  })

  it('gibt zwei gleichzeitig angelegten Tickets verschiedene Nummern', async () => {
    const folder = await project('a')
    const { route, windowOf, service } = setup({ windows: [folder] })
    await Promise.all([
      route.call(workflow.createTicket, { ...input, title: 'Aus dem Fenster' }, windowOf(folder)),
      service.create(folder, { ...input, title: 'Vom Agenten' })
    ])
    expect(await numbersOf(folder)).toEqual(['01', '02', '03'])
  })
})

describe('derselbe Ordner, anders geschrieben', () => {
  /** Ein Dateisystem, dem Groß und klein im Pfad der Umgebung gleich ist, wie NTFS. */
  function caseless(real: AbsolutePath): EnvironmentFiles {
    const same = (path: unknown) => typeof path === 'string' && path.toLowerCase() === real.toLowerCase()
    return new Proxy(environmentFiles, {
      get(target, name) {
        const member: unknown = Reflect.get(target, name)
        if (typeof member !== 'function') return member
        return (environment: unknown, ...rest: unknown[]) =>
          Reflect.apply(member, target, [same(environment) ? real : environment, ...rest])
      }
    })
  }

  it('vergibt eine Nummer auch dann nur einmal, wenn zwei Aufrufer Groß und klein verschieden schreiben', async () => {
    const folder = await project('a')
    const { service } = setup({ files: caseless(folder) })
    await Promise.all([
      service.create(folder, { ...input, title: 'Eins' }),
      service.create(absolutePath(folder.toUpperCase()), { ...input, title: 'Zwei' })
    ])
    expect(await numbersOf(folder)).toEqual(['01', '02', '03'])
  })

  it.skipIf(process.platform === 'win32')('schreibt nichts über einen Verweis auf den Ordner', async () => {
    const folder = await project('a')
    const link = absolutePath(join(temp, 'verweis'))
    await symlink(folder, link)
    const { service } = setup({ windows: [folder] })
    // Der Datei-Port nimmt eine Umgebung nur unter ihrem aufgelösten Pfad an; eine zweite Nummer entsteht so nicht.
    expect(await service.create(link, input)).toEqual({ kind: 'invalid', reason: 'root' })
    expect(await numbersOf(folder)).toEqual(['01'])
  })
})

describe('Fenster der Umgebung', () => {
  it('frischt nach jedem Schreiben alle offenen auf, keine anderen, und braucht selbst keines', async () => {
    const [a, b, c] = [await project('a'), await project('b'), await project('c')]
    const { service, refreshed } = setup({ windows: [a, b, a] })
    await service.create(a, input)
    expect(refreshed).toEqual([a, a])
    await service.update(a, entryPath(TICKET), 'alt', { kind: 'archive' })
    expect(refreshed).toEqual([a, a, a, a])
    expect(await service.create(c, input)).toMatchObject({ kind: 'created' })
    expect(refreshed).toHaveLength(4)
  })

  const WINDOWS = absolutePath('C:\\Projekte\\App')

  it('nimmt den Ordner, wie das offene Fenster ihn nennt: Darunter kennt das Board die Worktrees', async () => {
    const { service, refreshed, board } = setup({ windows: [WINDOWS], platform: 'win32' })
    const read = vi
      .spyOn(board, 'read')
      .mockResolvedValue({ root: '.scratch', features: [], tickets: [], unreadable: [] })
    await service.read(absolutePath('c:\\projekte\\app'))
    expect(read).toHaveBeenCalledWith(WINDOWS, '.scratch')
    await service.update(absolutePath('c:\\projekte\\app'), entryPath('fremd.md'), 'x', { kind: 'archive' })
    expect(refreshed).toEqual([WINDOWS])
  })

  it('verwechselt zwei Ordner nicht, die sich unter macOS nur in Groß und klein unterscheiden', async () => {
    const [open, other] = [absolutePath('/p/App'), absolutePath('/p/app')]
    const { service, board } = setup({ windows: [open], platform: 'darwin' })
    const read = vi
      .spyOn(board, 'read')
      .mockResolvedValue({ root: '.scratch', features: [], tickets: [], unreadable: [] })
    await service.read(other)
    expect(read).toHaveBeenCalledWith(other, '.scratch')
  })
})
