/**
 * Pull Requests lesen, gegen den Kern ohne Fenster mit zwei Ordnern (git/14): Jede Operation antwortet mit den Datensätzen
 * und der Plattform des Ordners ihres Tokens. Die Plattform ist eine Attrappe ohne Netz; Dateien, CLI, Tür und Erweiterung
 * sind echt.
 */
import { commitOf } from '@tests/fakes/watched-pulls'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-records'
import { RUN } from '@tests/support/pull-request-world'
import { parts, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Projekt mit einem Git-Ordner und einem Pull Request auf GitHub; `name` steht überall, wo etwas genannt wird. */
function repository(name: string) {
  const folder = project()
  mkdirSync(join(folder, '.git'))
  writeFileSync(join(folder, '.git', 'HEAD'), 'ref: refs/heads/main\n')
  const platform = {
    ...{ kind: 'github' as const, repository: `org/${name}`, number: 1, url: '', draft: false },
    ...{ head: HEAD, labels: [], author: 'Ada' }
  }
  for (const [path, text] of Object.entries(recorded(`pr-${name}`, { platform }).file)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return { folder, name }
}

const unused = async () => ({ reason: 'unavailable' as const })

/** GitHub je Ordner: Jede Antwort nennt ihn. */
function platformOf(repositories: readonly { folder: string; name: string }[]) {
  const nameOf = (env: string) => repositories.find(({ folder }) => folder === env)?.name ?? 'fremd'
  const git: Partial<PullRequestGit> = {
    inspect: async (env) => ({
      value: {
        ...{ head: HEAD, base: BASE, dirty: false, diff: '', checks: [], comments: [] },
        commits: [nameOf(env)]
      }
    }),
    workflows: async (env, { op }) =>
      op === 'list'
        ? { value: { kind: 'runs', runs: [{ ...RUN, name: nameOf(env) }], more: false } }
        : { value: { kind: 'logs', text: nameOf(env), truncated: false } },
    claims: async (env) => ({
      value: {
        repository: `org/${nameOf(env)}`,
        list: async () => ({ value: [] }),
        read: async (number) => ({
          value: { number, tag: commitOf('c'), content: { machineId: 'x', machine: nameOf(env), at: 1 } }
        }),
        ...{ create: unused, remove: unused, closedAt: unused }
      }
    })
  }
  const base = parts()
  return { ...base.pluginPorts, pullRequestGit: { ...base.pluginPorts.pullRequestGit, ...git } }
}

it('jede Antwort gehört zum Ordner des Tokens, ohne ein Fenster', async () => {
  const repositories = [repository('eins'), repository('zwei')]
  const { ask, follow } = await serveFolders(
    repositories.map(({ folder }) => folder),
    { level: 'see', over: { gitFiles: nodeGitFiles, pluginPorts: platformOf(repositories) } }
  )
  for (const { folder, name } of repositories) {
    const asked = new Set<string>()
    const said = async (verb: string, input: object = {}) => {
      asked.add(`pull-requests.${verb}`)
      const answer = await ask(folder, ['pull-requests', verb, JSON.stringify(input)])
      expect(answer, verb).toMatchObject({ ok: true })
      return answer.result
    }
    const id = `pr-${name}`
    expect(await said('list')).toMatchObject({ items: [{ id, platform: { repository: `org/${name}` } }] })
    expect((await said('list'))['items']).toHaveLength(1)
    expect(await said('inspect', { id })).toMatchObject({ commits: [name] })
    expect(await said('workflow-runs', { id })).toMatchObject({ runs: [{ name }] })
    expect(await said('workflow-logs', { id, run: 71, attempt: 2 })).toMatchObject({ text: name })
    expect(await said('claim', { repository: `org/${name}`, number: 1 })).toMatchObject({ claim: { machine: name } })
    // Schreibt: Dafür reicht „Sehen“ mit Inhalt nicht.
    asked.add('pull-requests.link-tickets')
    const changes = { changes: [{ pull: id, link: ['shop/1'] }] }
    expect(await ask(folder, ['pull-requests', 'link-tickets', JSON.stringify(changes)])).toMatchObject({
      ok: false,
      reason: 'access-pending'
    })
    for (const [verb, snapshot] of [
      ['watch-state', { on: false, at: null }],
      ['watch-claims', { stands: [] }]
    ] as const) {
      asked.add(`pull-requests.${verb}`)
      const stream = follow(folder, ['pull-requests', verb])
      expect((await stream.next(1)).result).toMatchObject({ snapshot })
      await stream.stop()
    }
    expect([...asked].toSorted()).toEqual(pullRequestOperations.map(({ id: one }) => one).toSorted())
  }
  // Den Pull Request des anderen Ordners gibt es hier nicht.
  const [one, other] = repositories
  for (const verb of ['inspect', 'workflow-runs'])
    expect(await ask(one!.folder, ['pull-requests', verb, JSON.stringify({ id: `pr-${other!.name}` })])).toMatchObject({
      ok: false,
      reason: 'missing'
    })
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('unter der Stufe „Sehen“ kommt ein Grund, kein Wert', async () => {
  const { folder } = repository('eins')
  const { ask } = await serveFolders([folder], { level: 'view', over: { gitFiles: nodeGitFiles } })
  expect(await ask(folder, ['pull-requests', 'list'])).toMatchObject({ ok: false, reason: 'access-pending' })
  const inspect = ['pull-requests', 'inspect', JSON.stringify({ id: 'pr-eins' })]
  expect(await ask(folder, inspect)).toMatchObject({ ok: false, reason: 'access-pending' })
})
