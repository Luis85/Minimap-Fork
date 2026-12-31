/**
 * Checks gegen den Kern ohne Fenster (checks/04): Die CLI listet, startet und liest sie; ausgeführt werden echte Skripte
 * mit der Shell dieses Systems. Freigeben kann sie nicht, das tut hier der Test an ihrer Stelle im Profil.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { platform } from '@src/main/adapters/platform'
import { setupShellOn } from '@src/main/adapters/setup-shell/setup-shell'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { spawnGit } from '@src/main/adapters/platform/git-launch'
import type { AppParts } from '@src/main/app/app-parts'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { createLedger } from '@src/main/workflows/policy/ledger'
import { absolutePath } from '@src/shared/brands'
import { done } from '@tests/support/autopilot-world'
import { parts, run, started, useComposeFolder } from './compose-fakes'
import { realGitRepo } from '../git/real-git'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const LIMIT = 45_000
/** Schreibt seinen Namen in `lief.txt` und endet mit dem Code. */
const script = (name: string, exit: number) =>
  `import { appendFileSync } from 'node:fs'\nappendFileSync('lief.txt', '${name} ')\nconsole.log('${name} fertig')\nprocess.exit(${exit})\n`
const FILES = {
  'pruefen/lint.mjs': script('lint', 0),
  'pruefen/format.mjs': script('format', 3),
  'pruefen/tests.mjs': script('tests', 0),
  '.minimap/checks/lint.yaml': 'run: pruefen/lint.mjs\n',
  '.minimap/checks/format.yaml': 'title: Format\nrun: pruefen/format.mjs\n',
  '.minimap/checks/tests.yaml': 'run: pruefen/tests.mjs\n',
  '.minimap/checks/schnell.yaml': 'checks: [lint, format]\n',
  '.minimap/checks/alles.yaml': 'checks: [schnell, tests]\n',
  '.minimap/checks/kaputt.yaml': 'run: fehlt.mjs\n'
}
interface Plan {
  file: string
  permissions: { key: string }[]
}
interface Inspected {
  approved: boolean
  missing: string[]
  workflow: object
}
interface Result {
  run: string
  name: string
  state: string
  output?: string
  steps?: { name: string; state: string }[]
}

/** Mit echtem Git in einem eigenen Ordner; sonst genügt ein Ordner ohne. */
interface World {
  folder?: string
  gitCli?: AppParts['gitCli']
  runGit?: Pick<HostPlatform, 'runGit'>['runGit']
}

const github = createGitHubClient(async () => undefined)

async function world({ folder = project(), gitCli, runGit }: World = {}) {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  for (const [path, text] of Object.entries(FILES)) write(path, text)
  const over = {
    ...{ setupShell: setupShellOn(platform), gitFiles: nodeGitFiles, ...(gitCli && { gitCli }) },
    ...(runGit && { pluginPorts: { ...parts().pluginPorts, pullRequestGit: createPullRequestGit({ runGit }, github) } })
  }
  const { ask, mcp } = await serveFolders([folder], { level: 'control', over })
  const say = (verb: string, input: object = {}) => ask(folder, ['checks', verb, JSON.stringify(input)])
  const inspect = async (name: string, place: object = {}) =>
    (await say('inspect', { name, ...place })).result as unknown as Inspected
  /** Am Fenster täte es der Mensch: jede Fassung mit allen Rechten ihres Plans. */
  async function approve(name: string, place: object = {}) {
    const { workflow } = await inspect(name, place)
    const { plan, calls } = (await ask(folder, ['workflows', 'effect-plan', JSON.stringify(workflow)])).result as {
      plan: Plan
      calls: { plan: Plan }[]
    }
    const ledger = createLedger(jsonWorkflows(createAppData((file) => join(run.folder, file))), absolutePath(folder))
    for (const { file, permissions } of [plan, ...calls.map((call) => call.plan)])
      done(
        ledger.grant(
          file,
          permissions.map(({ key }) => key)
        )
      )
  }
  const resultsOf = async (input: object) => (await say('results', input)).result['results'] as Result[]
  /** Startet und wartet auf das Ende. */
  async function finish(name: string, place: object = {}): Promise<Result> {
    const begun = await say('run', { name, ...place })
    expect(begun).toMatchObject({ ok: true, result: { run: expect.any(String), ...place } })
    return vi.waitFor(
      async () => {
        const [one] = await resultsOf({ run: begun.result['run'] })
        expect(one?.state).not.toBe('running')
        return one!
      },
      { timeout: 30_000, interval: 200 }
    )
  }
  const ran = () => readFileSync(join(folder, 'lief.txt'), 'utf8').trim().split(' ')
  return { ...{ folder, mcp, write, ask, say, inspect, approve, resultsOf, finish, ran } }
}

it(
  'eine Gruppe in einer Gruppe läuft bis zum durchgefallenen Check, als gewöhnliche Läufe',
  { timeout: LIMIT },
  async () => {
    const { folder, ask, say, approve, inspect, resultsOf, finish, ran } = await world()
    const listed = (await say('list')).result as { checks: { name: string }[]; problems: object[] }
    expect(listed.checks.map(({ name }) => name).toSorted()).toEqual(['alles', 'format', 'lint', 'schnell', 'tests'])
    expect(listed.problems).toEqual([{ file: 'kaputt.yaml', field: 'run', reason: 'script' }])

    // Ohne Freigabe läuft nichts, und die Antwort nennt, was fehlt.
    expect(await say('run', { name: 'alles' })).toMatchObject({ ok: false, reason: 'denied' })
    expect((await inspect('alles')).missing.toSorted()).toEqual(['alles', 'format', 'lint', 'schnell', 'tests'])
    await approve('alles')
    expect(await inspect('alles')).toMatchObject({ approved: true, missing: [] })

    const all = await finish('alles')
    expect(all).toMatchObject({ state: 'failed', current: true })
    expect(all.steps).toMatchObject([
      { name: 'schnell', state: 'failed' },
      { name: 'tests', state: 'not-run' }
    ])
    expect(ran()).toEqual(['lint', 'format'])

    const [inner] = await resultsOf({ name: 'schnell' })
    expect(inner).toMatchObject({ state: 'failed', calledBy: all.run })
    expect(inner?.steps).toMatchObject([
      { name: 'lint', state: 'passed' },
      { name: 'format', state: 'failed' }
    ])
    // Jeder der Läufe hat eigene Zeiten.
    await vi.waitFor(async () => {
      const { checks } = (await say('metrics')).result as { checks: object[] }
      expect(checks).toMatchObject([
        { name: 'alles', runs: 1, failed: 1 },
        { name: 'format', runs: 1, failed: 1 },
        { name: 'lint', runs: 1, passed: 1, typicalMs: expect.any(Number) },
        { name: 'schnell', runs: 1, failed: 1 }
      ])
    })
    expect((await say('metrics', { name: 'lint' })).result).toMatchObject({
      checks: [{ title: 'lint', failedShare: 0, history: [{ state: 'passed', durationMs: expect.any(Number) }] }]
    })
    // Dieselben Läufe stehen in der Ansicht der Workflows.
    const { runs } = (await ask(folder, ['workflows', 'list-runs'])).result as { runs: { workflow: { id: string } }[] }
    expect(runs.map(({ workflow }) => workflow.id).toSorted()).toEqual(
      ['alles', 'format', 'lint', 'schnell'].map((name) => `checks:${name}`)
    )
    expect(started.order).not.toContain('fenster.start')
  }
)

it('eine Änderung an YAML oder Skript nimmt die Freigabe, auch in der Gruppe', { timeout: LIMIT }, async () => {
  const { write, say, approve, inspect, finish } = await world()
  await approve('schnell')
  const lint = await finish('lint')
  expect(lint).toMatchObject({ state: 'passed', exitCode: 0, output: expect.stringContaining('lint fertig') })

  write('pruefen/lint.mjs', script('lint', 1))
  expect(await say('run', { name: 'lint' })).toMatchObject({ reason: 'denied' })
  expect((await inspect('schnell')).missing.toSorted()).toEqual(['lint', 'schnell'])
  expect((await say('results', { run: lint.run })).result).toMatchObject({ results: [{ current: false }] })

  write('.minimap/checks/format.yaml', 'title: Format\nrun: pruefen/format.mjs\ntimeout: 5m\n')
  expect((await inspect('format')).missing).toEqual(['format'])
})

it('ein Befehl läuft wie ein Skript: Exit-Code, Ausgabe, Gruppe und Freigabe', { timeout: LIMIT }, async () => {
  const { write, say, approve, inspect, finish, ran } = await world()
  const command = 'node pruefen/lint.mjs && node pruefen/format.mjs'
  expect(await say('save', { name: 'befehl', text: `command: ${command}\n`, revision: null })).toMatchObject({
    ok: true
  })
  const { checks } = (await say('list')).result as { checks: { name: string }[] }
  expect(checks.find(({ name }) => name === 'befehl')).toMatchObject({ command, timeoutMs: 60_000 })
  write('.minimap/checks/fehlt.yaml', 'command: diesen-befehl-gibt-es-nicht\n')
  write('.minimap/checks/beide.yaml', 'checks: [tests, befehl]\n')
  expect(await say('run', { name: 'befehl' })).toMatchObject({ reason: 'denied' })
  await approve('beide')
  await approve('fehlt')
  expect((await finish('beide')).steps).toMatchObject([
    { name: 'tests', state: 'passed' },
    { name: 'befehl', state: 'failed' }
  ])
  expect(ran()).toEqual(['tests', 'lint', 'format'])
  expect(await finish('befehl')).toMatchObject({ exitCode: 3, output: expect.stringContaining('format fertig') })
  // Einen Befehl, den es nicht gibt, meldet die Shell mit ihrem Exit-Code; die Ausgabe nennt ihn.
  expect(await finish('fehlt')).toMatchObject({ state: 'failed', output: expect.stringContaining('diesen-befehl') })

  write('.minimap/checks/befehl.yaml', 'command: node pruefen/lint.mjs\n')
  expect((await inspect('beide')).missing.toSorted()).toEqual(['befehl', 'beide'])
})

it('ein Check, der woanders läuft, steht in der Liste und startet hier nicht', { timeout: LIMIT }, async () => {
  const { say } = await world()
  const text = 'remote: CI / E2E\ncategory: test\nlabels: [handy]\n'
  expect(await say('save', { name: 'e2e', text, revision: null })).toMatchObject({ ok: true })
  const e2e = { name: 'e2e', title: 'e2e', required: false, remote: 'CI / E2E', category: 'test', labels: ['handy'] }
  expect((await say('list', { label: 'handy' })).result).toMatchObject({ checks: [], remotes: [e2e] })
  expect((await say('list', { category: 'anders' })).result).toMatchObject({ checks: [], remotes: [] })
  expect(await say('run', { name: 'e2e' })).toMatchObject({ ok: false, reason: 'remote' })
  expect(await say('inspect', { name: 'e2e' })).toMatchObject({ ok: false, reason: 'remote' })
})

it('ein laufender Check lässt sich abbrechen, ein fremder Lauf nicht', { timeout: LIMIT }, async () => {
  const { write, say, approve, resultsOf } = await world()
  write('pruefen/lint.mjs', 'setTimeout(() => {}, 20_000)\n')
  await approve('lint')
  const { run: id } = (await say('run', { name: 'lint' })).result
  await vi.waitFor(async () => expect(await say('cancel', { run: id })).toMatchObject({ ok: true }), { timeout: 5_000 })
  expect(await resultsOf({ run: id })).toMatchObject([{ state: 'cancelled' }])
  expect(await say('cancel', { run: 'fehlt' })).toMatchObject({ reason: 'not-found' })
  expect(await say('run', { name: 'fehlt' })).toMatchObject({ reason: 'not-found' })
})

it('ein Agent bedient Checks über MCP wie über die CLI', { timeout: LIMIT }, async () => {
  const { folder, mcp, say, approve } = await world()
  const call = mcp(folder)
  expect(await call('checks.list')).toEqual(await say('list'))
  expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
  // Der Weg weiter: um die Freigabe bitten. Die Bitte allein erteilt nichts.
  const { workflow } = (await call('checks.inspect', { name: 'lint' })).result as unknown as Inspected
  const asked = await call('workflows.request-grant', { ...workflow, reason: 'Ich prüfe meinen Fix.' })
  expect(asked).toMatchObject({ ok: true, result: { request: expect.any(String) } })
  expect(await call('workflows.list-grant-requests')).toMatchObject({
    result: { requests: [{ request: asked.result['request'], ...workflow, state: 'open' }] }
  })
  expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
  await approve('lint')
  expect(await call('workflows.list-grant-requests')).toMatchObject({ result: { requests: [{ state: 'granted' }] } })
  expect(await call('checks.inspect', { name: 'lint' })).toMatchObject({ ok: true, result: { approved: true } })
  const { run: id } = (await call('checks.run', { name: 'lint' })).result
  await vi.waitFor(
    async () =>
      expect(await call('checks.results', { run: id })).toMatchObject({
        result: { results: [{ name: 'lint', state: 'passed', output: expect.stringContaining('lint fertig') }] }
      }),
    { timeout: 20_000, interval: 200 }
  )
  expect(await call('checks.cancel', { run: id })).toMatchObject({ ok: false, reason: 'invalid-transition' })
})

/** Beide Wege nach draußen, mit denselben Schritten. */
it.each(['MCP', 'CLI'] as const)(
  'ein Agent legt über %s einen Check an, bittet um Freigabe, startet ihn und liest Ergebnis und Laufzeit (checks/09)',
  { timeout: LIMIT },
  async (way) => {
    const { folder, mcp, ask, approve, write } = await world()
    const tool = mcp(folder)
    const call = (operation: string, input: object = {}) => {
      const [area = '', verb = ''] = operation.split('.')
      return way === 'MCP' ? tool(operation, input) : ask(folder, [area, verb, JSON.stringify(input)])
    }
    write('pruefen/neu.mjs', script('neu', 0))
    const text = 'title: Neu\nrun: pruefen/neu.mjs\n'
    expect(await call('checks.save', { name: 'neu', text: 'run: fehlt.mjs\n', revision: null })).toMatchObject({
      ok: false,
      reason: 'script'
    })
    expect(await call('checks.save', { name: 'neu', text, revision: null })).toMatchObject({ ok: true })
    expect(await call('checks.run', { name: 'neu' })).toMatchObject({ ok: false, reason: 'denied' })
    const { workflow } = (await call('checks.inspect', { name: 'neu' })).result as unknown as Inspected
    // Freigeben kann er nicht, auch nicht mit der höchsten Stufe.
    const plan = { ...workflow, permissions: [] }
    expect((await call('workflows.grant', plan)).ok).toBe(false)
    expect(await call('workflows.request-grant', { ...workflow, reason: 'Vor dem Push' })).toMatchObject({ ok: true })
    await approve('neu')
    const { run: id } = (await call('checks.run', { name: 'neu' })).result
    await vi.waitFor(
      async () =>
        expect(await call('checks.results', { run: id })).toMatchObject({
          result: { results: [{ state: 'passed', output: expect.stringContaining('neu fertig') }] }
        }),
      { timeout: 20_000, interval: 200 }
    )
    await vi.waitFor(async () =>
      expect(await call('checks.metrics', { name: 'neu' })).toMatchObject({
        result: { checks: [{ name: 'neu', runs: 1, typicalMs: expect.any(Number) }] }
      })
    )
    const { revision } = (await call('checks.source', { name: 'neu' })).result
    expect(await call('checks.remove', { name: 'neu', revision })).toMatchObject({ ok: true })
    expect(await call('checks.run', { name: 'neu' })).toMatchObject({ ok: false, reason: 'not-found' })
  }
)

it('der Pull Request zeigt den Pflicht-Check aus dem Ziel-Branch und seinen Lauf', { timeout: LIMIT }, async () => {
  const { cli, git, repo, env } = await realGitRepo()
  const runGit: World['runGit'] = (args, options) => spawnGit('git', args, { ...options, env })
  const { ask, say, approve, write, finish } = await world({ folder: repo, gitCli: cli, runGit })
  for (const [key, value] of [
    ['user.name', 'Test'],
    ['user.email', 'test@example.invalid'],
    ['core.excludesFile', join(repo, 'ignoriert')]
  ] as const)
    await git('config', key, value)
  write('ignoriert', 'lief.txt\n')
  write('.minimap/checks/lint.yaml', 'run: pruefen/lint.mjs\nrequired: true\n')
  await git('add', '-A')
  await git('commit', '-m', 'main')
  await git('switch', '-c', 'feature')
  const draft = { title: 'CSV', description: '', branch: 'feature', base: 'main', tickets: [], contextId: 'a' }
  write('.minimap/pull-requests/pr-csv.md', writeRecord(newRecord('pr-csv', draft)))
  await git('add', '-A')
  await git('commit', '-m', 'feature')
  const head = (await git('rev-parse', 'HEAD')).trim()
  const lint = async () => {
    const { result } = await ask(repo, ['pull-requests', 'inspect', JSON.stringify({ id: 'pr-csv', local: true })])
    const { projectChecks } = result as { projectChecks: { name: string }[] }
    return projectChecks.find(({ name }) => name === 'lint')
  }

  // Die Freigabe fragt die Erweiterung am Tor, als sie selbst.
  expect(await lint()).toMatchObject({ required: true, state: 'approval' })
  await approve('lint')
  expect(await lint()).toMatchObject({ state: 'missing' })
  const { run: id } = await finish('lint')
  await vi.waitFor(async () => expect(await lint()).toMatchObject({ state: 'passed', run: id, commit: head }))
  expect((await say('results', { run: id })).result).toMatchObject({ results: [{ commit: head }] })
  await git('commit', '--allow-empty', '-m', 'weiter')
  expect(await lint()).toMatchObject({ state: 'stale', because: 'commit' })
})

it(
  'ein Agent legt im eigenen Worktree einen Check an und prüft dort, der Hauptordner bleibt, wie er ist',
  async () => {
    const { cli, git, repo } = await realGitRepo()
    await git('config', 'user.name', 'Test')
    await git('config', 'user.email', 'test@example.invalid')
    await git('commit', '--allow-empty', '-m', 'Start')
    const worktree = `${repo}-agent`
    await git('worktree', 'add', '-b', 'feature', worktree)
    const { ask, say, approve, inspect, finish, resultsOf } = await world({ folder: repo, gitCli: cli })
    const there = { worktree }
    mkdirSync(join(worktree, 'pruefen'), { recursive: true })
    writeFileSync(join(worktree, 'pruefen/neu.mjs'), script('neu', 0))
    await vi.waitFor(async () => expect(await say('list', there)).toMatchObject({ ok: true, result: { checks: [] } }))
    const saved = { text: 'run: pruefen/neu.mjs\n', revision: null, ...there }
    expect(await say('save', { name: 'neu', ...saved })).toMatchObject({ ok: true })
    expect(await say('save', { name: 'gruppe', ...saved, text: 'checks: [neu]\n' })).toMatchObject({ ok: true })
    expect(existsSync(join(repo, '.minimap/checks/neu.yaml'))).toBe(false)
    expect(await say('inspect', { name: 'neu' })).toMatchObject({ reason: 'not-found' })

    expect(await say('run', { name: 'gruppe', ...there })).toMatchObject({ reason: 'denied' })
    const { workflow } = await inspect('gruppe', there)
    const asked = await ask(repo, ['workflows', 'request-grant', JSON.stringify({ ...workflow, reason: 'Mein Fix' })])
    expect(asked).toMatchObject({ ok: true })
    await approve('gruppe', there)
    const all = await finish('gruppe', there)
    expect(all).toMatchObject({ state: 'passed', worktree, uncommitted: true })
    expect(all).toHaveProperty('commit', (await git('-C', worktree, 'rev-parse', 'HEAD')).trim())
    expect(await resultsOf({ name: 'neu' })).toMatchObject([{ state: 'passed', worktree }])
    expect(readFileSync(join(worktree, 'lief.txt'), 'utf8').trim()).toBe('neu')
    expect(existsSync(join(repo, 'lief.txt'))).toBe(false)
    // Die Zeiten stehen beim Projekt.
    await vi.waitFor(async () =>
      expect((await say('metrics', { name: 'neu' })).result).toMatchObject({ checks: [{ runs: 1, passed: 1 }] })
    )

    const outside = { worktree: `${repo}-fremd` }
    expect(await say('run', { name: 'neu', ...outside })).toMatchObject({ reason: 'outside-scope' })
    expect(await ask(repo, ['workflows', 'start', JSON.stringify({ ...workflow, ...outside })])).toMatchObject({
      reason: 'outside-scope'
    })
  },
  LIMIT
)

it(
  'eigene Checks eines Pull Requests gelten nur dort, die des Projekts sind dort fest',
  { timeout: LIMIT },
  async () => {
    const { cli, git, repo, env } = await realGitRepo()
    const runGit: World['runGit'] = (args, options) => spawnGit('git', args, { ...options, env })
    const { ask, say, approve, write, finish, folder } = await world({ folder: repo, gitCli: cli, runGit })
    await git('config', 'user.name', 'Test')
    await git('config', 'user.email', 'test@example.invalid')
    await git('config', 'core.excludesFile', join(repo, 'ignoriert'))
    write('ignoriert', 'lief.txt\nignoriert\n')
    await git('add', '-A')
    await git('commit', '-m', 'main')
    await git('switch', '-c', 'feature')
    const draft = { title: 'CSV', description: '', branch: 'feature', base: 'main', tickets: [], contextId: 'a' }
    const record = newRecord('pr-csv', draft)
    write('.minimap/pull-requests/pr-csv.md', writeRecord(record))
    write('.minimap/pull-requests/pr-alt.md', writeRecord(newRecord('pr-alt', { ...draft, branch: 'alt' })))
    write('.minimap/pull-requests/pr-alt/checks/fremd.yaml', 'command: node -v\n')
    const pull = 'pr-csv'
    const text = 'command: node pruefen/tests.mjs\nrequired: true\n'
    const saved = (await say('save', { name: 'eigen', text, revision: null, pull })).result
    expect(saved).toMatchObject({ file: '.minimap/pull-requests/pr-csv/checks/eigen.yaml' })
    const listed = (await say('list')).result as { checks: { name: string; pull?: string }[] }
    expect(listed.checks.filter((one) => one.pull)).toMatchObject([{ name: 'eigen', pull }])
    expect(listed.checks.map(({ name }) => name)).not.toContain('fremd')

    // Name des Projekts, Start von selbst, fremder Pull Request: geht nicht.
    const another = { text, revision: null, pull }
    expect(await say('save', { ...another, name: 'lint' })).toMatchObject({ reason: 'project' })
    expect(await say('save', { ...another, name: 'x', text: text + 'on: [opened]\n' })).toMatchObject({
      reason: 'field'
    })
    expect(await say('save', { ...another, name: 'x', pull: 'pr-alt' })).toMatchObject({ reason: 'no-branch' })
    expect(await say('source', { name: 'lint', pull })).toMatchObject({ reason: 'not-found' })

    // Die Pflicht lockert nur der Mensch; verschärfen und ändern darf ein Agent.
    const { revision } = saved
    expect(await say('remove', { name: 'eigen', revision, pull })).toMatchObject({ reason: 'required' })
    const optional = { name: 'eigen', text: 'command: node -v\n', revision, pull }
    expect(await say('save', optional)).toMatchObject({ reason: 'required' })
    expect(await say('save', { ...optional, text: text + 'labels: [csv]\n' })).toMatchObject({ ok: true })

    await git('add', '-A')
    await git('commit', '-m', 'feature')
    const head = (await git('rev-parse', 'HEAD')).trim()
    await approve('eigen')
    const { run: id } = await finish('eigen')
    const rows = async () => {
      const { result } = await ask(repo, ['pull-requests', 'inspect', JSON.stringify({ id: pull, local: true })])
      return (result as { projectChecks: { name: string }[] }).projectChecks
    }
    await vi.waitFor(
      async () => {
        const own = (await rows()).filter((row) => 'own' in row)
        expect(own).toMatchObject([{ name: 'eigen', required: true, state: 'passed', run: id, commit: head }])
      },
      { timeout: 20_000, interval: 200 }
    )
    expect((await rows()).map(({ name }) => name)).toContain('alles')

    // Welche Checks die geänderten Dateien abdecken (checks/22); verknüpft wird, ohne die Datei zu schreiben.
    const covered = async () => (await say('coverage', { pull })).result as { uncovered: string[] }
    write('src/export.ts', 'export {}\n')
    await git('add', 'src')
    await git('commit', '-m', 'Export')
    expect((await covered()).uncovered).toEqual(['src/export.ts'])
    expect(await say('link', { name: 'eigen', covers: ['../fremd'], pull })).toMatchObject({ reason: 'value' })
    expect(await say('link', { name: 'eigen', covers: ['src/**'], pull })).toMatchObject({ ok: true })
    expect(await covered()).toMatchObject({
      ...{ total: 1, uncovered: [] },
      checks: [{ name: 'eigen', pull, files: ['src/export.ts'] }]
    })
    // Freigegeben bleibt er: Die Verknüpfung ordnet nur ein.
    expect(await say('inspect', { name: 'eigen', pull })).toMatchObject({ result: { approved: true } })

    // Gemergt bleibt er zu lesen, und in einem anderen Branch gibt es ihn nicht.
    write('.minimap/pull-requests/pr-csv.md', writeRecord({ ...record, merged: true, closed: true }))
    expect(await say('source', { name: 'eigen', pull })).toMatchObject({ ok: true })
    expect(await say('save', { ...another, name: 'neu' })).toMatchObject({ reason: 'pull-closed' })
    await git('-C', folder, 'switch', '-c', 'anders')
    expect(await say('inspect', { name: 'eigen' })).toMatchObject({ reason: 'not-found' })
  }
)

it('aus einer offenen Pflicht-Gruppe nimmt ein Agent keinen Check', { timeout: LIMIT }, async () => {
  const { cli, git, repo, env } = await realGitRepo()
  const runGit: World['runGit'] = (args, options) => spawnGit('git', args, { ...options, env })
  const { say, write } = await world({ folder: repo, gitCli: cli, runGit })
  await git('switch', '-c', 'feature')
  const draft = { title: 'CSV', description: '', branch: 'feature', base: 'main', tickets: [], contextId: 'a' }
  write('.minimap/pull-requests/pr-csv.md', writeRecord(newRecord('pr-csv', draft)))
  write('.minimap/checks/kriterien.yaml', 'checks: []\nrequired: true\n')
  write('.minimap/checks/ideen.yaml', 'checks: []\n')
  const pull = 'pr-csv'
  const save = (name: string, text: string, revision: string | null = null) =>
    say('save', { name, text, revision, pull })
  const inGroup = (group: string) => `confirm: Stimmen die Umlaute?\ngroup: ${group}\n`

  expect((await say('list')).result).toMatchObject({
    groups: [{ name: 'ideen' }, { name: 'kriterien', required: true }]
  })
  expect(await say('run', { name: 'kriterien' })).toMatchObject({ reason: 'open' })
  expect(await save('fremd', inGroup('lint'))).toMatchObject({ reason: 'group' })

  const added = (await save('umlaute', inGroup('kriterien'))).result as { revision: string }
  // Ergänzen und ändern darf er, löschen und herausnehmen nicht.
  expect(await say('remove', { name: 'umlaute', revision: added.revision, pull })).toMatchObject({ reason: 'required' })
  expect(await save('umlaute', inGroup('ideen'), added.revision)).toMatchObject({ reason: 'required' })
  expect(await save('umlaute', 'confirm: x\nrequired: true\n', added.revision)).toMatchObject({ reason: 'required' })
  const changed = await save('umlaute', inGroup('kriterien').replace('?', ' überall?'), added.revision)
  expect(changed).toMatchObject({ ok: true })

  const idea = (await save('idee', inGroup('ideen'))).result as { revision: string }
  expect(await say('remove', { name: 'idee', revision: idea.revision, pull })).toMatchObject({ ok: true })
})
