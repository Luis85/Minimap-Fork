/**
 * Die Operationen `pull-requests.*` und Minimaps Datenordner (agenten-zugriff/65, git/14): je Operation eine Zeile, die mit
 * Dateien als Probe in jeder Lage, dazu der Ort einer Datei im Hauptordner, wenn die Umgebung ein Worktree ist.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pathPlatform } from '@src/main/adapters/platform'
import { repositoryView } from '@src/main/git/repository-view'
import { agentView, type PathCaller } from '@src/main/ports/data-folder'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import type { PrInspection } from '@src/shared/pull-requests'
import { gaps } from '@tests/files/data-folder-lines'
import { probe, type ProbeEntry } from '@tests/files/data-folder-probe'
import {
  DATA_NAME,
  dataFolderWorld,
  SECRET_NAME,
  SECRET_TEXT,
  SITUATIONS,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'
import { codex, owner, ownAgent } from '@tests/support/agent-api-example'
import { BASE, gateOfPullRequests, HEAD, recorded } from '@tests/support/pull-request-operations'

const LIMIT = { timeout: 60_000 }
const FILE = `ablage/issues/${SECRET_NAME}.md`
const BRANCH = 'feature/pr-probe'
const TICKET = `# ${SECRET_TEXT}\n\n## Acceptance criteria\n\n- [ ] ${SECRET_TEXT}\n  - Prüfung: critical · x · workflow: a@1\n`

const empty: PrInspection = { head: HEAD, base: BASE, dirty: false, diff: '', commits: [], checks: [], comments: [] }
const gitDiff = (path: string, from = path) =>
  `diff --git a/${from} b/${path}\n--- a/${from}\n+++ b/${path}\n@@ -1 +1 @@\n-alt\n+${SECRET_TEXT}\n`
const renamed = (path: string, from: string) =>
  `diff --git a/${from} b/${path}\nsimilarity index 100%\nrename from ${from}\nrename to ${path}\n`

/** Der Ordner, wie ihn die Operation sieht: mit der Sicht aus echten Dateien und dem Datenordner der Welt. */
function gateIn(
  { files, gitFiles }: Pick<DataFolderWorld, 'files' | 'gitFiles'>,
  worktrees: Readonly<Record<string, AbsolutePath>>,
  remote: Partial<PullRequestGit> = {}
) {
  const view = (environment: AbsolutePath, viewer: PathCaller) =>
    repositoryView(environment, { files: agentView(gitFiles, viewer), platform: pathPlatform }, viewer)
  return gateOfPullRequests({ files, git: { worktrees, view }, remote })
}

interface Row {
  operation?: string
  /** Die Tickets des Datensatzes. */
  tickets?: (path: string) => string[]
  inspected?: (path: string) => Partial<PrInspection>
  /** Das Ergebnis der Plattform ist da, nicht nur Git. */
  situations?: readonly Situation[]
}

/** Je Lage eine Probe, denn der Datensatz nennt den Pfad schon in seiner Datei. */
const probesOf = ({ operation = 'pull-requests.inspect', tickets, inspected, situations }: Row): ProbeEntry[] =>
  (situations ?? SITUATIONS).map((situation) => {
    const path = situation === 'above' ? `${DATA_NAME}/${FILE}` : FILE
    return {
      situations: [situation],
      callers: ['minimap-agent', 'external'],
      stored: { [FILE]: TICKET },
      beside: {
        '.git/HEAD': 'ref: refs/heads/main\n',
        ...recorded('pr-probe', { tickets: tickets?.(path) ?? [] }).file
      },
      async call(world, kind) {
        const gate = gateIn(
          world,
          { [BRANCH]: world.environment },
          { inspect: async () => ({ value: { ...empty, ...inspected?.(path) } }) }
        )
        const caller = { ...(kind === 'external' ? codex : ownAgent), environment: world.environment }
        const input = operation === 'pull-requests.list' ? {} : { id: 'pr-probe' }
        return gate.answer({ operation, caller, input })
      }
    }
  })

const ROWS: Record<string, Row> = {
  'pull-requests.list#ticket': { operation: 'pull-requests.list', tickets: (path) => [path] },
  'pull-requests.inspect#check': { tickets: (path) => [path] },
  'pull-requests.inspect#diff': { inspected: (path) => ({ diff: gitDiff(path) }) },
  'pull-requests.inspect#renamed-from': { inspected: (path) => ({ diff: renamed('offen.md', path) }) },
  'pull-requests.inspect#renamed-to': { inspected: (path) => ({ diff: renamed(path, 'offen.md') }) },
  'pull-requests.inspect#platform': {
    inspected: (path) => ({
      diff: `${path}\n@@ -1 +1 @@\n+${SECRET_TEXT}`,
      files: [{ path, added: 1, removed: 0, lines: 2, complete: true }]
    })
  },
  'pull-requests.inspect#platform-renamed': {
    inspected: (path) => ({
      diff: `offen.md\n@@ -1 +1 @@\n+${SECRET_TEXT}`,
      files: [{ path: 'offen.md', from: path, added: 1, removed: 0, lines: 2, complete: true }]
    })
  },
  'pull-requests.inspect#comment': {
    inspected: (path) => ({
      messages: [{ author: 'Ada', body: SECRET_TEXT, place: `${path}:3` }],
      comments: [`Ada · ${SECRET_TEXT}`],
      discussion: {
        ...{ repository: 'a/b', number: 1, login: 'Ada', head: HEAD, description: '' },
        threads: [{ id: 1, title: `#1 · Ada · ${SECRET_TEXT}` }]
      }
    })
  }
}
/** Sie nennen nur, was GitHub sagt, und lesen vom Ordner den Datensatz, wie die Zeilen oben. */
const NO_FILES = ['workflow-runs', 'workflow-logs', 'claim', 'watch-state', 'watch-claims'].map(
  (name) => `pull-requests.${name}`
)

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

it('jede Operation hat eine Zeile, und jede Zeile meint eine Operation', () => {
  const lines = [...Object.keys(ROWS).map((line) => line.split('#')[0]!), ...NO_FILES]
  const rows = Object.fromEntries(lines.map((line) => [line, true]))
  expect(
    gaps(
      pullRequestOperations.map(({ id }) => id),
      rows
    )
  ).toEqual({ without: [], unknown: [] })
})

it.each(Object.entries(ROWS))('%s', LIMIT, async (_line, row) => {
  for (const entry of probesOf(row)) expect(await probe(entry)).toEqual([])
})

it('Gegenprobe: ohne die Regel ist dieselbe Frage undicht', LIMIT, async () => {
  const [entry] = probesOf({ ...ROWS['pull-requests.inspect#diff']!, situations: ['above'] })
  const { call } = entry!
  const without: ProbeEntry = {
    ...entry!,
    call({ files: { dataFolder: _rule, ...files }, gitFiles: { dataFolder: _git, ...gitFiles }, ...world }, kind) {
      return call({ ...world, files, gitFiles }, kind)
    }
  }
  expect(await probe(without)).toEqual([
    'above/minimap-agent: Inhalt',
    'above/minimap-agent: Name',
    'above/external: Inhalt',
    'above/external: Name'
  ])
})

it.each(NO_FILES)('%s öffnet für einen gesperrten Ordner keine Datei und fragt niemanden', LIMIT, async (operation) => {
  if (!operation.includes('workflow-')) return
  const world = await dataFolderWorld('inside', recorded('pr-probe').file)
  worlds.push(world)
  const workflows = vi.fn<NonNullable<PullRequestGit['workflows']>>()
  const gate = gateIn(world, { [BRANCH]: world.environment }, { workflows })
  const input = { id: 'pr-probe', ...(operation.endsWith('logs') && { run: 1, attempt: 1 }) }
  const caller = { ...codex, environment: world.environment }
  expect(await gate.answer({ operation, caller, input })).toEqual({ reason: 'outside-scope' })
  expect(workflows).not.toHaveBeenCalled()
})

describe('in einem Worktree zählt auch der Ort im Hauptordner', () => {
  /** Der Hauptordner liegt über dem Datenordner, die Umgebung ist ein Worktree daneben mit denselben Pfaden. */
  async function linked() {
    const world = await dataFolderWorld('above', { [FILE]: TICKET })
    worlds.push(world)
    const tree = absolutePath(join(world.root, 'baum'))
    const secret = `${DATA_NAME}/${FILE}`
    const write = async (path: string, text: string) => {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, text)
    }
    const own = join(world.environment, '.git', 'worktrees', 'baum')
    await write(join(world.environment, '.git', 'HEAD'), 'ref: refs/heads/main\n')
    await write(join(own, 'HEAD'), `ref: refs/heads/${BRANCH}\n`)
    await write(join(own, 'commondir'), '../..\n')
    await write(join(tree, '.git'), `gitdir: ${own}\n`)
    await write(join(tree, secret), TICKET)
    for (const [path, text] of Object.entries(recorded('pr-probe', { tickets: [secret, 'offen.md'] }).file))
      await write(join(tree, path), text)
    const inspect = async () => ({ value: { ...empty, diff: gitDiff(secret) + gitDiff('offen.md') } })
    const ask = async (caller: typeof codex | typeof owner, operation: string, input: object) => {
      const gate = gateIn(world, { [BRANCH]: tree }, { inspect })
      const call = { operation, caller: { ...caller, environment: tree }, input }
      return JSON.stringify(
        await (caller.kind === 'owner' ? gate.forWindow.answer(call as never) : gate.answer(call as never))
      )
    }
    return { ask }
  }

  it.each([
    ['pull-requests.list', {}],
    ['pull-requests.inspect', { id: 'pr-probe' }]
  ])('%s: für einen Agenten fehlt sie, für den Besitzer nicht', LIMIT, async (operation, input) => {
    const { ask } = await linked()
    const seen = await ask(codex, operation, input)
    expect(seen).toContain('offen.md')
    expect(seen).not.toContain(SECRET_NAME)
    expect(await ask(owner, operation, input)).toContain(SECRET_NAME)
  })
})

it('eine Arbeitskopie im Datenordner bleibt für einen Agenten ohne Namen und ihr Pull Request zu', LIMIT, async () => {
  const world = await dataFolderWorld('above', {}, { beside: { '.git/HEAD': 'x', ...recorded('pr-probe').file } })
  worlds.push(world)
  const tree = absolutePath(join(world.data, SECRET_NAME))
  await mkdir(tree, { recursive: true })
  const inspect = vi.fn(async () => ({ value: empty }))
  const gate = gateIn(world, { main: world.environment, [BRANCH]: tree }, { inspect })
  const caller = { ...codex, environment: world.environment }
  const listed = await gate.answer({ operation: 'pull-requests.list', caller, input: {} })
  expect(listed).toMatchObject({ value: { items: [{ id: 'pr-probe', worktree: null }] } })
  expect(JSON.stringify(listed)).not.toContain(SECRET_NAME)
  const input = { id: 'pr-probe' }
  expect(await gate.answer({ operation: 'pull-requests.inspect', caller, input })).toEqual({ reason: 'outside-scope' })
  expect(inspect).not.toHaveBeenCalled()
})
