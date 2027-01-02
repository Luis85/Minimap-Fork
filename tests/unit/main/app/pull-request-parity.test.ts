/**
 * Ein Handler, zwei Wege (git/14): Fenster und CLI bekommen für jede Operation `pull-requests.*` dieselbe Antwort, ein
 * Aufrufer unter ihrer Stufe einen Grund. Je Plattform und Grund steht hier, was ohne Netz, ohne Verbindung und ohne
 * Plattform kommt und ob dabei etwas hinausging. Der Anbieter für Azure DevOps ist eine Attrappe; was der echte dabei an
 * den Dienst schickt, steht in `main/azure-devops/reading*.test.ts`.
 */
import { createClaimRemotes } from '@src/main/adapters/github-cli/claims'
import { createRequest, type GhRun } from '@src/main/adapters/github-cli/request'
import { createPullRequestClaims } from '@src/main/pull-requests'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { fakeGitHubClaims } from '@tests/fakes/github-claims'
import { memoryFiles } from '@tests/fakes/memory-files'
import { commitOf, pull, repository } from '@tests/fakes/watched-pulls'
import { describe, expect, it, vi } from 'vitest'
import { stackRank } from '@src/shared/workflows/autopilots/stack'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { facesOf } from '@tests/support/board-faces'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { HEAD, recorded } from '@tests/support/pull-request-records'
import { pullRequestService } from '@tests/support/pull-request-service'
import {
  azureDevOps,
  offlineGh,
  onlineGh,
  PATCH,
  pullRequestWorld,
  recordFiles,
  RUN,
  TICKET
} from '@tests/support/pull-request-world'

type World = ReturnType<typeof pullRequestWorld>
const claim = { number: 7, tag: commitOf('c'), machine: 'Büro', since: 1, own: true }
const claims = { look: async () => ({ value: claim }), read: async () => ({ value: claim }) }
const stands = [{ environment: U, claims: [{ ...claim, key: 'acme/shop#7' }], fastlane: [] }]
const gateOf = ({ given, service }: World, access?: Parameters<typeof gateOfPullRequests>[1]) =>
  gateOfPullRequests({ ...given, claims, stands }, access, service)
const faces = (world: World = pullRequestWorld(), level: GrantLevel | undefined = 'see') =>
  facesOf((access) => gateOf(world, access), level)

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, unknown][] = [
  ['pull-requests.list', {}, { platform: 'github', items: [{ id: 'azure' }, { id: 'hub' }, { id: 'lokal' }] }],
  ['pull-requests.inspect', { id: 'hub' }, { diff: PATCH, checks: [{ name: 'Bau', state: 'passed' }] }],
  ['pull-requests.workflow-runs', { id: 'hub' }, { runs: [RUN], more: false }],
  ['pull-requests.workflow-logs', { id: 'hub', run: 71, attempt: 2 }, { truncated: false }],
  ['pull-requests.claim', { repository: 'acme/shop', number: 7 }, { claim }],
  ['pull-requests.watch-state', {}, { on: true, at: expect.any(Number) }],
  ['pull-requests.watch-claims', {}, { stands: [{ own: true, claims: [{ number: 7 }] }] }]
]

/** Schreibt; geprüft in `main/ipc/plugins/pull-requests/ticket-links.test.ts`. */
const WRITING = 'pull-requests.link-tickets'

it('jede lesende Operation der Gruppe ist hier genannt: Stufe Sehen, kein eigenes Werkzeug, kein Abbrechen', () => {
  const reading = pullRequestOperations.filter(({ id }) => id !== WRITING)
  const ids = reading.map(({ id }) => id)
  expect(CASES.map(([id]) => id).toSorted()).toEqual(ids.toSorted())
  expect(ids).not.toContain('pull-requests.cancel')
  for (const operation of reading) {
    expect(operation, operation.id).toMatchObject({ access: 'see', effect: 'read' })
    expect(operation, operation.id).not.toHaveProperty('mcpTool')
    expect(operation.input.entries, operation.id).not.toHaveProperty('call')
  }
})

describe.each(CASES)('%s', (operation, input, answer) => {
  it('Fenster und CLI bekommen dieselbe Antwort, ohne Geheimnis', async () => {
    const { window, cli } = await faces()
    const shown = await window(operation, input)
    expect(shown).toMatchObject(answer as object)
    expect(JSON.stringify(shown)).not.toContain('geheimes')
    expect(await cli(operation, input)).toEqual(JSON.parse(JSON.stringify(shown)))
  })

  it('unter „Sehen“ kommt ein Grund, und nichts geht hinaus; das Fenster braucht keine Stufe', async () => {
    for (const level of [undefined, 'view'] as const) {
      const world = pullRequestWorld()
      const { cli, window } = await facesOf((access) => gateOf(world, access), level)
      expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(world.gh).not.toHaveBeenCalled()
      expect(await window(operation, input)).not.toHaveProperty('reason')
    }
  })
})

describe('Plattform als Wort', () => {
  it('die Liste nennt je Pull Request die Plattform in ihrer Form und die von origin', async () => {
    for (const [origin, platform] of [
      ['github', 'github'],
      ['azure', 'azure-devops']
    ] as const) {
      const { cli } = await faces(pullRequestWorld({ origin }))
      expect(await cli('pull-requests.list', {})).toMatchObject({
        platform,
        items: [
          { id: 'azure', platform: { kind: 'azure-devops', repository: 'nordlicht/App/app', number: 12 } },
          { id: 'hub', platform: { kind: 'github', repository: 'acme/shop', number: 7 } },
          { id: 'lokal', platform: null }
        ]
      })
    }
  })

  it('CI-Läufe gibt es nur bei GitHub: sonst ein Grund, keine leere Liste, und nichts geht hinaus', async () => {
    const world = pullRequestWorld({ origin: 'azure' })
    const { cli } = await faces(world)
    for (const id of ['azure', 'lokal']) {
      expect(await cli('pull-requests.workflow-runs', { id })).toEqual({ reason: 'unsupported' })
      expect(await cli('pull-requests.workflow-logs', { id, run: 71, attempt: 2 })).toEqual({ reason: 'unsupported' })
    }
    expect(world.gh).not.toHaveBeenCalled()
    expect(world.asked()).toBe(0)
  })

  it('Einzelheiten liest jeder mit „Sehen“ auf beiden Plattformen, je Aufruf einmal', async () => {
    for (const caller of [codex, ownAgent]) {
      const hub = pullRequestWorld()
      const check = () => ({ ok: true, level: 'see' }) as const
      const seen = { access: { check, peek: check } }
      const github = gateOf(hub, seen.access as never)
      expect(await github.answer({ operation: 'pull-requests.inspect', caller, input: { id: 'hub' } })).toMatchObject({
        value: { checks: [{ name: 'Bau', state: 'passed' }], login: 'Ada' }
      })
      const azure = pullRequestWorld({ origin: 'azure' })
      const gate = gateOf(azure, seen.access as never)
      expect(await gate.answer({ operation: 'pull-requests.inspect', caller, input: { id: 'azure' } })).toMatchObject({
        value: { checks: [{ name: 'Bau', state: 'passed', required: true }], login: 'Kim' }
      })
      expect(azure.asked()).toBe(1)
      expect(azure.provider.inspect).toHaveBeenCalledOnce()
    }
  })
})

describe('ohne Netz', () => {
  it('die Liste zeigt den letzten Stand mit seiner Zeit', async () => {
    const world = pullRequestWorld({ origin: 'azure' })
    expect(await world.service.sync(U, new AbortController().signal)).toHaveProperty('value')
    world.provider.list.mockResolvedValue({ reason: 'timeout' })
    expect(await world.service.sync(U, new AbortController().signal)).toEqual({ reason: 'timeout' })
    const { cli } = await faces(world)
    const asked = world.asked()
    expect(await cli('pull-requests.list', {})).toMatchObject({ syncedAt: expect.any(Number), items: [{}, {}, {}] })
    expect(world.asked()).toBe(asked)
  })

  it('nimmt GitHub keine Anfragen mehr an, sagen es CI-Läufe und Protokoll', async () => {
    const world = pullRequestWorld({
      gh: async (args, _signal, failed) => {
        if (args[3] === 'user') return onlineGh(args)
        failed?.('rate-limit')
        return undefined
      }
    })
    const { cli } = await faces(world)
    expect(await cli('pull-requests.workflow-runs', { id: 'hub' })).toEqual({ reason: 'rate-limit' })
    const run = { id: 'hub', run: 71, attempt: 2 }
    expect(await cli('pull-requests.workflow-logs', run)).toEqual({ reason: 'rate-limit' })
  })

  it('GitHub nennt offline, neben dem lokalen Vergleich und für die CI-Läufe', async () => {
    const world = pullRequestWorld({ gh: offlineGh })
    const { cli } = await faces(world)
    expect(await cli('pull-requests.inspect', { id: 'hub' })).toMatchObject({ remoteProblem: 'offline', diff: PATCH })
    expect(await cli('pull-requests.workflow-runs', { id: 'hub' })).toEqual({ reason: 'offline' })
    expect(await cli('pull-requests.workflow-logs', { id: 'hub', run: 71, attempt: 2 })).toEqual({ reason: 'offline' })
  })

  it('ohne lokale Commits ist es der Grund selbst', async () => {
    const files = Object.fromEntries(
      Object.entries(recordFiles()).map(([path, text]) => [
        path,
        text.replace('branch: feature/hub', 'branch: weg/hub')
      ])
    )
    const { cli } = await faces(pullRequestWorld({ gh: offlineGh, files }))
    expect(await cli('pull-requests.inspect', { id: 'hub' })).toEqual({ reason: 'offline' })
  })

  it.each(['timeout', 'unavailable'] as const)('Azure DevOps nennt den Grund der Plattform: %s', async (reason) => {
    const world = pullRequestWorld({ origin: 'azure' })
    world.provider.inspect.mockResolvedValue({ reason })
    const { cli } = await faces(world)
    expect(await cli('pull-requests.inspect', { id: 'azure' })).toMatchObject({ remoteProblem: reason, diff: PATCH })
  })
})

describe('Azure DevOps nur über die bestätigte Verbindung (E288)', () => {
  it.each([
    ['switched-off', false],
    ['not-connected', true],
    ['other-project', true]
  ] as const)(
    '%s: der Grund steht da, und ein abgeschalteter Anbieter wird nicht gefragt',
    async (reason, extension) => {
      const world = pullRequestWorld({ origin: 'azure', extension })
      if (reason !== 'switched-off') world.provider.inspect.mockResolvedValue({ reason })
      const { cli, window } = await faces(world)
      expect(await cli('pull-requests.list', {})).toMatchObject({ items: [{ id: 'azure' }, {}, {}] })
      const inspected = await cli('pull-requests.inspect', { id: 'azure' })
      expect(inspected).toMatchObject({ remoteProblem: reason, diff: PATCH, checks: [] })
      expect(await window('pull-requests.inspect', { id: 'azure' })).toEqual(inspected)
      // Ohne Kopplung zählt nur Git; der Grund betrifft ihn nicht.
      expect(await cli('pull-requests.inspect', { id: 'lokal' })).toMatchObject({ diff: PATCH })
      // Die Verbindung prüft der Anbieter selbst, bevor er `az` startet; ist er aus, fragt ihn niemand.
      expect(world.provider.inspect).toHaveBeenCalledTimes(extension ? 2 : 0)
      if (!extension) expect(world.asked()).toBe(0)
    }
  )

  it.each(['program-missing', 'extension-missing', 'signed-out', 'not-found-or-denied', 'timeout'] as const)(
    'auch %s steht neben dem lokalen Vergleich',
    async (reason) => {
      const world = pullRequestWorld({ origin: 'azure' })
      world.provider.inspect.mockResolvedValue({ reason })
      const { cli } = await faces(world)
      expect(await cli('pull-requests.inspect', { id: 'azure' })).toMatchObject({ remoteProblem: reason })
    }
  )
})

describe('local und Abbrechen', () => {
  it('local vergleicht nur Commits und fragt keine Plattform', async () => {
    for (const [origin, id] of [
      ['github', 'hub'],
      ['azure', 'azure']
    ] as const) {
      const world = pullRequestWorld({ origin, gh: offlineGh })
      const { cli } = await faces(world)
      expect(await cli('pull-requests.inspect', { id, local: true })).toMatchObject({ onlyLocal: true, diff: PATCH })
      expect(world.gh).not.toHaveBeenCalled()
      expect(world.asked()).toBe(0)
    }
  })

  type Ask = [operation: string, id: string]
  /** Ruft beides zugleich und bricht das erste ab, sobald beide bei der Plattform sind. */
  async function twice(world: World, asks: readonly [Ask, Ask], started: () => number) {
    const gate = gateOf(world)
    const gone = new AbortController()
    const ask = ([operation, id]: Ask, signal?: AbortSignal) =>
      gate.answer({ operation, caller: codex, input: { id }, signal })
    const [first, second] = [ask(asks[0], gone.signal), ask(asks[1])]
    await expect.poll(started).toBe(2)
    gone.abort()
    return { first: await first, second }
  }

  it('GitHub: Wer abbricht, beendet sein gh und kein anderes', async () => {
    const world = pullRequestWorld()
    const running: { signal: AbortSignal | undefined; go: () => void }[] = []
    world.gh.mockImplementation(async (args, signal) => {
      if (args[3]?.endsWith('/pulls/7') && running.length < 2)
        await new Promise<void>((go) => {
          running.push({ signal, go })
          signal?.addEventListener('abort', () => go())
        })
      return signal?.aborted ? undefined : onlineGh(args)
    })
    const { first, second } = await twice(
      world,
      [
        ['pull-requests.inspect', 'hub'],
        ['pull-requests.workflow-runs', 'hub']
      ],
      () => running.length
    )
    expect(first).toEqual({ reason: 'cancelled' })
    expect(running.filter(({ signal }) => signal?.aborted)).toHaveLength(1)
    for (const { go } of running) go()
    expect(await second).toMatchObject({ value: { runs: [RUN] } })
  })

  it('Azure DevOps: Wer abbricht, beendet seinen Aufruf beim Anbieter und keinen anderen', async () => {
    const platform = { ...azureDevOps, number: 13 }
    const world = pullRequestWorld({
      origin: 'azure',
      files: { ...recordFiles(), ...recorded('zweiter', { platform }).file }
    })
    const { inspect, cancel } = world.provider
    const answer = await inspect({ environment: U, call: 'vorab', number: 12 })
    inspect.mockClear()
    const running = new Map<string, () => void>()
    inspect.mockImplementation(async ({ call }) => {
      await new Promise<void>((go) => running.set(call, go))
      return answer
    })
    cancel.mockImplementation(async ({ call }) => {
      running.get(call)?.()
      return { value: undefined }
    })
    const { first, second } = await twice(
      world,
      [
        ['pull-requests.inspect', 'azure'],
        ['pull-requests.inspect', 'zweiter']
      ],
      () => running.size
    )
    expect(first).toEqual({ reason: 'cancelled' })
    const asked = new Map(inspect.mock.calls.map(([{ number, call }]) => [number, call]))
    expect(cancel.mock.calls).toEqual([[{ call: asked.get(12) }]])
    running.get(asked.get(13)!)!()
    expect(await second).toMatchObject({ value: { login: 'Kim' } })
  })

  it('fragen zwei dasselbe, liest gh einmal; es endet erst, wenn der letzte abbricht', async () => {
    const world = pullRequestWorld()
    let go = (): void => undefined
    const waiting = new Promise<void>((open) => (go = open))
    const signals = new Set<AbortSignal | undefined>()
    world.gh.mockImplementation(async (args, signal) => {
      signals.add(signal)
      await Promise.race([waiting, new Promise<void>((stop) => signal?.addEventListener('abort', () => stop()))])
      return signal?.aborted ? undefined : onlineGh(args)
    })
    const gate = gateOf(world)
    const ask = (signal?: AbortSignal) =>
      gate.answer({ operation: 'pull-requests.inspect', caller: codex, input: { id: 'hub' }, signal })
    const gone = [new AbortController(), new AbortController()]
    const [first, second] = [ask(gone[0]!.signal), ask(gone[1]!.signal)]
    await expect.poll(() => signals.size).toBe(1)
    gone[0]!.abort()
    expect(await first).toEqual({ reason: 'cancelled' })
    expect([...signals].map((signal) => signal?.aborted)).toEqual([false])
    gone[1]!.abort()
    expect(await second).toEqual({ reason: 'cancelled' })
    expect([...signals].map((signal) => signal?.aborted)).toEqual([true])
    go()
    expect(await ask()).toMatchObject({ value: { login: 'Ada' } })
  })

  it('auch ein Protokoll endet mit seinem Aufruf', async () => {
    const world = pullRequestWorld()
    const gone = new AbortController()
    const seen: (AbortSignal | undefined)[] = []
    world.gh.mockImplementation(async (args, signal) => {
      seen.push(signal)
      if (args[0] === 'run') gone.abort()
      return onlineGh(args)
    })
    const input = { id: 'hub', run: 71, attempt: 2 }
    const call = { operation: 'pull-requests.workflow-logs', caller: codex, input, signal: gone.signal }
    expect(await gateOf(world).answer(call)).toEqual({ reason: 'cancelled' })
    expect(seen.every((signal) => signal?.aborted)).toBe(true)
  })

  it('auch die Frage nach dem Anspruch: Ihr gh endet, und kein weiteres beginnt', async () => {
    const github = fakeGitHubClaims()
    github.claim(12, { machineId: 'id-2', machine: 'Zuhause' })
    const gone = new AbortController()
    const seen: (AbortSignal | undefined)[] = []
    const run: GhRun = async (args, signal) => {
      seen.push(signal)
      gone.abort()
      return github.run(args)
    }
    const real = createPullRequestClaims({
      remote: async () => ({ value: createClaimRemotes(createRequest(run))(repository) }),
      ...{ machine: () => undefined, readings: () => [], limit: () => 1 }
    })
    const { given, service } = pullRequestWorld()
    const gate = gateOfPullRequests({ ...given, claims: real }, undefined, service)
    const call = { operation: 'pull-requests.claim', caller: codex, input: { repository, number: 12 } }
    expect(await gate.answer({ ...call, signal: gone.signal })).toEqual({ reason: 'unavailable' })
    expect(seen.map((signal) => signal?.aborted)).toEqual([true])
  })
})

describe('Der Anspruch und die Autopiloten', () => {
  const [one, two] = [pull(1), pull(2)]
  const rank = stackRank([], 0)

  /** Echte Ansprüche über einem GitHub im Speicher; ein Pull Request zugleich. */
  async function autopilots() {
    const github = fakeGitHubClaims()
    const remote = github.remote()
    const told = vi.fn()
    const real = createPullRequestClaims({
      remote: async () => ({ value: remote }),
      machine: () => ({ machineId: 'id-1', label: 'Büro' }),
      readings: () => [[U, [one, two], 0]],
      ...{ limit: () => 1, changed: told, now: () => 0 }
    })
    await real.refresh(U)
    const { given, service } = pullRequestWorld()
    const { window, cli } = await facesOf(
      (access) => gateOfPullRequests({ ...given, claims: real }, access, service),
      'see'
    )
    const ask = (number: number) => ({ repository, number })
    told.mockClear()
    return { github, real, told, window, cli, ask }
  }

  it('wer mit „Sehen“ nachsieht, löscht keine gemerkte Pause und meldet nichts; der Mensch am Fenster schon', async () => {
    const { github, real, told, window, cli, ask } = await autopilots()
    github.world.fails = ({ method }) => (method === 'POST' ? 'unavailable' : undefined)
    expect(await real.port.take(U, 1, rank)).toBe(false)
    expect(await cli('pull-requests.claim', ask(1))).toEqual({ claim: null })
    expect(real.port.latest(U)?.problems).toEqual(new Map([[1, 'unavailable']]))
    expect(told).not.toHaveBeenCalled()
    expect(await window('pull-requests.claim', ask(1))).toEqual({ claim: null })
    expect(real.port.latest(U)?.problems.size).toBe(0)
  })

  it.each(['cli', 'window'] as const)(
    'bei „ein Pull Request zugleich“ gelingt nur ein Anspruch, auch wenn %s währenddessen nachsieht',
    async (face) => {
      const { github, real, ask, ...faces } = await autopilots()
      let answered = (): void => undefined
      const taken = new Promise<void>((done) => (answered = done))
      let first = true
      // Die Frage ist gestellt, als noch niemand ihn beansprucht; ihre Antwort kommt erst nach dem Anspruch.
      github.world.before = async () => {
        if (!first) return
        first = false
        await taken
      }
      const looking = faces[face]('pull-requests.claim', ask(1))
      await expect.poll(() => first).toBe(false)
      expect(await real.port.take(U, 1, rank)).toBe(true)
      github.drop(1)
      answered()
      await looking
      expect(await real.port.take(U, 2, rank)).toBe(false)
      expect(real.port.latest(U)?.claims).toMatchObject([{ number: 1, own: true }])
    }
  )
})

describe('CI-Läufe eines bestimmten Stands', () => {
  it('ein Datensatz in zwei Fassungen hindert sie nicht; die Einzelheiten nennen weiter copies', async () => {
    const world = pullRequestWorld()
    const name = '.minimap/pull-requests/hub.md'
    const { [name]: record, ...without } = recordFiles()
    const [first, second] = [absolutePath('/projekte/eins'), absolutePath('/projekte/zwei')]
    // Im geöffneten Ordner liegt keine: Dann weiß Minimap nicht, welche der beiden anderen gilt.
    const folders = new Map([
      [first, memoryFiles({ [name]: record! })],
      [second, memoryFiles({ [name]: record!.replace('# hub', '# Andere Fassung') })]
    ])
    const here = memoryFiles(without)
    const at = (root: AbsolutePath) => folders.get(root) ?? here
    const files: typeof here = {
      ...here,
      list: (root, ...rest) => at(root).list(root, ...rest),
      readText: (root, ...rest) => at(root).readText(root, ...rest)
    }
    const worktrees = { main: U, eins: first, zwei: second }
    const given = { ...world.given, files, git: { worktrees } }
    const { window, cli } = await faces({ ...world, given, service: pullRequestService(given) })
    for (const ask of [window, cli]) {
      expect(await ask('pull-requests.inspect', { id: 'hub' })).toEqual({ reason: 'copies' })
      expect(await ask('pull-requests.workflow-runs', { id: 'hub' })).toMatchObject({ runs: [RUN] })
      expect(await ask('pull-requests.workflow-logs', { id: 'hub', run: 71, attempt: 2 })).toHaveProperty('text')
    }
  })

  it('ein anderer Commit ist stale, ein anderes Konto oder Repository forbidden, ein unbekannter Pull Request missing', async () => {
    const { cli } = await faces()
    const runs = (input: object) => cli('pull-requests.workflow-runs', input)
    expect(await runs({ id: 'hub', head: HEAD, login: 'Ada' })).toMatchObject({ runs: [RUN] })
    expect(await runs({ id: 'hub', head: 'f'.repeat(40) })).toEqual({ reason: 'stale' })
    expect(await runs({ id: 'hub', login: 'Lin' })).toEqual({ reason: 'forbidden' })
    expect(await runs({ id: 'weg' })).toEqual({ reason: 'missing' })
    const elsewhere = await faces(pullRequestWorld({ origin: 'azure' }))
    expect(await elsewhere.cli('pull-requests.workflow-runs', { id: 'hub' })).toEqual({ reason: 'forbidden' })
  })
})

it('eine Prüfung am Ticket steht mit ihrem Pfad in den Einzelheiten', async () => {
  const { cli } = await faces()
  expect(await cli('pull-requests.inspect', { id: 'lokal' })).toMatchObject({ workflows: [{ path: TICKET }] })
})
