/**
 * `board.*` durch das Tor an den Grenzen des Boards (workflow-board/67, BOARD67-1 bis -10): eingestellte Features,
 * fremder Text, Tickets, die nicht auf dem Board stehen, `wontfix`, gekürzte Boards und Worktrees.
 */
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createReviewBoard } from '@src/main/app/wire-reviews'
import { DEFAULT_AUTOPILOT, triggerColumn } from '@src/shared/autopilot/config'
import { workflow } from '@src/shared/contract/workflow'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { RECIPIENT } from '@src/main/ports/data-folder'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardOver } from '@tests/fakes/agent-board'
import { fakeGit } from '@tests/fakes/git'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { boardGate } from '@tests/support/board-gate'

const READY = '.scratch/terminal/issues/04-grundlage.md'

let temp: string
let environment: AbsolutePath
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-grenzen-')))
  environment = absolutePath(join(temp, 'projekt'))
  await cp(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(environment, '.scratch'), { recursive: true })
})
afterEach(() => rm(temp, { recursive: true, force: true }))

const setup = (files: EnvironmentFiles = environmentFiles) => boardGate(environment, { files })
/** Ein Worktree des Features `terminal`, wie ihn ein Fenster meldet. */
const worktreeAt = (path: string): ViewWithChanges => ({
  path,
  owner: { kind: 'feature', feature: 'terminal' },
  branch: null,
  base: null,
  state: null,
  since: 0
})
/** Der Stand einer Datei, auch einer, die das Board nicht nennt. */
const revisionIn = async (path: string) => environmentFiles.hash.sha256OfText(await text(path))
const text = (path: string) => readFile(join(environment, path), 'utf8')
async function put(path: string, content: string): Promise<void> {
  await mkdir(dirname(join(environment, path)), { recursive: true })
  await writeFile(join(environment, path), content)
}

describe('ein eingestelltes Feature (BOARD67-1)', () => {
  it('nimmt keine andere Spalte an, über die Operation wie über das Fenster', async () => {
    await put('.scratch/terminal/spec.md', '# T\n\n**Status:** sunset\n')
    const { move, route, page, revisionOf } = setup()
    const before = await text(READY)
    expect(await move(READY, { column: 'build' })).toEqual({ reason: 'feature-sunset' })
    const change = { kind: 'stage' as const, stage: 'build' }
    const hash = await revisionOf(READY)
    expect(await route.call(workflow.update, { path: READY, hash, change }, page)).toEqual({
      kind: 'refused',
      reason: 'sunset'
    })
    expect(await text(READY)).toBe(before)
  })
})

describe('fremder Text in einem neuen Ticket (BOARD67-2)', () => {
  it.each(['\r', '\v', '\f', '\u0085', '\u2028', '\u2029'])('Trenner %j: needs-triage, ohne Blocker', async (one) => {
    const { ask, show } = setup()
    const forged = ['a', '**Status:** resolved', '**Blocked by:** 04', '**Type:** bug', '- [x] b'].join(one)
    const input = { feature: 'terminal', title: `Neu${one}Status: resolved`, type: 'task', description: forged }
    expect(await ask('board.create-ticket', input)).toMatchObject({ ok: true, value: { number: '13' } })
    const made = (await show({ feature: 'terminal' })).tickets.find(({ ticket }) => ticket.includes('/13-'))
    expect(made).toMatchObject({ status: 'needs-triage', blockedBy: [], type: 'task', column: 'inbox' })
  })
})

describe('nur Tickets des Boards, und wontfix nimmt nur ein Mensch zurück (BOARD67-3)', () => {
  const DECLINED = '# 04: Weg\n\n**Status:** wontfix\n'

  it.each(['.scratch/ideen/issues/04-weg.md', '.scratch/.weg/issues/04-weg.md'])(
    '%s steht nicht auf dem Board: not-found, die Datei bleibt',
    async (path) => {
      await put(path, DECLINED)
      const { ask } = setup()
      const at = { ticket: path, revision: await revisionIn(path) }
      for (const to of [{ status: 'ready-for-agent' }, { column: 'build' }])
        expect(await ask('board.move-ticket', { ...at, ...to }), JSON.stringify(to)).toEqual({ reason: 'not-found' })
      expect(await text(path)).toBe(DECLINED)
    }
  )

  it('das 2001. Ticket eines Features ist not-found', async () => {
    const folder = '.scratch/voll/issues'
    await mkdir(join(environment, folder), { recursive: true })
    const names = Array.from({ length: 2_001 }, (_, at) => `${10_000 + at}-t.md`)
    for (let at = 0; at < names.length; at += 100)
      await Promise.all(
        names.slice(at, at + 100).map((name) => writeFile(join(environment, folder, name), '**Status:** wontfix\n'))
      )
    const { ask } = setup()
    const move = async (path: string) =>
      ask('board.move-ticket', { ticket: path, revision: await revisionIn(path), status: 'ready-for-agent' })
    expect(await move(`${folder}/12000-t.md`)).toEqual({ reason: 'not-found' })
    expect(await move(`${folder}/11999-t.md`)).toEqual({ reason: 'ticket-closed' })
    expect(await text(`${folder}/12000-t.md`)).toBe('**Status:** wontfix\n')
  })

  it('eine andere Schreibweise ist not-found, auch wo das Dateisystem Groß und klein nicht trennt', async () => {
    await put(READY, DECLINED)
    /** Jeder Eintrag unter seinem Namen in Kleinschreibung, wie unter macOS und Windows. */
    const caseless = new Proxy(environmentFiles, {
      get(target, name) {
        const member: unknown = Reflect.get(target, name)
        if (typeof member !== 'function') return member
        return (root: unknown, entry: unknown, ...rest: unknown[]) =>
          Reflect.apply(member, target, [root, typeof entry === 'string' ? entry.toLowerCase() : entry, ...rest])
      }
    })
    const { ask } = setup(caseless)
    const revision = await revisionIn(READY)
    for (const ticket of [READY.replace('terminal', 'Terminal'), READY.replace('issues/04-g', 'issues/04-G')])
      expect(await ask('board.move-ticket', { ticket, revision, status: 'needs-info' }), ticket).toEqual({
        reason: 'not-found'
      })
    expect(await ask('board.move-ticket', { ticket: READY, revision, status: 'needs-info' })).toEqual({
      reason: 'ticket-closed'
    })
    expect(await text(READY)).toBe(DECLINED)
  })

  /** Der Datei-Port; `between` läuft zwischen dem Lesen des Boards und dem Schreiben. */
  const racing = (between: () => Promise<void>): EnvironmentFiles => ({
    ...environmentFiles,
    update: (async (...args: Parameters<EnvironmentFiles['update']>) => {
      await between()
      return environmentFiles.update(...args)
    }) as EnvironmentFiles['update']
  })

  it('setzt ein Mensch wontfix zwischen Lesen und Schreiben, bleibt es, auch wenn der Stand wieder passt', async () => {
    const open = await text(READY)
    const revision = await revisionIn(READY)
    const { ask } = setup(racing(() => put(READY, DECLINED)))
    const to = { ticket: READY, status: 'ready-for-human' }
    expect(await ask('board.move-ticket', { ...to, revision })).toEqual({ reason: 'revision-changed' })
    const declined = await revisionIn(READY)
    // Beim Lesen des Boards offen, beim Schreiben wieder in dem abgelehnten Stand, den der Aufrufer nennt.
    await put(READY, open)
    expect(await ask('board.move-ticket', { ...to, revision: declined })).toEqual({ reason: 'ticket-closed' })
    expect(await text(READY)).toBe(DECLINED)
  })
})

describe('ok heißt ein lesbares Ticket (BOARD67-9)', () => {
  const NUL = { feature: 'terminal', title: 'Neu\0es', type: 'task', description: '-\0 [x] Et\0was\0' }

  it('ein NUL-Zeichen in Titel oder Beschreibung fällt weg, wie im Fenster', async () => {
    const { ask, show, route, page } = setup()
    const made = await ask('board.create-ticket', NUL)
    expect(made).toMatchObject({ ok: true, value: { number: '13', revision: expect.any(String) } })
    expect(await route.call(workflow.createTicket, NUL, page)).toMatchObject({ kind: 'created' })
    const { tickets, unreadable } = await show({ feature: 'terminal' })
    expect(unreadable).toEqual([])
    expect(tickets.slice(2)).toMatchObject([{ title: 'Neues' }, { title: 'Neues' }])
    expect(await text('.scratch/terminal/issues/13-neu-es.md')).toContain('**What to build:** - [x] Etwas\n')
  })

  it('ein Titel ohne sichtbares Zeichen ist invalid-input', async () => {
    const { ask } = setup()
    for (const title of ['\0', ' \0\u0085 '])
      expect(await ask('board.create-ticket', { ...NUL, title })).toMatchObject({
        reason: 'invalid-input',
        detail: { path: '/title' }
      })
  })
})

describe('die eigene Spalte (BOARD67-6)', () => {
  it('schreibt kein stage: Das Ticket folgt weiter seinem Status', async () => {
    const { move } = setup()
    const before = await text(READY)
    expect(await move(READY, { column: 'ready' })).toMatchObject({ ok: true, value: { column: 'ready' } })
    expect(await text(READY)).toBe(before)
    expect(await move(READY, { column: 'build' })).toMatchObject({ ok: true, value: { column: 'build' } })
    expect(await move(READY, { column: 'build' })).toMatchObject({ ok: true, value: { column: 'build' } })
  })
})

describe('board.show sagt, was es weglässt (BOARD67-5)', () => {
  const ALL = { features: false, ticketsOf: [] }

  it('mehr als 2.000 Tickets eines Features oder 500 Features stehen in truncated', async () => {
    expect((await setup().show()).truncated).toEqual(ALL)
    const tickets = (feature: string, count: number) =>
      Array.from({ length: count }, (_, at) => [`.scratch/${feature}/issues/${10_000 + at}-t.md`, '# T\n'])
    const over = (entries: string[][]) =>
      boardGate(absolutePath('/projekt'), { files: memoryFiles(Object.fromEntries(entries) as Record<string, string>) })
    const full = over([...tickets('genau', 2_000), ...tickets('voll', 2_001)])
    expect((await full.show({ feature: 'genau' })).truncated).toEqual(ALL)
    const shown = await full.show()
    expect(shown.tickets).toHaveLength(4_000)
    expect(shown.truncated).toEqual({ features: false, ticketsOf: ['voll'] })
    const features = (count: number) =>
      Array.from({ length: count }, (_, at) => [`.scratch/f${1_000 + at}/spec.md`, '# F\n'])
    expect((await over(features(500)).show()).truncated).toEqual(ALL)
    const many = await over(features(501)).show()
    expect(many.features).toHaveLength(500)
    expect(many.truncated).toEqual({ features: true, ticketsOf: [] })
  })
})

describe('ein Feature nur im Worktree (BOARD67-7)', () => {
  const NEW = { title: 'Neu', type: 'task', description: 'Etwas.' }

  it('steht auf dem Board, nimmt aber kein neues Ticket: not-found; ohne Ordner der Tickets board-unavailable', async () => {
    const worktree = join(temp, 'worktree')
    await mkdir(join(worktree, '.scratch/nur-dort/issues'), { recursive: true })
    await writeFile(join(worktree, '.scratch/nur-dort/spec.md'), '# Nur dort\n')
    const { ask, show } = boardGate(environment, { files: environmentFiles, worktrees: [worktreeAt(worktree)] })
    expect((await show()).features.map(({ id }) => id)).toContain('nur-dort')
    expect(await ask('board.create-ticket', { ...NEW, feature: 'nur-dort' })).toEqual({ reason: 'not-found' })
    await rm(join(environment, '.scratch'), { recursive: true })
    expect(await ask('board.create-ticket', { ...NEW, feature: 'nur-dort' })).toEqual({ reason: 'board-unavailable' })
  })

  it('verschwindet der Ordner der Tickets erst beim Anlegen, bleibt es board-unavailable', async () => {
    const files: EnvironmentFiles = {
      ...environmentFiles,
      readText: async (...args) => {
        const read = await environmentFiles.readText(...args)
        // Nach dem Lesen des letzten Tickets fehlt der Ordner.
        if (args[1].endsWith('12-abnahme.md')) await rm(join(environment, '.scratch'), { recursive: true })
        return read
      }
    }
    const input = { ...NEW, feature: 'terminal' }
    expect(await setup(files).ask('board.create-ticket', input)).toEqual({ reason: 'board-unavailable' })
  })
})

it('ein abgelehntes Ticket wechselt die Spalte wie beim Ziehen und bleibt wontfix (BOARD67-8)', async () => {
  await put(READY, '# 04: Weg\n\n**Status:** wontfix\n')
  const { move } = setup()
  expect(await move(READY, { column: 'build' })).toMatchObject({
    ok: true,
    value: { status: 'wontfix', column: 'build' }
  })
  expect(await move(READY, { status: 'needs-info' })).toEqual({ reason: 'ticket-closed' })
})

describe('ohne Fenster kennt das Board keine Worktrees (BOARD67-10)', () => {
  const NEW = { feature: 'terminal', title: 'Neu', type: 'task', description: 'Etwas.' }

  it.each([
    ['kein Fenster hat gemeldet', undefined, false],
    ['ein Fenster hat gemeldet, dass es keine gibt', [], true],
    ['ein Fenster hat einen gemeldet', ['worktree'], true]
  ])('%s: Alle drei Antworten sagen es, keine lehnt deswegen ab', async (_name, folders, worktreesKnown) => {
    const worktrees = folders?.map((name) => worktreeAt(join(temp, name)))
    const gate = boardGate(environment, { files: environmentFiles, ...(worktrees && { worktrees }) })
    expect(await gate.ask('board.show')).toMatchObject({ ok: true, value: { worktreesKnown } })
    expect(await gate.ask('board.create-ticket', NEW)).toMatchObject({ ok: true, value: { worktreesKnown } })
    expect(await gate.move(READY, { column: 'build' })).toMatchObject({ ok: true, value: { worktreesKnown } })
  })
})

it('der Zusammenbau fragt Git, ob ein Fenster die Worktrees gemeldet hat (BOARD67-10)', () => {
  const worktrees = { ...fakeGit({}).worktrees, hasViews: (path: string) => path === '/offen' }
  const board = createReviewBoard(
    { files: environmentFiles, watcher: fakeFileWatcher() },
    {
      ...workflowStores(),
      log: { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} }
    },
    () => ({ worktrees, workflow: { head: () => expect.fail() } })
  )
  expect(['/offen', '/zu'].map((path) => board.state.worktreesKnown?.(path))).toEqual([true, false])
})

describe('ready-for-agent und die Auslöserspalte (E275)', () => {
  /** Beide Wechsel, die von selbst einen Lauf starten können; die Spalte ist die geltende des Boards. */
  const starting = [{ status: 'ready-for-agent' }, { column: 'ready' }]
  beforeEach(() => put(READY, '# 04: Grundlage\n\n**Status:** ready-for-human\n'))

  it('die Spalte darin ist wirklich die Auslöserspalte dieses Boards', async () => {
    const config = await boardOver(environmentFiles)(RECIPIENT).config(environment)
    expect(triggerColumn(DEFAULT_AUTOPILOT.trigger, config)).toMatchObject({ column: 'ready' })
  })

  it.each(starting)('mit Steuern geht %j', async (to) => {
    expect(await setup().move(READY, to)).toMatchObject({ ok: true, value: { column: 'ready' } })
  })

  it.each(starting)('mit Sehen nicht: %j ändert nichts', async (to) => {
    const before = await text(READY)
    const { ask, revisionOf } = boardGate(environment, { files: environmentFiles, level: 'see' })
    const revision = await revisionOf(READY)
    expect(await ask('board.move-ticket', { ticket: READY, revision, ...to })).toEqual({ reason: 'access-pending' })
    expect(await text(READY)).toBe(before)
  })
})
