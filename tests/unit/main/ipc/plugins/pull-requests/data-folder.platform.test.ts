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
import { ticketsIn } from '@src/shared/pull-request-record'
import type { PrInspection, PullRequest } from '@src/shared/pull-requests'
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
import { firstOf } from '@tests/support/stream-reader'
import { gateOfPullRequests, type GivenPullRequests } from '@tests/support/pull-request-operations'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-records'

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
  remote: Partial<PullRequestGit> = {},
  personal?: GivenPullRequests['personal']
) {
  const view = (environment: AbsolutePath, viewer: PathCaller) =>
    repositoryView(environment, { files: agentView(gitFiles, viewer), platform: pathPlatform }, viewer)
  // Mit dem ganzen Projekt als Backlog hält nur die Regel des Datenordners etwas zurück.
  return gateOfPullRequests({ files, git: { worktrees, view }, remote, backlog: '', ...(personal && { personal }) })
}

interface Row {
  operation?: string
  /** Die Tickets des Datensatzes. */
  tickets?: (path: string) => string[]
  /** Was sonst im Datensatz oder in seinem privaten Stand steht. */
  more?: (path: string) => Partial<PullRequest>
  /** Was die Plattform nennt; `folder`: die Umgebung. */
  inspected?: (path: string, folder: string) => Partial<PrInspection>
  /** Das Ergebnis der Plattform ist da, nicht nur Git. */
  situations?: readonly Situation[]
}

/** Je Lage eine Probe, denn der Datensatz nennt den Pfad schon in seiner Datei. */
const probesOf = ({ operation = 'pull-requests.inspect', tickets, more, inspected, situations }: Row): ProbeEntry[] =>
  (situations ?? SITUATIONS).map((situation) => {
    const path = situation === 'above' ? `${DATA_NAME}/${FILE}` : FILE
    const { pr, file } = recorded('pr-probe', { tickets: tickets?.(path) ?? [], ...more?.(path) })
    return {
      situations: [situation],
      callers: ['minimap-agent', 'external'],
      stored: { [FILE]: TICKET },
      beside: {
        '.git/HEAD': 'ref: refs/heads/main\n',
        ...file
      },
      async call(world, kind) {
        const gate = gateIn(
          world,
          { [BRANCH]: world.environment },
          { inspect: async () => ({ value: { ...empty, ...inspected?.(path, world.environment) } }) },
          { root: world.environment, items: [pr] }
        )
        const caller = { ...(kind === 'external' ? codex : ownAgent), environment: world.environment }
        const input = operation === 'pull-requests.list' ? {} : { id: 'pr-probe' }
        return gate.answer({ operation, caller, input })
      }
    }
  })

/** Die Schreibweisen, in denen `ticketsIn` einen Pfad findet, und die eines Links aus der Akte oder von außen. */
const FORMS: Record<string, (path: string, folder: string) => string> = {
  bare: (path) => `- \`${path}\``,
  titled: (path) => `- \`${path}\` · Titel`,
  explained: (path) => `- \`${path}\`: Text`,
  linked: (path) => `- [Titel](${path})`,
  'linked-from-record': (path) => `- [Titel](../../${path})`,
  'linked-as-url': (path) => `- [Titel](https://github.com/a/b/blob/feature/x/${path})`,
  'full-path': (path, folder) => `- \`${folder}/${path}\``
}
const described =
  (form: string) =>
  (path: string, folder = '') => ({
    description: `## Tickets\n\n${FORMS[form]!(path, folder)}`
  })
/** Im Datensatz passen die Tickets zum Text, sonst schriebe `writeRecord` den Abschnitt neu. */
const recordedAs = (form: string) => (path: string) => {
  const { description } = described(form)(path)
  return { description, tickets: ticketsIn(description) }
}
/** Die Beschreibung im Datensatz, bei Azure DevOps und in der Diskussion, je Schreibweise. */
const DESCRIBED = Object.fromEntries(
  Object.keys(FORMS).flatMap((form): (readonly [string, Row])[] => [
    // Den vollen Pfad der Umgebung gibt es erst, wenn der Datensatz schon steht.
    ...(form === 'full-path'
      ? []
      : [
          [
            `pull-requests.list#description-${form}`,
            { operation: 'pull-requests.list', more: recordedAs(form) }
          ] as const
        ]),
    [`pull-requests.inspect#description-${form}`, { inspected: described(form) }],
    [
      `pull-requests.inspect#discussion-${form}`,
      {
        inspected: (path, folder) => ({
          discussion: {
            ...{ repository: 'a/b', number: 1, login: 'Ada', head: HEAD, threads: [] },
            ...described(form)(path, folder)
          }
        })
      }
    ]
  ])
)

type Note = PullRequest['notes'][number]
const noted = (note: (path: string) => Partial<Note>): Row => ({
  operation: 'pull-requests.list',
  more: (path) => ({ notes: [{ text: 'Offen', head: HEAD, createdAt: 1, resolved: false, ...note(path) }] })
})
/** So schreibt das Fenster ein Zitat (`PrExcerpt.vue`); Unklares fehlt immer, siehe `seen-pull-request.test.ts`. */
const quote = (path: string, rows: string, former = path) => `--- a/${former}\n+++ b/${path} · 5\n${rows}`
const NOTES: Record<string, Row> = {
  'pull-requests.list#note': noted((path) => ({ excerpt: quote(path, `+${SECRET_TEXT}`) })),
  'pull-requests.list#note-renamed': noted((path) => ({ excerpt: quote('offen.md', ` ${path}`) })),
  'pull-requests.list#note-renamed-from': noted((path) => ({ excerpt: quote('offen.md', `-${SECRET_TEXT}`, path) })),
  'pull-requests.list#note-criterion': noted((path) => ({
    verdict: 'question',
    text: `Produkt · Frage\n${path}\n${SECRET_TEXT}\nStand · ${BASE}\nOffen`
  })),
  'pull-requests.list#note-line': noted((path) => ({ text: `${path}:12\nOffen` })),
  'pull-requests.list#note-reply': noted((path) => ({ replies: [{ text: `Siehe ${path}`, at: 1 }] }))
}

const ROWS: Record<string, Row> = {
  ...DESCRIBED,
  ...NOTES,
  'pull-requests.list#blocker': {
    operation: 'pull-requests.list',
    more: (path) => ({ blockers: [path, `wartet auf ${path}`] })
  },
  'pull-requests.list#title': { operation: 'pull-requests.list', more: (path) => ({ title: `${path} umbauen` }) },
  'pull-requests.inspect#commit': {
    inspected: (path) => ({ commits: [`1234abcd ${path}`, `1234abcd Text\n\nsiehe ${path}`] })
  },
  'pull-requests.inspect#comment-text': {
    inspected: (path) => ({
      messages: [{ author: 'Ada', body: `siehe ${path}` }],
      comments: [`Ada · siehe ${path}`],
      discussion: {
        ...{ repository: 'a/b', number: 1, login: 'Ada', head: HEAD, description: '' },
        threads: [{ id: 1, title: `#1 · Ada · siehe ${path}` }]
      }
    })
  },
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
/** Nennt nur Tickets, die der Aufrufer selbst schrieb; eigener Test unten. */
const LINKING = 'pull-requests.link-tickets'
const ON_GITHUB: PullRequest['platform'] = {
  ...{
    kind: 'github',
    repository: 'acme/shop',
    number: 7,
    url: '',
    draft: false,
    head: HEAD,
    labels: [],
    author: 'Ada'
  }
}

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

it('jede Operation hat eine Zeile, und jede Zeile meint eine Operation', () => {
  const lines = [...Object.keys(ROWS).map((line) => line.split('#')[0]!), ...NO_FILES, LINKING]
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

it('verknüpft kein Ticket aus dem Datenordner und sagt dazu nur, was es zu einem fehlenden sagt', LIMIT, async () => {
  const { file } = recorded('pr-probe', {})
  const name = 'ablage/issues/01-a.md'
  const link = async (open: boolean) => {
    const world = await dataFolderWorld('above', { [name]: TICKET }, { open, beside: file })
    worlds.push(world)
    const { environment } = world
    const [hidden, absent] = [name, 'ablage/issues/02-b.md'].map((path) => `${DATA_NAME}/${path}`)
    const input = { changes: [hidden, absent].map((ticket) => ({ pull: 'pr-probe', link: [ticket] })) }
    const answer = await gateIn(world, { [BRANCH]: environment }).answer({
      ...{ operation: LINKING, input },
      caller: { ...ownAgent, environment }
    })
    return { answer, hidden, absent }
  }
  const unknown = (ticket: unknown) => ({ reason: 'tickets', problems: [{ ticket, problem: 'unknown' }] })
  const closed = await link(false)
  expect(closed.answer).toMatchObject({ value: { results: [unknown(closed.hidden), unknown(closed.absent)] } })
  // Gegenprobe: Liegt der Datenordner woanders, ist es ein Ticket wie jedes.
  const free = await link(true)
  expect(free.answer).toMatchObject({ value: { results: [{ changed: true }, unknown(free.absent)] } })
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
    'above/minimap-agent: Inhalt von Zugangsdaten',
    'above/external: Inhalt',
    'above/external: Name',
    'above/external: Inhalt von Zugangsdaten'
  ])
})

/** Zählt jeden Zugriff auf eine Datei, auch durch die Sicht eines Aufrufers; die Regel des Datenordners zählt nicht. */
function counted<Files extends object>(files: Files, read: string[]): Files {
  return new Proxy(files, {
    get(target, key, receiver) {
      const part: unknown = Reflect.get(target, key, receiver)
      if (typeof part !== 'function' || key === 'dataFolder') return part
      if (key === 'guarded') return (...rule: unknown[]) => counted(part.apply(target, rule) as object, read)
      return (...input: unknown[]) => {
        read.push(String(key))
        return part.apply(target, input)
      }
    }
  })
}

/** Ein Ordner mit einem Pull Request; `open`: Minimaps Datenordner liegt woanders, sonst liegt der Ordner darin. */
async function folderAt(open: boolean) {
  const files = { '.git/HEAD': 'ref: refs/heads/main\n', ...recorded('pr-probe', { platform: ON_GITHUB }).file }
  const world = await dataFolderWorld('inside', files, { open })
  worlds.push(world)
  const { environment } = world
  const read: string[] = []
  const asked = vi.fn()
  const workflows: PullRequestGit['workflows'] = async (_root, { op }) => {
    asked()
    return {
      value: op === 'list' ? { kind: 'runs', runs: [], more: false } : { kind: 'logs', text: '', truncated: false }
    }
  }
  const look = async () => {
    asked()
    return { value: null }
  }
  const gate = gateOfPullRequests({
    files: counted(world.files, read),
    git: {
      worktrees: { [BRANCH]: environment },
      view: (folder, viewer) =>
        repositoryView(
          folder,
          { files: agentView(counted(world.gitFiles, read), viewer), platform: pathPlatform },
          viewer
        )
    },
    remote: { workflows },
    claims: { look },
    stands: [{ environment, repository: 'acme/shop', claims: [], fastlane: ['acme/shop#7'] }]
  })
  return { gate, caller: { ...codex, environment }, read, asked }
}

const ASKED: Record<string, object> = {
  'pull-requests.workflow-runs': { id: 'pr-probe' },
  'pull-requests.workflow-logs': { id: 'pr-probe', run: 1, attempt: 1 },
  'pull-requests.claim': { repository: 'acme/shop', number: 7 }
}
describe('in einem gesperrten Ordner', () => {
  it.each(Object.entries(ASKED))(
    '%s ist outside-scope, öffnet keine Datei und fragt niemanden',
    LIMIT,
    async (operation, input) => {
      const shut = await folderAt(false)
      expect(await shut.gate.answer({ operation, caller: shut.caller, input })).toEqual({ reason: 'outside-scope' })
      expect(shut.read).toEqual([])
      expect(shut.asked).not.toHaveBeenCalled()
      // Gegenprobe: Derselbe Ordner außerhalb des Datenordners antwortet und fragt die Plattform.
      const open = await folderAt(true)
      expect(await open.gate.answer({ operation, caller: open.caller, input })).toHaveProperty('value')
      expect(open.read).not.toEqual([])
      expect(open.asked).toHaveBeenCalledOnce()
    }
  )

  it.each([
    ['pull-requests.watch-state', { on: true }],
    ['pull-requests.watch-claims', { stands: [{ repository: 'acme/shop', own: true, fastlane: ['acme/shop#7'] }] }]
  ])(
    '%s zeigt nur, was Minimap schon weiß, öffnet keine Datei und fragt niemanden',
    LIMIT,
    async (operation, snapshot) => {
      const { gate, caller, read, asked } = await folderAt(false)
      const first = await firstOf((signal) => gate.subscribe({ operation, caller, input: {}, signal }))
      expect(first).toMatchObject({ snapshot })
      expect(read).toEqual([])
      expect(asked).not.toHaveBeenCalled()
    }
  )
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

it.each(['Agent', 'Besitzer'])(
  'fragen Agent und Besitzer zugleich dasselbe, holt es ein Abruf, und nur dem Agenten fehlt das Gesperrte; zuerst: %s',
  LIMIT,
  async (first) => {
    const world = await dataFolderWorld(
      'above',
      { [FILE]: TICKET },
      { beside: { '.git/HEAD': 'x', ...recorded('pr-probe').file } }
    )
    worlds.push(world)
    const { environment } = world
    const secret = `${DATA_NAME}/${FILE}`
    let go = (): void => undefined
    const waiting = new Promise<void>((open) => (go = open))
    const inspect = vi.fn(async () => {
      await waiting
      return { value: { ...empty, diff: gitDiff(secret) + gitDiff('offen.md') } }
    })
    const gate = gateIn(world, { [BRANCH]: environment }, { inspect })
    const call = { operation: 'pull-requests.inspect', input: { id: 'pr-probe' } }
    const asks = {
      Agent: () => gate.answer({ ...call, caller: { ...codex, environment } }),
      Besitzer: () => gate.forWindow.answer({ ...call, caller: { ...owner, environment } } as never)
    }
    const order = first === 'Agent' ? (['Agent', 'Besitzer'] as const) : (['Besitzer', 'Agent'] as const)
    const answers: Partial<Record<keyof typeof asks, Promise<unknown>>> = {}
    answers[order[0]] = asks[order[0]]()
    await expect.poll(() => inspect.mock.calls.length).toBe(1)
    answers[order[1]] = asks[order[1]]()
    // Lang genug, dass der zweite wartet, statt nach dem Ende neu zu fragen.
    await new Promise((resolve) => setTimeout(resolve, 200))
    go()
    expect(JSON.stringify(await answers.Besitzer)).toContain(SECRET_TEXT)
    const seen = JSON.stringify(await answers.Agent)
    expect(seen).toContain('offen.md')
    expect(seen).not.toContain(SECRET_NAME)
    expect(inspect).toHaveBeenCalledOnce()
  }
)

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
