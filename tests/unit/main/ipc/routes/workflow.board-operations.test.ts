/**
 * `board.*` durch das echte Tor auf echten Ordnern (workflow-board/67): Board lesen, Ticket anlegen und verschieben,
 * jeder Grund, und dieselben Dateien wie über die Route des Fensters, auch gleichzeitig.
 */
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { agentApiReply } from '@src/shared/agent-api/mcp-face'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import { MCP_REPLY_MAX_BYTES, replyBytes } from '@src/shared/mcp/tool-content'
import { memoryFiles } from '@tests/fakes/memory-files'
import { boardGate, type GateOptions, type Shown } from '@tests/support/board-gate'

const READY = '.scratch/terminal/issues/04-grundlage.md'
const UNCLEAR = '.scratch/agent-inbox/issues/03-spike.md'
const CLOSED = '.scratch/sessions/issues/28-uebergaenge.md'
const NEW = { feature: 'terminal', title: '  Größe & Maß  ', type: 'task', description: 'Eine Zeile.\n\n- Punkt ä' }

let temp: string
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-operations-')))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

/** Ein Projekt mit den Tickets aus `fixtures/workflow-tracker/`. */
async function project(name = 'a'): Promise<AbsolutePath> {
  const folder = join(temp, name)
  await cp(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(folder, '.scratch'), { recursive: true })
  return absolutePath(folder)
}

const setup = (environment: AbsolutePath, options: Partial<GateOptions> = {}) =>
  boardGate(environment, { files: environmentFiles, ...options })

const text = (environment: string, path: string) => readFile(join(environment, path), 'utf8')

describe('board.show', () => {
  it('nennt Spalten, Features und Tickets mit Status, Spalte und Blockern als Antwort, ohne absoluten Pfad', async () => {
    const environment = await project()
    const { show } = setup(environment, { level: 'see' })
    const shown = await show()
    expect(shown.columns.map(({ id }) => id)).toEqual(['inbox', 'clarify', 'ready', 'build', 'verify', 'closed'])
    const unmarked = { sunset: false, autopilot: false, fastlane: false }
    const revisionOf = async (feature: string) => sha256OfText(await text(environment, `.scratch/${feature}/spec.md`))
    expect(shown.features).toEqual([
      { id: 'agent-inbox', title: 'Agent inbox', ...unmarked, revision: '' },
      { id: 'sessions', title: 'Sitzungen', ...unmarked, revision: await revisionOf('sessions') },
      { id: 'terminal', title: 'Terminal', ...unmarked, revision: '' }
    ])
    expect(shown.tickets.map(({ ticket, column }) => [ticket, column])).toEqual([
      [UNCLEAR, 'clarify'],
      [CLOSED, 'closed'],
      [READY, 'ready'],
      ['.scratch/terminal/issues/12-abnahme.md', 'verify']
    ])
    // 28 im anderen Feature ist geschlossen, 05 und 09 gibt es nicht.
    expect(shown.tickets.at(-1)).toEqual({
      ticket: '.scratch/terminal/issues/12-abnahme.md',
      feature: 'terminal',
      number: '12',
      title: 'Abnahme auf beiden Systemen',
      type: 'task',
      status: 'ready-for-human',
      column: 'verify',
      blockedBy: ['04', '05', 'sessions/28', '09'],
      openBlockers: ['04', '05', '09'],
      revision: expect.stringMatching(/^[0-9a-f]+$/)
    })
    expect(shown.unreadable).toEqual([])
    expect(JSON.stringify(shown)).not.toContain(temp)
  })

  it('mit feature nur dieses, Blocker aus anderen zählen weiter; unlesbare Dateien stehen dabei', async () => {
    const environment = await project()
    for (const feature of ['terminal', 'sessions'])
      await writeFile(join(environment, `.scratch/${feature}/issues/90-kaputt.md`), Buffer.from([0xff, 0xfe, 0x00]))
    const { ask, show } = setup(environment, { level: 'see' })
    const shown = await show({ feature: 'terminal' })
    expect(shown.features.map(({ id }) => id)).toEqual(['terminal'])
    expect(shown.tickets.map(({ openBlockers }) => openBlockers)).toEqual([[], ['04', '05', '09']])
    expect(shown.unreadable).toEqual(['.scratch/terminal/issues/90-kaputt.md'])
    expect((await show()).unreadable).toHaveLength(2)
    expect(await ask('board.show', { feature: 'nichts' })).toEqual({ reason: 'not-found' })
  })

  it('ohne Ordner der Tickets board-unavailable, auch beim Anlegen', async () => {
    const environment = absolutePath(join(temp, 'leer'))
    await mkdir(environment)
    const { ask } = setup(environment)
    expect(await ask('board.show')).toEqual({ reason: 'board-unavailable' })
    expect(await ask('board.create-ticket', NEW)).toEqual({ reason: 'board-unavailable' })
  })

  /** `count` Tickets in zwei Features, je mit einem Titel dieser Länge und einem Blocker. */
  function many(count: number, title: number) {
    const entries = Array.from({ length: count }, (_, at) => {
      const path = `.scratch/${at % 2 ? 'eins' : 'zwei'}/issues/${at + 1}-ein-ticket-mit-langem-namen.md`
      return [path, `# ${at + 1}: ${'x'.repeat(title)}\n\n**Blocked by:** ${at + 3}\n\n**Status:** ready-for-agent\n`]
    })
    return memoryFiles(Object.fromEntries(entries) as Record<string, string>)
  }

  it('ein Board mit 3.000 Tickets passt in eine Antwort; ein größeres verweist auf feature', async () => {
    const environment = absolutePath('/projekt')
    const fits = await setup(environment, { files: many(3_000, 80) }).ask('board.show')
    if (!('ok' in fits)) throw new Error(fits.reason)
    expect((fits.value as Shown).tickets).toHaveLength(3_000)
    const reply = agentApiReply(fits)
    expect(reply.isError).toBe(false)
    expect(replyBytes(reply)).toBeLessThan(MCP_REPLY_MAX_BYTES)

    const { ask, show } = setup(environment, { files: many(1_500, 2_000) })
    expect(await ask('board.show')).toEqual({
      reason: 'reply-too-large',
      detail: { path: '/feature', rule: 'required' }
    })
    expect((await show({ feature: 'eins' })).tickets).toHaveLength(750)
  })

  it('ohne Zugriff läuft nichts; Anlegen und Verschieben verlangen Steuern', async () => {
    const environment = await project()
    const viewer = setup(environment, { level: 'view' })
    expect(await viewer.ask('board.show')).toEqual({ reason: 'access-pending' })
    const reader = setup(environment, { level: 'see' })
    expect(await reader.ask('board.create-ticket', NEW)).toEqual({ reason: 'access-pending' })
    const to = { ticket: READY, revision: 'x', column: 'build' }
    expect(await reader.ask('board.move-ticket', to)).toEqual({ reason: 'access-pending' })
    for (const { read } of [viewer, reader]) expect(read).not.toHaveBeenCalled()
  })
})

describe('board.create-ticket', () => {
  it('schreibt Byte für Byte dieselbe Datei wie das Fenster und nennt Bereich, Nummer und Stand', async () => {
    const [a, b] = [await project('a'), await project('b')]
    const operation = setup(a)
    const window = setup(b)
    const byWindow = await window.route.call(workflow.createTicket, NEW, window.page)
    const path = '.scratch/terminal/issues/13-groesse-mass.md'
    expect(byWindow).toEqual({ kind: 'created', path })
    expect(await operation.ask('board.create-ticket', NEW)).toEqual({
      ok: true,
      value: {
        ticket: path,
        feature: 'terminal',
        number: '13',
        revision: await window.revisionOf(path),
        worktreesKnown: false
      }
    })
    expect((await readFile(join(a, path))).equals(await readFile(join(b, path)))).toBe(true)
  })

  it('verlangt die Angabe des Features: Fehlt sie, ist die Eingabe ungültig und nichts entsteht', async () => {
    const { ask, show } = setup(await project())
    const { feature: _feature, ...without } = NEW
    expect(await ask('board.create-ticket', without)).toMatchObject({ reason: 'invalid-input' })
    expect((await show()).features.map(({ id }) => id)).not.toContain('ohne-feature')
  })

  it('liest und verschiebt ein Ticket ohne Feature aus dem Fenster wie jedes andere und legt weitere daneben an', async () => {
    const { ask, route, page, show, move } = setup(await project())
    const path = '.scratch/ohne-feature/issues/01-groesse-mass.md'
    expect(await route.call(workflow.createTicket, { ...NEW, feature: null }, page)).toEqual({ kind: 'created', path })
    expect((await show({ feature: 'ohne-feature' })).tickets.map(({ ticket }) => ticket)).toEqual([path])
    expect(await move(path, { status: 'ready-for-human' })).toMatchObject({ ok: true })
    expect(await ask('board.create-ticket', { ...NEW, feature: 'ohne-feature' })).toMatchObject({
      ok: true,
      value: { feature: 'ohne-feature', number: '02' }
    })
  })

  it('nimmt neben dem Fenster die nächste freie Nummer', async () => {
    const { ask, route, page, show } = setup(await project())
    await Promise.all([
      ask('board.create-ticket', { ...NEW, title: 'Vom Agenten' }),
      route.call(workflow.createTicket, { ...NEW, title: 'Aus dem Fenster' }, page),
      ask('board.create-ticket', { ...NEW, title: 'Noch eins' })
    ])
    const { tickets } = await show({ feature: 'terminal' })
    expect(tickets.map(({ ticket }) => ticket.split('/').at(-1)?.slice(0, 2))).toEqual(['04', '12', '13', '14', '15'])
  })

  it('nennt je Fehler einen Grund: kein Feature des Boards, eingestellt, nicht zu schreiben', async () => {
    const environment = await project()
    await mkdir(join(environment, '.scratch/ideen/issues'), { recursive: true })
    const { ask } = setup(environment)
    for (const feature of ['nichts', 'ideen', '../terminal', temp])
      expect(await ask('board.create-ticket', { ...NEW, feature }), feature).toEqual({ reason: 'not-found' })
    await writeFile(join(environment, '.scratch/terminal/spec.md'), '# T\n\n**Status:** sunset\n')
    expect(await ask('board.create-ticket', NEW)).toEqual({ reason: 'feature-sunset' })
    const files = memoryFiles({ [READY]: '# 04: A' })
    files.createExclusive = async () => ({ reason: 'no-space' })
    expect(await setup(absolutePath('/voll'), { files }).ask('board.create-ticket', NEW)).toEqual({
      reason: 'write-failed',
      detail: { file: { reason: 'no-space', entry: '.scratch/terminal/issues/05-groesse-mass.md' } }
    })
  })

  it('liegt das neue Ticket über der Grenze des Boards, sagt es die Antwort (M2-5)', async () => {
    const full = (count: number) =>
      memoryFiles(
        Object.fromEntries(
          Array.from({ length: count }, (_, at) => [`.scratch/voll/issues/${1_001 + at}-t.md`, '# 1: T\n'])
        )
      )
    const { ask, show } = setup(absolutePath('/projekt'), { files: full(2_000) })
    const input = { ...NEW, feature: 'voll' }
    const ticket = '.scratch/voll/issues/3001-groesse-mass.md'
    const value = { ticket, feature: 'voll', number: '3001', overLimit: true, worktreesKnown: false }
    expect(await ask('board.create-ticket', input)).toEqual({ ok: true, value })
    expect((await show()).truncated).toEqual({ features: false, ticketsOf: ['voll'] })
    const below = await setup(absolutePath('/projekt'), { files: full(1_999) }).ask('board.create-ticket', input)
    expect(below).toMatchObject({ ok: true, value: { number: '3000', revision: expect.any(String) } })
    expect(below).not.toHaveProperty('value.overLimit')
  })

  it.each([
    ['', 0, '05-groesse-mass.md', '05'],
    [', auch über der Grenze der Tickets (BOARD67-12)', 2_000, '2005-groesse-mass.md', '2005']
  ])('lässt sich das neue Ticket nur nicht lesen, nennt die Antwort keine Grenze%s', async (_, more, name, number) => {
    const others = Array.from({ length: more }, (_one, at) => [`.scratch/terminal/issues/${5 + at}-t.md`, '# 1: T\n'])
    const files = memoryFiles({ [READY]: '# 04: A', ...Object.fromEntries(others) })
    const { readText } = files
    files.readText = async (base, path, options) =>
      path.endsWith(name) ? { reason: 'failed' } : readText.call(files, base, path, options)
    const made = await setup(absolutePath('/projekt'), { files }).ask('board.create-ticket', NEW)
    expect(made).toEqual({
      ok: true,
      value: {
        ticket: `.scratch/terminal/issues/${name}`,
        feature: 'terminal',
        number,
        worktreesKnown: false
      }
    })
  })

  it('rückt das Feature beim Anlegen über die Grenze der Features, sagt es die Antwort (BOARD67-12)', async () => {
    const files = memoryFiles(
      Object.fromEntries(Array.from({ length: 500 }, (_, at) => [`.scratch/f${1_000 + at}/issues/01-t.md`, '# 1: T\n']))
    )
    const at = absolutePath('/projekt')
    const { createExclusive } = files
    files.createExclusive = async (...input) => {
      await files.makeFolder(at, entryPath('.scratch/a-neu/issues'), { parents: true })
      await createExclusive.call(files, at, entryPath('.scratch/a-neu/issues/01-t.md'), '# 1: T\n')
      return createExclusive.apply(files, input)
    }
    const made = await setup(at, { files }).ask('board.create-ticket', { ...NEW, feature: 'f1499' })
    expect(made).toMatchObject({ ok: true, value: { feature: 'f1499', number: '02', overLimit: true } })
    expect(made).not.toHaveProperty('value.revision')
  })

  it('ein Feature über der Grenze der Features kennt es nicht und legt nichts an (BOARD67-12)', async () => {
    const files = memoryFiles(
      Object.fromEntries(Array.from({ length: 501 }, (_, at) => [`.scratch/f${1_000 + at}/issues/01-t.md`, '# 1: T\n']))
    )
    const { ask } = setup(absolutePath('/projekt'), { files })
    expect(await ask('board.create-ticket', { ...NEW, feature: 'f1500' })).toEqual({ reason: 'not-found' })
    expect(await files.kind(absolutePath('/projekt'), entryPath('.scratch/f1500/issues/02-groesse-mass.md'))).toEqual({
      reason: 'missing'
    })
  })
})

describe('board.move-ticket', () => {
  it('Spalte und Status schreiben dieselbe Datei wie das Ziehen und der Status im Fenster', async () => {
    const [a, b] = [await project('a'), await project('b')]
    const operation = setup(a)
    const window = setup(b)
    for (const [path, to, change, at] of [
      [READY, { column: 'build' }, { kind: 'stage', stage: 'build' }, ['ready-for-agent', 'build']],
      [
        UNCLEAR,
        { status: 'ready-for-agent' },
        { kind: 'status', status: 'ready-for-agent' },
        ['ready-for-agent', 'ready']
      ]
    ] as const) {
      const hash = await window.revisionOf(path)
      await window.route.call(workflow.update, { path, hash, change }, window.page)
      expect(await operation.move(path, to)).toEqual({
        ok: true,
        value: {
          ticket: path,
          status: at[0],
          column: at[1],
          revision: await window.revisionOf(path),
          worktreesKnown: false
        }
      })
      expect(await text(a, path)).toBe(await text(b, path))
    }
  })

  it('anlegen, klären, ziehen: jeder Schritt mit dem Stand aus der Antwort davor', async () => {
    const { ask } = setup(await project())
    const step = async (operation: string, input: object) => {
      const answer = await ask(operation, input)
      if (!('ok' in answer)) throw new Error(answer.reason)
      return answer.value as { ticket: string; revision: string; column: string }
    }
    const made = await step('board.create-ticket', NEW)
    const { ticket } = made
    expect(await ask('board.move-ticket', { ticket, revision: made.revision, column: 'build' })).toEqual({
      reason: 'in-triage'
    })
    const ready = await step('board.move-ticket', { ticket, revision: made.revision, status: 'ready-for-agent' })
    expect(ready.column).toBe('ready')
    const built = await step('board.move-ticket', { ticket, revision: ready.revision, column: 'build' })
    expect(built).toMatchObject({ status: 'ready-for-agent', column: 'build' })
  })

  it('genau eins von column und status, revision ist Pflicht, wontfix und fremde Änderungen gehen nicht', async () => {
    const { ask } = setup(await project())
    const at = { ticket: READY, revision: 'x' }
    const either = { reason: 'invalid-input', detail: { path: '/column', rule: 'invalid_value' } }
    expect(await ask('board.move-ticket', at)).toEqual(either)
    expect(await ask('board.move-ticket', { ...at, column: 'build', status: 'needs-info' })).toEqual(either)
    expect(await ask('board.move-ticket', { ticket: READY, column: 'build' })).toEqual({
      reason: 'invalid-input',
      detail: { path: '/revision', rule: 'required' }
    })
    for (const more of [
      { status: 'wontfix' },
      { status: 'resolved' },
      { column: 'build', change: { kind: 'resolve' } },
      { column: 'build', folder: temp }
    ])
      expect(await ask('board.move-ticket', { ...at, ...more }), JSON.stringify(more)).toMatchObject({
        reason: 'invalid-input'
      })
  })

  it('ein unbekanntes Ticket ist not-found, auch außerhalb des Boards und der Umgebung', async () => {
    const environment = await project()
    const outside = join(await project('fremd'), READY)
    await writeFile(join(environment, 'README.md'), 'a')
    const { ask } = setup(environment)
    for (const ticket of ['.scratch/terminal/issues/99-nichts.md', 'README.md', `../fremd/${READY}`, outside])
      expect(await ask('board.move-ticket', { ticket, revision: 'x', column: 'build' }), ticket).toEqual({
        reason: 'not-found'
      })
  })

  it('jeder unzulässige Wechsel hat seinen Grund, und die Datei bleibt, wie sie ist', async () => {
    const environment = await project()
    const { ask, move } = setup(environment)
    const before = await Promise.all([READY, UNCLEAR, CLOSED].map((path) => text(environment, path)))
    const stale = { ticket: READY, revision: 'alt', column: 'build' }
    expect(await ask('board.move-ticket', stale)).toEqual({ reason: 'revision-changed' })
    expect(await move(READY, { column: 'nirgends' })).toEqual({ reason: 'column-refused' })
    expect(await move(READY, { column: 'closed' })).toEqual({ reason: 'column-refused' })
    expect(await move(UNCLEAR, { column: 'build' })).toEqual({ reason: 'in-triage' })
    expect(await move(CLOSED, { column: 'build' })).toEqual({ reason: 'ticket-closed' })
    expect(await move(CLOSED, { status: 'ready-for-agent' })).toEqual({ reason: 'ticket-closed' })
    await writeFile(join(environment, '.scratch/terminal/spec.md'), '# T\n\n**Status:** sunset\n')
    expect(await move(READY, { status: 'needs-info' })).toEqual({ reason: 'feature-sunset' })
    expect(await Promise.all([READY, UNCLEAR, CLOSED].map((path) => text(environment, path)))).toEqual(before)
    const locked = setup(absolutePath('/fest'), { files: memoryFiles({ [READY]: '# 04: A' }, [READY]) })
    expect(await locked.move(READY, { column: 'build' })).toEqual({
      reason: 'write-failed',
      detail: { file: { reason: 'read-only', entry: READY } }
    })
  })

  it('ein abgelehntes Ticket (wontfix) nimmt nur der Mensch zurück; ein alter Stand sagt zuerst revision-changed', async () => {
    const environment = await project()
    const { ask, move, revisionOf } = setup(environment)
    const old = await revisionOf(READY)
    await writeFile(join(environment, READY), '# 04: Grundlage\n\n**Status:** wontfix\n')
    const before = await text(environment, READY)
    for (const status of ['needs-triage', 'ready-for-agent', 'ready-for-human'])
      expect(await move(READY, { status }), status).toEqual({ reason: 'ticket-closed' })
    expect(await ask('board.move-ticket', { ticket: READY, revision: old, status: 'needs-info' })).toEqual({
      reason: 'revision-changed'
    })
    expect(await text(environment, READY)).toBe(before)
  })

  it('schreibt das Fenster zugleich, geht keine Änderung verloren: Der Zweite liest neu und wiederholt', async () => {
    const environment = await project()
    const { ask, move, revisionOf, route, page } = setup(environment)
    const hash = await revisionOf(READY)
    const tick = (stand: string) => {
      const change = { kind: 'criterion', index: 0, label: 'Startet', checked: true } as const
      return route.call(workflow.update, { path: READY, hash: stand, change }, page)
    }
    const [byWindow, byAgent] = await Promise.all([
      tick(hash),
      ask('board.move-ticket', { ticket: READY, revision: hash, column: 'build' })
    ])
    // Genau einer schrieb, der andere erfuhr es.
    expect(['ok' in byAgent, byWindow.kind === 'saved'].filter(Boolean)).toHaveLength(1)
    if ('ok' in byAgent) expect((await tick(await revisionOf(READY))).kind).toBe('saved')
    else {
      expect(byAgent).toEqual({ reason: 'revision-changed' })
      expect(await move(READY, { column: 'build' })).toMatchObject({ ok: true })
    }
    const written = await text(environment, READY)
    expect(written).toContain('- [x] Startet')
    expect(written).toContain('stage: build')
  })
})
