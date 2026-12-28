import { pathPlatform } from '@src/main/adapters/platform'
/**
 * Was Minimap in einen Worktree kopiert (agenten-zugriff/65): ignorierte Dateien nach `.worktreeinclude`, das Ticket und
 * `spec.md`. Dort arbeitet ein Agent; aus Minimaps Datenordner kommt nichts hinein, gleich wer den Weg auslöst.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startTicketUnattended } from '@src/main/autopilot/start-ticket'
import { intoWorktree } from '@src/main/autopilot/start-files'
import { createWorktree } from '@src/main/git/new-worktree'
import { createPrepareAgain } from '@src/main/git/prepare-again'
import { createWorktreePreparation } from '@src/main/git/prepare-worktree'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import type { WindowConnection } from '@src/main/ports/connection'
import { copyTickets } from '@src/main/pull-requests/package-tickets'
import { startNewSession } from '@src/main/sessions/new-session'
import type { CopyNote } from '@src/shared/session-progress'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakeGit } from '@tests/fakes/git'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakeSetupShell } from '@tests/fakes/setup-shell'
import { sid } from '@tests/fakes/session-id'
import {
  contentsOf,
  DATA_NAME,
  dataFolderWorld,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'
import { probe, type ProbeEntry } from '@tests/files/data-folder-probe'
import { started, startDependencies, ticketText } from '../autopilot/start-ticket-world'
import { dependencies, noWorktrees, pageId, releaseNewSessionsOf } from '../sessions/new-session-fakes'

const LIMIT = { timeout: 60_000 }
const TICKET = '.scratch/bereich/issues/01-karte.md'
const SPEC = '.scratch/bereich/spec.md'
const HEAD = 'd7d5b1d2bdd3804e9bdae2c103695137a670671a'

let world: DataFolderWorld | undefined
const writer = fakePage(pageId())
afterEach(async () => {
  releaseNewSessionsOf(writer)
  await world?.dispose()
  world = undefined
})

/** Die echte Vorbereitung über den Dateien der Welt; Git nennt `ignored` als ignoriert. */
const preparationIn = ({ gitFiles }: DataFolderWorld, ignored: readonly string[]) =>
  createWorktreePreparation({
    cli: fakeGitCli({ listIgnored: gitOutput(ignored.map((path) => `${path}\0`).join('')) }),
    files: gitFiles,
    setup: fakeSetupShell({}),
    platform: pathPlatform,
    approvals: { approved: () => true, approve: () => {} }
  })
const treeOf = async (from: DataFolderWorld): Promise<AbsolutePath> => {
  const path = join(from.root, 'baum')
  await mkdir(path, { recursive: true })
  return absolutePath(path)
}
const report = { phase: () => {}, output: () => {} }
const agent = { name: 'baum', branch: 'minimap/baum', base: 'main' }

describe('copyIncluded', () => {
  const include = (dir: string) => ({ '.worktreeinclude': `${dir}\n.env\n`, '.env': 'A=1' })
  const copying = (situation: Situation, stored: string, listed: (entry: string) => string): ProbeEntry => ({
    stored: { [stored]: SECRET_TEXT },
    beside: include(situation === 'above' ? `${DATA_NAME}/` : `${stored.split('/')[0]!}/`),
    callers: ['recipient'],
    situations: [situation] as never,
    async call(given) {
      const tree = await treeOf(given)
      const ignored = [listed(given.entry(stored)), '.env']
      return preparationIn(given, ignored).prepare(given.environment, tree, agent, report)
    }
  })

  it.each(['above', 'inside', 'link'] as const)(
    'kopiert nichts aus dem Datenordner, Umgebung: %s',
    LIMIT,
    async (lage) => {
      const folder = (entry: string) => `${entry.split('/')[0]!}/`
      expect(await probe(copying(lage, `ordner/${SECRET_NAME}`, folder))).toEqual([])
      expect(await probe(copying(lage, `ordner/${SECRET_NAME}`, (entry) => entry))).toEqual([])
    }
  )

  it('kopiert die übrigen und nennt keine gesperrte, auch nicht unter den gescheiterten', async () => {
    world = await dataFolderWorld('above', { [`o/${SECRET_NAME}`]: SECRET_TEXT }, { beside: include(`${DATA_NAME}/`) })
    const { gitFiles, environment } = world
    const tree = await treeOf(world)
    const never = { ...gitFiles, copyPlainFile: async () => 'failed' as const }
    world.gitFiles = { ...never, guarded: () => never }
    const failing = preparationIn(world, [`${DATA_NAME}/`, '.env'])
    expect(await failing.prepare(environment, tree, agent, report)).toEqual({
      ok: false,
      step: 'copy',
      files: ['.env']
    })
    world.gitFiles = gitFiles
    expect(await preparationIn(world, [`${DATA_NAME}/`, '.env']).prepare(environment, tree, agent, report)).toEqual({
      ok: true
    })
    expect([...(await contentsOf(tree)).keys()]).toEqual(['.env'])
  })

  it('ein Worktree einer Sandbox im Datenordner bekommt seine Dateien', async () => {
    world = await dataFolderWorld('above', { 'Sandboxes/sand/projekt/.env': 'B=2' })
    const main = absolutePath(join(world.sandboxes, 'sand', 'projekt'))
    const tree = absolutePath(join(world.sandboxes, 'sand', 'projekt.worktrees', 'baum'))
    await mkdir(tree, { recursive: true })
    await writeFile(join(main, '.worktreeinclude'), '.env\n')
    expect(await preparationIn(world, ['.env']).prepare(main, tree, agent, report)).toEqual({ ok: true })
    expect(await readFile(join(tree, '.env'), 'utf8')).toBe('B=2')
  })

  it('„Erneut vorbereiten“ lässt sie auch weg', async () => {
    world = await dataFolderWorld('above', { [`o/${SECRET_NAME}`]: SECRET_TEXT }, { beside: include(`${DATA_NAME}/`) })
    const tree = await treeOf(world)
    const again = createPrepareAgain({
      worktrees: {
        rootsOf: () => [tree],
        isPrepared: () => false,
        markPrepared: () => {},
        agentWorktreeOf: async () => ({ ...agent, portBase: 4100 })
      },
      prepare: preparationIn(world, [`${DATA_NAME}/`, '.env']).prepare,
      files: world.gitFiles,
      platform: pathPlatform
    })
    const activity = {
      sessions: { environmentSessions: async () => [] },
      terminals: {
        isStartingIn: () => false,
        isResuming: () => false,
        directTerminalsIn: () => [],
        shellFolders: () => []
      },
      end: async () => 'ended' as const
    }
    expect(await again.run(world.environment, tree, activity, { phase: () => {} })).toMatchObject({ ok: true })
    expect([...(await contentsOf(tree)).keys()]).toEqual(['.env'])
  })
})

/** Der Start des Autopiloten in der Welt; `create` legt den Ordner an, `prepare` ist die echte Vorbereitung. */
function autopilot(given: DataFolderWorld, tree: AbsolutePath, ignored: readonly string[]) {
  const runClaude = vi.fn<ClaudeProcess['runClaude']>(started)
  // Der Schreiber des Hintergrunds (`background-writer.ts`), wenn kein Fenster offen ist.
  const { deps } = startDependencies(runClaude, { owner: writer })
  const create = vi.fn(async () => {
    await mkdir(tree, { recursive: true })
    return { path: tree, branch: 'minimap/board/01-karte', base: 'main' }
  })
  const roots = [String(tree)]
  const form = async () => ({
    ...{ base: 'main', bases: ['main'], dirty: false, short: 'x' },
    names: { name: 'baum', branch: 'minimap/board/01-karte', path: tree }
  })
  const all = {
    ...deps,
    files: given.files,
    worktrees: { ...deps.worktrees, create, form, rootsOf: () => roots, prepare: preparationIn(given, ignored).prepare }
  }
  return { deps: all, create, runClaude }
}

describe('Start des Autopiloten', () => {
  it('ohne Klick: Dateien aus dem Datenordner fehlen im Worktree', LIMIT, async () => {
    world = await dataFolderWorld(
      'above',
      { [`o/${SECRET_NAME}`]: SECRET_TEXT },
      { beside: { ...{ '.worktreeinclude': `${DATA_NAME}/\n.env\n`, '.env': 'A=1' }, [TICKET]: ticketText() } }
    )
    const tree = await treeOf(world)
    const { deps, runClaude } = autopilot(world, tree, [`${DATA_NAME}/`, '.env'])
    expect(await startTicketUnattended(deps, world.environment, TICKET)).toMatchObject({ worktree: tree })
    expect(runClaude).toHaveBeenCalled()
    expect((await readdir(tree)).sort()).toEqual(['.env', '.scratch'])
  })

  it.each(['inside', 'link'] as const)(
    'ein gesperrtes Ticket: ticket-unreadable, kein Worktree, Umgebung: %s',
    async (lage) => {
      world = await dataFolderWorld(lage, { [TICKET]: ticketText().replace('Karte', SECRET_NAME) })
      const tree = absolutePath(join(world.root, 'baum'))
      const { deps, create, runClaude } = autopilot(world, tree, [])
      expect(await startTicketUnattended(deps, world.environment, TICKET)).toEqual({ reason: 'ticket-unreadable' })
      expect(create).not.toHaveBeenCalled()
      expect(runClaude).not.toHaveBeenCalled()
    }
  )

  it('trifft die Regel erst die Kopie: ticket-copy-failed, ohne claude', async () => {
    world = await dataFolderWorld('beside', { [TICKET]: SECRET_TEXT })
    // Der Ordner des Tickets wird zwischen Lesen und Kopieren ein Verweis in den Datenordner.
    const { environment, files } = world
    const plain = absolutePath(join(world.root, 'offen'))
    await mkdir(dirname(join(plain, TICKET)), { recursive: true })
    await writeFile(join(plain, TICKET), ticketText())
    const tree = await treeOf(world)
    let created = false
    const switching = {
      ...files,
      dataFolder: {
        ...world.rule,
        view: ((given: typeof files, caller: never) => {
          const seen = world!.rule.view(given, caller)
          const at = () => (created ? environment : plain)
          return {
            ...seen,
            readText: (root: AbsolutePath, ...rest: [never]) =>
              seen.readText(root === environment ? at() : root, ...rest),
            kind: (root: AbsolutePath, ...rest: [never]) => seen.kind(root === environment ? at() : root, ...rest)
          }
        }) as never
      }
    }
    const { deps, create, runClaude } = autopilot(world, tree, [])
    create.mockImplementation(async () => {
      created = true
      return { path: tree, branch: 'minimap/board/01-karte', base: 'main' }
    })
    const answer = await startTicketUnattended({ ...deps, files: switching }, environment, TICKET)
    expect(answer).toEqual({ reason: 'ticket-copy-failed', worktree: tree, affected: [TICKET] })
    expect(runClaude).not.toHaveBeenCalled()
    expect([...(await contentsOf(tree)).values()].join('')).not.toContain(SECRET_TEXT)
  })

  it('Ticket und spec.md in den Worktree', LIMIT, async () => {
    const entry: ProbeEntry = {
      stored: { [TICKET]: SECRET_TEXT, [SPEC]: SECRET_TEXT },
      callers: ['recipient'],
      async call(given) {
        const tree = await treeOf(given)
        const wanted = [TICKET, SPEC].map((path) => given.entry(path))
        const failed = await intoWorktree(given.files, given.environment, tree, wanted)
        // Die Funktion gibt die Dateien zurück, die der Aufrufer nannte; hinaus geht nur ihre Zahl.
        return failed.length
      }
    }
    expect(await probe(entry)).toEqual([])
  })
})

describe('Start im Dialog', () => {
  const changed = (path: string) => gitOutput(`# branch.oid ${HEAD}\0# branch.head main\0? ${path}\0`)
  /** Legt einen Worktree an wie der Dialog; Git legt nur den Ordner an. */
  function creating(given: DataFolderWorld, tree: AbsolutePath, log = { error: vi.fn() }) {
    const cli = fakeGitCli({
      version: gitOutput('git version 2.48.1\n'),
      head: gitOutput(`${HEAD}\n`),
      currentBranch: gitOutput('main\n'),
      listBranches: gitOutput('refs/heads/main\n'),
      listWorktrees: gitOutput(`worktree ${given.environment}\nHEAD ${HEAD}\nbranch refs/heads/main\n\n`),
      status: changed(given.entry(TICKET)),
      addWorktree: gitOutput('')
    })
    const files = { ...given.gitFiles, realPath: async (path: string) => path }
    const sources = {
      ...{ cli, files, platform: pathPlatform, log, shortId: () => 'x' },
      locationOf: async () => dirname(tree)
    }
    const run = async () => {
      const made = await createWorktree(
        given.environment,
        { kind: 'new', base: 'main', ticket: given.entry(TICKET), short: 'x' },
        sources,
        { remember: vi.fn() }
      )
      return made
    }
    return { run, log }
  }

  it.each(['above', 'inside', 'link'] as const)('das Ticket fehlt im Worktree, Umgebung: %s', LIMIT, async (lage) => {
    world = await dataFolderWorld(lage, { [TICKET]: SECRET_TEXT })
    const tree = absolutePath(join(world.root, 'baeume', 'baum'))
    const { run, log } = creating(world, tree)
    const made = await run()
    expect(made).toMatchObject({ ticket: { path: world.entry(TICKET), copied: false } })
    const outside = [...(await contentsOf(world.root))].filter(([path]) => !path.startsWith(`home/${DATA_NAME}/`))
    expect(outside.map(([, text]) => text).join('')).not.toContain(SECRET_TEXT)
    // Das Protokoll nennt keinen Pfad daraus.
    expect(JSON.stringify(log.error.mock.calls.map(([where, error]) => [where, String(error)]))).toBe(
      '[["worktrees.copy-ticket","Error: outside"]]'
    )
  })

  it('der Start läuft bis zur Session weiter und nennt nur den gewählten Pfad', async () => {
    world = await dataFolderWorld('above', { [TICKET]: SECRET_TEXT })
    const given = world
    const tree = await treeOf(given)
    const ticket = given.entry(TICKET)
    const { run } = creating(given, tree)
    const owner = { ...fakePage(pageId()), isClosed: () => false } as WindowConnection
    const base = dependencies(vi.fn(), async () => sid('volle-id'))
    const notes: CopyNote[] = []
    const claude = vi.fn(started)
    const create = async () => {
      const made = await run()
      return 'reason' in made ? made : { ...made, path: tree }
    }
    const worktrees = {
      ...{ ...noWorktrees(), rootsOf: () => [tree], create },
      prepare: preparationIn(given, []).prepare
    }
    try {
      const result = await startNewSession(
        { ...base, files: given.files, worktrees },
        given.environment,
        { folder: '' },
        owner,
        () => {},
        claude,
        { kind: 'new', base: 'main', ticket, short: 'x' },
        () => {},
        undefined,
        (note) => notes.push(note)
      )
      expect(result).toEqual({ ok: true, sessionId: 'volle-id' })
      expect(notes).toContainEqual({ notCopied: ticket })
      expect(JSON.stringify(claude.mock.calls)).not.toContain(SECRET_TEXT)
    } finally {
      releaseNewSessionsOf(owner)
    }
  })
})

describe('Tickets eines Pull Requests', () => {
  it('kopiert keins davon und sagt stale wie bei einer unlesbaren Quelle', async () => {
    for (const lage of ['inside', 'link'] as const) {
      const given = await dataFolderWorld(lage, { [TICKET]: SECRET_TEXT })
      try {
        const tree = await treeOf(given)
        const git = fakeGit()
        git.workflow.currentBranch = async () => ({ value: 'feature/export' })
        git.nativeFolders.claimWriter = async () => ({ value: { dispose: vi.fn() } })
        const hash = given.files.hash.sha256OfText(SECRET_TEXT)
        const copy = (files: typeof given.files) =>
          copyTickets(
            { files, git, packageTickets: async () => new Map([[TICKET, hash]]) },
            given.environment,
            tree,
            { contextId: 'bereich', branch: 'feature/export', tickets: [TICKET] },
            [TICKET]
          )
        expect(await copy(given.files)).toBe('stale')
        expect([...(await contentsOf(tree)).keys()]).toEqual([])
        // Gegenprobe: Ohne die Regel kommt es an.
        const { dataFolder: _rule, ...raw } = given.files
        expect(await copy(raw)).toBeUndefined()
        expect(await readFile(join(tree, TICKET), 'utf8')).toBe(SECRET_TEXT)
      } finally {
        await given.dispose()
      }
    }
  })
})
