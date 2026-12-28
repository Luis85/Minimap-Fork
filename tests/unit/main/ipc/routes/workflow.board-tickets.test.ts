/**
 * Fenster und Dienst ohne Fenster schreiben Tickets auf demselben Weg (workflow-board/67): die echte Route und
 * `createBoardTickets` über demselben Board, auf echten Ordnern.
 */
import { pathPlatformFor } from '@src/shared/path-containment'
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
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
import type { BoardTicketsParts } from '@src/main/workflow/board-tickets'
import { boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { routeHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'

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

/** Route und Dienst über einem Board; `refreshed` nennt die Umgebungen, deren Zuhörer neu lesen sollten. */
function setup({
  files = environmentFiles,
  windows = [],
  platform = pathPlatformFor(process.platform)
}: SetupOptions = {}) {
  const refreshed: string[] = []
  const board = createBoard({
    files,
    watcher: fakeFileWatcher(),
    log: { error: vi.fn() }
  })
  vi.spyOn(board.watch, 'refresh').mockImplementation((environment) => void refreshed.push(environment))
  const pages = windows.map((path, at) => ({ environment: { path, name: '' }, page: fakePage(at + 1) as Page }))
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
  const operations = windowOperations(servicesOf(boardServicesOver(parts as never)), parts.registry)
  const route = routeHarness<Page>((router) => routeWorkflow(router, { ...parts, operations }))
  const windowOf = (path: AbsolutePath) => pages.find(({ environment }) => environment.path === path)!.page
  const api = extensionApiParts({
    ...parts,
    settings: {},
    platform: { id: platform === 'posix' ? 'linux' : platform }
  } as unknown as Parameters<typeof extensionApiParts>[0])
  return { route, windowOf, refreshed, board, api, service: createBoardTickets(parts as unknown as BoardTicketsParts) }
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
    // Auch `b`, das kein Fenster zeigt: Die Wächter gehören der Umgebung (workflow-board/71).
    expect(refreshed).toEqual([a, b, c])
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
})

describe('Fenster der Umgebung', () => {
  it('sagt nach jedem Schreiben der Umgebung Bescheid, einmal für alle Fenster, und braucht selbst keines', async () => {
    const [a, b, c] = [await project('a'), await project('b'), await project('c')]
    const { service, refreshed } = setup({ windows: [a, b, a] })
    await service.create(a, input)
    expect(refreshed).toEqual([a])
    await service.update(a, entryPath(TICKET), 'alt', { kind: 'archive' })
    expect(refreshed).toEqual([a, a])
    expect(await service.create(c, input)).toMatchObject({ kind: 'created' })
    expect(refreshed).toEqual([a, a, c])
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
