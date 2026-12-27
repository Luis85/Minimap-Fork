/**
 * Wann ein Feature eingestellt ist, wenn das Board es nicht oder anders zeigt als der Hauptordner (workflow-board/67,
 * M2-2, M2-4, M2-46, M2-47): Eine Auflistung oder eine `spec.md` scheitert, das Feature liegt über der Grenze, in einem
 * Ordner, der kein Feature ist, oder heißt auf der Platte anders geschrieben. Gesperrt ist, was die `spec.md` im
 * Hauptordner einstellt oder das Board eingestellt zeigt. Sonst gilt seine aktive `spec.md`, danach die, die das Board
 * wirklich gelesen hat. Ließ sich etwas nicht lesen, sperrt jede aus einem Worktree oder dem Ordner des Tickets, die es
 * einstellt. Alle Lagen stehen in der Tabelle „Hauptordner mal Board“. Dasselbe gilt für neue Tickets.
 * Echte Dateien; was sich als root nicht nachstellen lässt, stellt ein Port darüber nach.
 */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createSerially, type BoardWrite } from '@src/main/workflow/board'
import { createWorkflowReader } from '@src/main/workflow/read'
import { createTicket, updateTicket, writeTicket } from '@src/main/workflow/write-ticket'
import { absolutePath, sessionIdFrom, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import type { Change } from '@src/shared/workflow/apply-change'
import { relativePath } from '@src/shared/workflow/paths'
import type { BoardWorktree } from '@src/shared/workflow/worktree-tickets'
import { quickAcceptanceOf } from '@tests/fakes/quick-acceptance'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { boardGate } from '@tests/support/board-gate'
import { config } from '../workflow/workflow.testutil'

const SUNSET = '# F\n\n**Status:** sunset\n'
const ACTIVE = '# F\n\n**Status:** active\n'
const OPEN = '# 04: T\n\n**Status:** ready-for-agent\n'
/** Steht in der Prüfspalte: Nur dort nimmt ein Ticket ein Urteil an. */
const REVIEW = `---\nstage: verify\n---\n${OPEN}`
const SESSION = sessionIdFrom('11111111-1111-4111-8111-111111111111')!

let temp: string
let environment: AbsolutePath
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-ungesehen-')))
  environment = absolutePath(join(temp, 'projekt'))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

const entry = (path: string): EntryPath => relativePath(path)!
const ticketOf = (feature: string) => entry(`.scratch/${feature}/issues/04-t.md`)
const text = (path: string, base: string = environment) => readFile(join(base, path), 'utf8')
async function put(path: string, content: string, base: string = environment): Promise<void> {
  await mkdir(dirname(join(base, path)), { recursive: true })
  await writeFile(join(base, path), content)
}
async function putFeature(feature: string, spec: string, ticket = OPEN, base: string = environment): Promise<void> {
  await put(`.scratch/${feature}/spec.md`, spec, base)
  await put(ticketOf(feature), ticket, base)
}

/** Der echte Port, nur scheitert das Auflisten von `folder` im Hauptordner, solange `broken` es sagt. */
const withoutList = (folder: string, broken: () => boolean = () => true): EnvironmentFiles => ({
  ...environmentFiles,
  list: async (base, listed, options) =>
    base === environment && listed === folder && broken()
      ? { reason: 'failed' }
      : environmentFiles.list(base, listed, options)
})

/** Ein Dateisystem ohne Groß und klein: `.scratch/F/…` meint den Ordner `f`, aufgelistet heißt er weiter `f`. */
const caseless = (): EnvironmentFiles => {
  const onDisk = (path: EntryPath) => entry(path.replace(/^\.scratch\/F(?=\/|$)/, '.scratch/f'))
  return {
    ...environmentFiles,
    readText: (base, path, options) => environmentFiles.readText(base, onDisk(path), options),
    list: (base, path, options) => environmentFiles.list(base, onDisk(path), options),
    kind: (base, path, options) => environmentFiles.kind(base, onDisk(path), options),
    update: ((base: AbsolutePath, path: EntryPath, ...rest: [never, never]) =>
      environmentFiles.update(base, onDisk(path), ...rest)) as EnvironmentFiles['update']
  }
}

/** Ein Dateisystem ohne Groß und klein, auf dem die Spezifikation `Spec.md` heißt: `spec.md` meint sie auch. */
const upperSpec = (): EnvironmentFiles => ({
  ...environmentFiles,
  readText: (base, path, options) =>
    environmentFiles.readText(base, entry(path.replace(/\/spec\.md$/, '/Spec.md')), options)
})

/** Nur das Board (es liest mit einer Grenze) kann `spec.md` nicht lesen; der Schreiber danach oder davor kann es. */
const boardWithoutSpec = (): EnvironmentFiles => ({
  ...environmentFiles,
  readText: async (base, path, options) =>
    path.endsWith('/spec.md') && options?.maxBytes !== undefined
      ? { reason: 'failed' }
      : environmentFiles.readText(base, path, options)
})

const writeWith = (files: EnvironmentFiles, worktrees: readonly BoardWorktree[] = []): BoardWrite => ({
  state: { readWorkflow: createWorkflowReader(), serially: createSerially(), worktreesOf: () => worktrees },
  files,
  environmentPath: environment,
  config,
  language: 'de'
})
const worktreeAt = (name: string): BoardWorktree => ({
  path: join(temp, name),
  owner: { kind: 'feature', feature: 'f' },
  changed: ['.scratch/'],
  committed: []
})

const review = (action: Extract<Change, { kind: 'review' }>['action']): Change => ({
  kind: 'review',
  action,
  date: '2026-12-25',
  notes: []
})
const verdict = { date: '2026-12-25', verdict: 'accept', reason: 'Passt.' } as const
/** Jede Änderung, die ein eingestelltes Feature ablehnt. */
const refusedChanges: [string, Change][] = [
  ['Status', { kind: 'status', status: 'needs-info' }],
  ['Spalte', { kind: 'stage', stage: 'build' }],
  ['Abnahme', review({ kind: 'accept' })],
  ['Rückgabe', review({ kind: 'return', task: 'Noch einmal.', selected: [] })],
  ['Empfehlung', review({ kind: 'recommend', verdict })]
]

/** Jeder Schreibweg lässt Spalte und Status des Tickets, wie sie sind; eine Session hängt sich nur an. */
async function expectProtected(files: EnvironmentFiles, feature: string, worktrees?: readonly BoardWorktree[]) {
  const path = ticketOf(feature)
  const write = writeWith(files, worktrees)
  const read = await files.readText(environment, path)
  if (!('text' in read)) throw new Error(read.reason)
  const answers: Record<string, unknown> = {}
  for (const [name, change] of refusedChanges) answers[name] = await updateTicket(write, path, read.version, change)
  expect(answers).toEqual(
    Object.fromEntries(refusedChanges.map(([name]) => [name, { kind: 'refused', reason: 'sunset' }]))
  )
  const linked = await writeTicket(write, path, undefined, { kind: 'linkSession', sessionId: SESSION, stage: 'build' })
  expect(linked).toMatchObject({ kind: 'saved', ticket: { stage: 'verify', sessions: [SESSION] } })
}

describe('das Board zeigt das eingestellte Feature nicht: Die spec.md entscheidet (M2-4)', () => {
  it.each(['.scratch', '.scratch/f'])('das Auflisten von %s scheitert', async (folder) => {
    await putFeature('f', SUNSET, REVIEW)
    await expectProtected(withoutList(folder), 'f')
  })

  it('das Feature ist das 501.', async () => {
    await putFeature('z', SUNSET, REVIEW)
    for (let at = 0; at < 500; at++) await mkdir(join(environment, `.scratch/f${at}`))
    await expectProtected(environmentFiles, 'z')
  })

  it.each(['ideen', '.weg'])('der Ordner %s ist kein Feature', async (folder) => {
    await putFeature(folder, SUNSET, REVIEW)
    await expectProtected(environmentFiles, folder)
  })

  it('der Ordner heißt auf der Platte anders geschrieben', async () => {
    await putFeature('f', SUNSET, REVIEW)
    await expectProtected(caseless(), 'F')
  })

  it.each([
    ['hat keine spec.md', undefined],
    ['sagt aktiv', ACTIVE]
  ])('nur ein Worktree stellt das Feature ein, der des Tickets %s', async (_, other) => {
    await mkdir(join(environment, '.scratch'), { recursive: true })
    await put(ticketOf('f'), OPEN, join(temp, 'w2'))
    await put('.scratch/f/spec.md', SUNSET, join(temp, 'w1'))
    if (other) await put('.scratch/f/spec.md', other, join(temp, 'w2'))
    const write = writeWith(withoutList('.scratch'), [worktreeAt('w1'), worktreeAt('w2')])
    const change: Change = { kind: 'status', status: 'needs-info' }
    const hash = environmentFiles.hash.sha256OfText(OPEN)
    expect(await updateTicket(write, ticketOf('f'), hash, change)).toEqual({ kind: 'refused', reason: 'sunset' })
  })

  it('der Ordner im Hauptordner lässt sich nicht auflisten: Der aktive Stand eines Worktrees springt nicht ein', async () => {
    await putFeature('f', SUNSET, REVIEW)
    await putFeature('f', ACTIVE, REVIEW, join(temp, 'w1'))
    await expectProtected(withoutList('.scratch/f'), 'f', [worktreeAt('w1')])
  })

  it('kein Fenster hat den Worktree des Tickets gemeldet: Es gilt dessen spec.md', async () => {
    await mkdir(join(environment, '.scratch'), { recursive: true })
    const copy = absolutePath(join(temp, 'w1'))
    await putFeature('f', SUNSET, REVIEW, copy)
    const change: Change = { kind: 'linkSession', sessionId: SESSION, stage: 'build' }
    const linked = await writeTicket(writeWith(environmentFiles), ticketOf('f'), undefined, change, copy)
    expect(linked).toMatchObject({ kind: 'saved', ticket: { stage: 'verify' } })
  })
})

describe('das Board zeigt das Feature aktiv, obwohl der Hauptordner es einstellt (M2-4)', () => {
  /** `z` ist im Hauptordner das 501. und eingestellt; ein Worktree hat es aktiv. */
  async function hiddenByWorktree(ticket: string) {
    await putFeature('z', SUNSET, ticket)
    for (let at = 0; at < 500; at++) await mkdir(join(environment, `.scratch/f${at}`))
    await putFeature('z', ACTIVE, ticket, join(temp, 'w1'))
  }

  it('im Hauptordner das 501., im Worktree aktiv', async () => {
    await hiddenByWorktree(REVIEW)
    await expectProtected(environmentFiles, 'z', [worktreeAt('w1')])
  })

  it('ebenso durch das Tor und das Fenster', async () => {
    await hiddenByWorktree(OPEN)
    const worktrees = [{ ...worktreeAt('w1'), branch: null, base: null, state: null, since: 0 }]
    const { move, route, page } = boardGate(environment, { files: environmentFiles, worktrees })
    const path = ticketOf('z')
    expect(await move(path, { column: 'build' })).toEqual({ reason: 'feature-sunset' })
    expect(await move(path, { status: 'needs-info' })).toEqual({ reason: 'feature-sunset' })
    const input = { path, hash: environmentFiles.hash.sha256OfText(OPEN), change: refusedChanges[0]![1] as never }
    expect(await route.call(workflow.update, input, page)).toEqual({ kind: 'refused', reason: 'sunset' })
  })

  it('die Datei heißt Spec.md auf einem Dateisystem ohne Groß und klein', async () => {
    await put('.scratch/f/Spec.md', SUNSET)
    await put(ticketOf('f'), REVIEW)
    await expectProtected(upperSpec(), 'f')
  })

  it('das Board kann die spec.md im Hauptordner nicht lesen', async () => {
    await putFeature('f', SUNSET, REVIEW)
    await expectProtected(boardWithoutSpec(), 'f')
    await put(ticketOf('f'), REVIEW)
    const hash = environmentFiles.hash.sha256OfText(REVIEW)
    const board = writeWith(boardWithoutSpec())
    const parts = { board, files: board.files, boardConfig: workflowStores().boardConfig }
    const quick = quickAcceptanceOf(parts, environment, { kind: 'owner' })
    const accepted = await quick.accept(ticketOf('f'), hash, async () => true)
    expect(accepted).toEqual({ reason: 'confirm' })
    expect(await text(ticketOf('f'))).toBe(REVIEW)
  })

  it('das Board nimmt das Feature aus einem Worktree und kann dessen spec.md nicht lesen', async () => {
    await put('.scratch/f/notiz.txt', 'x')
    await put(ticketOf('f'), OPEN, join(temp, 'w1'))
    await put('.scratch/f/spec.md', SUNSET, join(temp, 'w1'))
    const hash = environmentFiles.hash.sha256OfText(OPEN)
    const write = writeWith(boardWithoutSpec(), [worktreeAt('w1')])
    for (const [, change] of refusedChanges.slice(0, 2))
      expect(await updateTicket(write, ticketOf('f'), hash, change)).toEqual({ kind: 'refused', reason: 'sunset' })
  })

  it('auch der Schreiber kann sie im Hauptordner nicht lesen: Ein Worktree, der es einstellt, sperrt', async () => {
    await putFeature('f', SUNSET, REVIEW)
    await putFeature('f', SUNSET, REVIEW, join(temp, 'w1'))
    const files: EnvironmentFiles = {
      ...environmentFiles,
      readText: async (base, path, options) =>
        base === environment && path.endsWith('/spec.md')
          ? { reason: 'failed' }
          : environmentFiles.readText(base, path, options)
    }
    await expectProtected(files, 'f', [worktreeAt('w1')])
  })
})

describe('durch das Tor und das Fenster (M2-4)', () => {
  it.each(['.scratch', '.scratch/f'])(
    'das Auflisten von %s scheitert erst zwischen Prüfung und Schreiben',
    async (folder) => {
      await putFeature('f', SUNSET)
      let writing = false
      const files: EnvironmentFiles = {
        ...withoutList(folder, () => writing),
        update: (async (...args: Parameters<EnvironmentFiles['update']>) => {
          writing = true
          try {
            return await environmentFiles.update(...args)
          } finally {
            writing = false
          }
        }) as EnvironmentFiles['update']
      }
      const { move, route, page, revisionOf } = boardGate(environment, { files })
      const path = ticketOf('f')
      expect(await move(path, { column: 'build' })).toEqual({ reason: 'feature-sunset' })
      expect(await move(path, { status: 'needs-info' })).toEqual({ reason: 'feature-sunset' })
      const hash = await revisionOf(path)
      for (const change of [
        { kind: 'stage' as const, stage: 'build' },
        { kind: 'status' as const, status: 'needs-info' as const }
      ])
        expect(await route.call(workflow.update, { path, hash, change }, page)).toEqual({
          kind: 'refused',
          reason: 'sunset'
        })
      expect(await text(path)).toBe(OPEN)
    }
  )
})

describe('der Schutz sperrt nicht mehr als vorher (M2-4)', () => {
  const change: Change = { kind: 'status', status: 'needs-info' }
  const hash = environmentFiles.hash.sha256OfText(OPEN)

  it('das Feature ist aktiv: Das Ticket lässt sich ändern, obwohl das Board es nicht zeigt', async () => {
    await putFeature('f', ACTIVE)
    const write = writeWith(withoutList('.scratch'), [worktreeAt('w1')])
    // Ein Worktree mit einem alten Stand zählt nicht: Der Hauptordner sagt es.
    await put('.scratch/f/spec.md', SUNSET, join(temp, 'w1'))
    expect(await updateTicket(write, ticketOf('f'), hash, change)).toMatchObject({ kind: 'saved' })
  })

  it('auch die spec.md ist nicht lesbar: Das Ticket lässt sich ändern wie bisher', async () => {
    await putFeature('f', SUNSET)
    const files: EnvironmentFiles = {
      ...withoutList('.scratch'),
      readText: async (base, path, options) =>
        path.endsWith('spec.md') ? { reason: 'failed' } : environmentFiles.readText(base, path, options)
    }
    expect(await updateTicket(writeWith(files), ticketOf('f'), hash, change)).toMatchObject({ kind: 'saved' })
  })

  it('zeigt das Board das Feature aktiv aus einem Worktree, gilt das Board', async () => {
    await put('.scratch/f/notiz.txt', 'x')
    await putFeature('f', ACTIVE, OPEN, join(temp, 'w1'))
    const write = writeWith(environmentFiles, [worktreeAt('w1')])
    expect(await updateTicket(write, ticketOf('f'), hash, change)).toMatchObject({ kind: 'saved' })
  })
})

describe('Hauptordner mal Board: wann ein Feature gesperrt ist (M2-4, M2-46, M2-47)', () => {
  const change: Change = { kind: 'status', status: 'needs-info' }
  const hash = environmentFiles.hash.sha256OfText(OPEN)
  /** Was die `spec.md` im Hauptordner sagt und wie oft der Schreiber daran scheitert, bevor er sie liest. */
  const mains = {
    aktiv: [ACTIVE, 0],
    eingestellt: [SUNSET, 0],
    fehlt: [undefined, 0],
    'einmal unlesbar, dann aktiv': [ACTIVE, 1],
    'einmal unlesbar, dann eingestellt': [SUNSET, 1],
    'einmal unlesbar, dann fehlt': [undefined, 1],
    'dauerhaft unlesbar': [SUNSET, Infinity]
  } as const
  /** Woher das Board das Feature zeigt: aus dem Worktree `w1`, dessen `spec.md` es liest oder nicht. */
  const boards = {
    'aktiv gelesen': [ACTIVE, true],
    'eingestellt gelesen': [SUNSET, true],
    'keine spec.md gelesen': [ACTIVE, false]
  } as const
  const open = { 'aktiv gelesen': 'frei', 'eingestellt gelesen': 'gesperrt' } as const
  const always = 'gesperrt' as const
  const table: Record<keyof typeof mains, Record<keyof typeof boards, 'frei' | 'gesperrt'>> = {
    aktiv: { ...open, 'keine spec.md gelesen': 'frei' },
    eingestellt: { 'aktiv gelesen': always, 'eingestellt gelesen': always, 'keine spec.md gelesen': always },
    fehlt: { ...open, 'keine spec.md gelesen': 'gesperrt' },
    'einmal unlesbar, dann aktiv': { ...open, 'keine spec.md gelesen': 'frei' },
    'einmal unlesbar, dann eingestellt': {
      'aktiv gelesen': always,
      'eingestellt gelesen': always,
      'keine spec.md gelesen': always
    },
    'einmal unlesbar, dann fehlt': { ...open, 'keine spec.md gelesen': 'gesperrt' },
    'dauerhaft unlesbar': { ...open, 'keine spec.md gelesen': 'gesperrt' }
  }
  const cells = Object.entries(table).flatMap(([main, row]) =>
    Object.entries(row).map(([board, expected]) => [main, board, expected] as const)
  ) as [keyof typeof mains, keyof typeof boards, 'frei' | 'gesperrt'][]

  /** Der alte Worktree `w2` stellt das Feature in jeder Lage ein; das Board zeigt es aus `w1`. */
  async function situation(main: keyof typeof mains, board: keyof typeof boards) {
    const [mainSpec, failures] = mains[main]
    const [boardSpec, readable] = boards[board]
    await put(ticketOf('f'), OPEN)
    if (mainSpec) await put('.scratch/f/spec.md', mainSpec)
    await put('.scratch/f/spec.md', boardSpec, join(temp, 'w1'))
    await put('.scratch/f/spec.md', SUNSET, join(temp, 'w2'))
    let left: number = failures
    const files: EnvironmentFiles = {
      ...withoutList('.scratch/f'),
      readText: async (base, path, options) => {
        if (!path.endsWith('/spec.md')) return environmentFiles.readText(base, path, options)
        const byBoard = options?.maxBytes !== undefined
        if (byBoard ? !readable : base === environment && left-- > 0) return { reason: 'failed' }
        return environmentFiles.readText(base, path, options)
      }
    }
    return writeWith(files, [worktreeAt('w1'), worktreeAt('w2')])
  }

  it.each(cells)('Hauptordner %s, Board %s: %s', async (main, board, expected) => {
    const changed = await updateTicket(await situation(main, board), ticketOf('f'), hash, change)
    expect(changed).toMatchObject(expected === 'frei' ? { kind: 'saved' } : { kind: 'refused', reason: 'sunset' })
    const input = { feature: 'f', title: 'Neu', type: 'task', description: 'Etwas.' }
    const made = await createTicket(await situation(main, board), input)
    expect(made).toMatchObject(expected === 'frei' ? { kind: 'created' } : { kind: 'invalid', reason: 'sunset' })
  })
})

describe('kein neues Ticket in ein Feature, das das Board als eingestellt zeigt (M2-2)', () => {
  const input = { feature: 'f', title: 'Neu', type: 'task', description: 'Etwas.' }
  const reported = { branch: null, base: null, state: null, since: 0 }

  /** Legt über Operation und Fenster an und gibt beide Antworten. */
  async function createBoth() {
    const worktrees = [{ ...reported, ...worktreeAt('w1') }]
    const { ask, route, page } = boardGate(environment, { files: environmentFiles, worktrees })
    return [await ask('board.create-ticket', input), await route.call(workflow.createTicket, input, page)]
  }

  it.each([
    ['ein Ordner ohne spec.md, map.md und issues/', true],
    ['gar nicht da', false]
  ])('nur der Worktree stellt es ein, im Hauptordner ist es %s: feature-sunset, nichts entsteht', async (_, folder) => {
    await mkdir(join(environment, folder ? '.scratch/f' : '.scratch'), { recursive: true })
    await putFeature('f', SUNSET, OPEN, join(temp, 'w1'))
    expect(await createBoth()).toEqual([{ reason: 'feature-sunset' }, { kind: 'invalid', reason: 'sunset' }])
    expect(await environmentFiles.kind(environment, entry('.scratch/f/issues'))).toEqual({ reason: 'missing' })
  })

  it('nur im Worktree und dort aktiv: weiter not-found (BOARD67-7)', async () => {
    await mkdir(join(environment, '.scratch'), { recursive: true })
    await putFeature('f', ACTIVE, OPEN, join(temp, 'w1'))
    expect(await createBoth()).toEqual([{ reason: 'not-found' }, { kind: 'invalid', reason: 'root' }])
  })

  it.each([
    ['das Auflisten scheitert', () => withoutList('.scratch'), 'f', 'f'],
    ['ideen ist kein Feature', () => environmentFiles, 'ideen', 'ideen'],
    ['der Ordner heißt anders geschrieben', caseless, 'f', 'F']
  ])('das Board zeigt es nicht, %s: Die spec.md entscheidet', async (_, files, onDisk, feature) => {
    await putFeature(onDisk, SUNSET)
    const made = await createTicket(writeWith(files()), { ...input, feature })
    expect(made).toEqual({ kind: 'invalid', reason: 'sunset' })
  })

  it('ein Bug aus einer Review kommt in kein Feature, das Board oder Worktree einstellt', async () => {
    const base = absolutePath(join(temp, 'w1'))
    const source = { base, origin: {} as never, current: async () => true }
    const write = writeWith(environmentFiles, [worktreeAt('w1')])
    await putFeature('f', SUNSET)
    await putFeature('f', ACTIVE, OPEN, base)
    expect(await createTicket(write, input, source)).toEqual({ kind: 'invalid', reason: 'sunset' })
    await putFeature('f', ACTIVE)
    await putFeature('f', SUNSET, OPEN, base)
    expect(await createTicket(write, input, source)).toEqual({ kind: 'invalid', reason: 'sunset' })
  })
})
