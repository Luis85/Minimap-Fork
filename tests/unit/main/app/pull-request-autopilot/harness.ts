/**
 * Ein Autopilot auf Pull Requests vom Lesen der Erweiterung bis zur Session (workflows/74). Ersetzt sind GitHub, Git und
 * der Start der Session; Ereignisse, Ablage, Auslöser und Lauf sind echt.
 */
import { vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createPromptPort } from '@src/main/app/workflow-session-delivery'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { WatchedPull } from '@src/main/ports/pull-request-watch'
import { localEvents } from '@src/main/page/local-events'
import type { StartInput } from '@src/main/sessions'
import { createSettings } from '@src/main/settings'
import {
  createInteractiveExecutor,
  createRunMonitor,
  type PrepareWorkspace,
  type SessionActivity
} from '@src/main/workflows'
import { absolutePath, type EventId } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { targets } from '@src/shared/provider-settings'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { commitOf, labels, pull, pullsRead } from '@tests/fakes/watched-pulls'
import { routeHarness } from '@tests/support/route-harness'

const root = absolutePath('/projects/demo')
export const tree = absolutePath('/projects/demo.worktrees/feature-2')
const settled = () => new Promise<void>((done) => setImmediate(done))
const shape = { x: 1, y: 1, width: 20, height: 30 }

const trigger = {
  kind: 'event',
  event: 'pull-requests.label-added',
  where: { label: 'ready-for-dev' },
  inputs: { pr: 'number' }
}
const job = { prompt: 'Setze PR {{start.pr}} um', rights: 'workspace', completion: 'confirmation' }

/** Was einen Neustart der App übersteht: ihre Ablage und das Journal der Ereignisse. */
export const machine = () => ({ ...memoryAppData(), journal: [] as CoreEvent[], boots: 0 })

interface Setup {
  /** Die eingeschalteten Workflows; ohne Angabe der eine von `workflow`. */
  readonly definitions?: readonly WorkflowDefinition[]
  /** Derselbe Rechner nach einem Neustart: Was schon eingeschaltet ist, bleibt es. */
  readonly machine?: ReturnType<typeof machine>
  /** Was das erste Lesen auf GitHub findet. */
  readonly pulls?: WatchedPull[]
  /** Einstellungen des Agentenschritts, die von `job` abweichen. */
  readonly step?: Record<string, unknown>
  readonly on?: Record<string, unknown>
  readonly parallel?: number
  readonly unattended?: boolean
}
const workflow = ({ step, on }: Setup): WorkflowDefinition => ({
  id: 'umsetzen',
  version: 'v1',
  name: 'Umsetzen',
  settings: { startFields: [{ name: 'pr', type: 'string', required: true }] },
  nodes: [
    {
      ...shape,
      id: 'start',
      kind: 'start',
      settings: { trigger: { ...trigger, ...on } }
    },
    { ...shape, id: 'job', kind: 'prompt', settings: { ...job, ...step } },
    { ...shape, id: 'end', kind: 'end' }
  ],
  lanes: [],
  flows: [
    { id: 'one', sourceId: 'start', targetId: 'job' },
    { id: 'two', sourceId: 'job', targetId: 'end' }
  ]
})

export async function setUp(options: Setup = {}) {
  const definitions = options.definitions ?? [workflow(options)]
  const known = options.machine ?? machine()
  const { appData, journal } = known
  const log = { error: vi.fn(), info: vi.fn() }
  const events = recordingEvents('boot' + ++known.boots)
  const local = localEvents(vi.fn())
  const workflows = jsonWorkflows(appData)
  const world = {
    pulls: options.pulls ?? [pull(2), pull(3)],
    login: 'kim' as string | null,
    loading: false,
    /** Das Fenster ist zu; dem Monitor gehört die Umgebung dann nicht. */
    gone: false,
    session: 'working' as SessionActivity,
    /** Der Commit im Worktree des Laufs. */
    head: commitOf('a') as string | undefined
  }
  const page = Object.assign(fakePage(1), { isLoading: () => world.loading })
  const pages = [{ page, environment: { path: root, name: 'demo' } }]
  const watched = vi.fn<PullRequestGit['watched']>(async () => pullsRead(world.pulls, undefined, world.login))
  const parts = {
    git: fakeGit(),
    files: memoryFiles({}),
    prProfile: jsonPullRequests(appData),
    workflows,
    workContexts: { projectId: async () => ({ value: 'project' }) },
    ports: { pullRequestGit: { watched } },
    autopilot: { touch: vi.fn() },
    registry: { environmentOf: () => pages[0]?.environment, environmentPages: () => pages }
  }
  const sink = {
    publish: ((name: never, payload: never) => {
      events.publish(name, payload)
      relay()
    }) as typeof events.publish,
    publishPlugin(name: string, payload: unknown) {
      const refused = events.publishPlugin(name, payload)
      relay()
      return refused
    }
  }
  function relay() {
    const last = events.events.at(-1)
    if (!last || journal.includes(last)) return
    journal.push(last)
    local.deliver(last)
  }
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  const contributions = createPluginContributions(log)
  const feed = { on: local.on, since: async () => ({ events: [], more: false }) }
  const route = routeHarness((router) =>
    switchMainPlugins([pullRequestsMain], router, parts as never, log, { settings, events: sink, contributions, feed })
  )
  const start = vi.fn<
    (request: unknown, input: StartInput) => ReturnType<Parameters<typeof createPromptPort>[0]['start']>
  >(async () => ({
    ok: true,
    sessionId: sid('abc')
  }))
  const port = createPromptPort({
    permitted: () => true,
    autoHidden: async () => false,
    accepts: async () => true,
    start,
    resume: vi.fn(),
    list: { schedulePush: vi.fn() },
    terminals: {},
    dialog: {},
    platform: 'linux',
    scopeOf: () => ({ alive: true }),
    project: () => root
  } as never)
  const prepareWorkspace = vi.fn<PrepareWorkspace>(async () => ({ cwd: tree }))
  const open = () =>
    createRunMonitor({
      data: workflows,
      environment: root,
      library: {
        async version({ id }) {
          const definition = definitions.find((one) => one.id === id)
          if (!definition) return { reason: 'missing', entry: id }
          return { definition, file: id + '.bpmn', revision: 'r1', metadata: { targetNamespace: 't' } }
        }
      },
      executors: [
        createInteractiveExecutor({
          ...port,
          text: catalogueTexts('de'),
          agentFor: () => targets.background,
          head: async () => world.head
        })
      ],
      prepareWorkspace,
      events: sink,
      authority: () => ({ allowed: true, level: 'full', connected: true }),
      changed: vi.fn(),
      triggers: { now: Date.now, read: async () => undefined, latest: () => events.events.at(-1)?.id, since },
      facts: () => contributions.pullRequestFacts(),
      owns: (sender) => sender === page && !world.gone,
      unattended: () => options.unattended ?? true,
      sessionActivity: async () => world.session
    })
  /** Wie das Journal: alles nach dem Cursor, auch über einen Neustart. */
  async function since(cursor: EventId) {
    const at = journal.findIndex(({ id }) => id === cursor)
    return at < 0 ? ({ reason: 'expired' } as const) : { events: journal.slice(at + 1), more: false }
  }
  const app = { monitor: open() }
  const woken: Promise<void>[] = []
  local.every((event: CoreEvent) => void woken.push(app.monitor.wake(event, page)))
  const opened = contributions.environmentOpened(root)
  // Wie in der App: Vor jeder Aktivierung gab es schon ein Ereignis, ihr Cursor steht darauf.
  sink.publish('environment.opened', { environment: root })
  async function inputOf(id: string) {
    const live = await app.monitor.preview({ id, version: 'v1' })
    if ('reason' in live) throw new Error(live.reason)
    const { plan } = live
    return { plan, keys: plan.permissions.map(({ key }) => key), values: {} }
  }
  const active = app.monitor.triggers.status()
  const on = 'reason' in active ? [] : active.entries.map(({ id }) => id)
  const activated = []
  for (const { id } of definitions)
    if (!on.includes(id))
      activated.push(await app.monitor.triggers.activate({ ...(await inputOf(id)), parallel: options.parallel }))
  await settled()
  /** Der nächste Durchgang liest diese Pull Requests; danach ist jedes Ereignis verarbeitet. */
  async function read(...pulls: WatchedPull[]) {
    world.pulls = pulls
    await route.call(pullRequests.readNow, undefined, page)
    await Promise.all(woken)
    await settled()
  }
  const runs = () => {
    const listed = app.monitor.list()
    if ('reason' in listed) throw new Error(listed.reason)
    return listed.items.map(({ run }) => run)
  }
  async function tick() {
    await app.monitor.tick(page)
    await settled()
  }
  /** Das Label ein weiteres Mal: Erst fehlt es, dann ist es wieder da. */
  async function label(number: number, changes: Partial<WatchedPull> = {}) {
    const others = world.pulls.filter((entry) => entry.number !== number)
    await read(...others, pull(number, changes))
    await read(...others, pull(number, { ...changes, labels: labels('ready-for-dev') }))
  }
  function cancel(index = 0) {
    const run = runs()[index]
    const sequence = run?.checkpoints.at(-1)?.sequence
    if (!run || sequence === undefined) throw new Error('Lauf fehlt')
    return app.monitor.control({ kind: 'cancel', runId: run.runId, sequence }, page)
  }
  const row = () => {
    const status = app.monitor.triggers.status()
    return 'reason' in status ? undefined : status.entries[0]
  }
  /** Die App endet: Kein Takt liest mehr, und dem alten Monitor gehört nichts mehr. */
  function quit() {
    opened.dispose()
    world.gone = true
  }
  return {
    world,
    app,
    page,
    watched,
    quit,
    activated,
    input: await inputOf(definitions[0]?.id ?? ''),
    read,
    label,
    tick,
    runs,
    row,
    cancel,
    start,
    prepareWorkspace,
    /** Ein neuer Monitor auf derselben Ablage, wie nach einem Neustart der App. */
    restart: () => void (app.monitor = open())
  }
}
