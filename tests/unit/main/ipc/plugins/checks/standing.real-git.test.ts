/**
 * Pflicht und Definition aus dem Ziel-Branch (checks/06) mit echtem Git: Was der Pull Request an seinen eigenen Checks
 * ändert, zählt nicht. Die Läufe und die Freigabe kommen aus Ersatz.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { pathPlatform } from '@src/main/adapters/platform'
import { readCommittedChecks } from '@src/main/checks'
import { gitWorkflow } from '@src/main/git'
import { projectStanding } from '@src/main/ipc/plugins/checks/standing'
import { absolutePath, entryPath } from '@src/shared/brands'
import { shortVersion, type Measurement } from '@src/shared/checks/measurements'
import { memoryFiles } from '@tests/fakes/memory-files'
import { realGitRepo } from '../../../git/real-git'

vi.setConfig({ testTimeout: 60_000 })

const LINT = 'title: Lint\nrun: lint.mjs\nrequired: true\n'

async function setup() {
  const { repo, cli, git } = await realGitRepo()
  const root = absolutePath(repo)
  const workflow = gitWorkflow(cli, { files: nodeGitFiles, platform: pathPlatform })
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  const commit = async (files: Record<string, string | null>, message: string) => {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(join(repo, path, '..'), { recursive: true })
      await (text === null ? rm(join(repo, path)) : writeFile(join(repo, path), text))
    }
    await git('add', '-A')
    await git('commit', '-m', message)
    return (await git('rev-parse', 'HEAD')).trim()
  }
  const base = await commit({ 'lint.mjs': 'process.exit(0)\n', '.minimap/checks/lint.yaml': LINT }, 'main')
  const main = (await git('symbolic-ref', '--short', 'HEAD')).trim()
  await git('switch', '-c', 'feature')
  const kept: { runs: Measurement[]; origins: [] } = { runs: [], origins: [] }
  const broken = { now: false }
  const listed: object[] = []
  const granted = { now: true }
  const call = vi.fn(async (operation: string) =>
    operation === 'workflows.list-runs'
      ? { ok: true as const, value: { runs: listed, more: false } }
      : {
          ok: true as const,
          value: { plan: { id: 'x', version: 'v', file: 'f', permissions: [] }, granted: granted.now, calls: [] }
        }
  )
  const folder = memoryFiles({})
  const { standing } = projectStanding({
    files: folder,
    git: workflow,
    foldersOf: () => [],
    measurements: { read: async () => (broken.now ? undefined : kept), begun: vi.fn() },
    originOf: async () => ({ commit: base }),
    pulls: { named: async () => undefined },
    ...{ change: vi.fn(), document: vi.fn(), saveGroup: vi.fn() },
    gate: { call, subscribe: vi.fn() } as never
  })
  const source = { git: workflow, sha256: sha256OfText }
  const read = await readCommittedChecks(source, root, base)
  const version = 'checks' in read ? shortVersion(read.checks[0]!.definition.version) : ''
  const ran = (commit: string, over: Partial<Measurement> = {}) =>
    kept.runs.push({
      ...{ run: 'lauf' + kept.runs.length, check: 'lint', startedAt: kept.runs.length, durationMs: 5, waitedMs: 0 },
      ...{ state: 'passed', commit, version, pull: '7', ...over }
    })
  const ask = async (head: string, over: object = {}) => {
    const answer = await standing({ environment: root, head, base: main, baseHead: base, number: '7', ...over })
    return 'value' in answer ? answer.value : []
  }
  return { ...{ repo, root, git, commit, base, main, ran, ask, broken, granted, listed, version, source }, folder }
}

it('ein Pull Request schaltet seine eigene Pflicht nicht ab und ändert seinen eigenen Check nicht', async () => {
  const { commit, ran, ask } = await setup()
  const without = await commit({ '.minimap/checks/lint.yaml': null }, 'Check weg')
  expect(await ask(without)).toMatchObject([{ name: 'lint', title: 'Lint', required: true, state: 'missing' }])

  const optional = await commit({ '.minimap/checks/lint.yaml': LINT.replace('true', 'false') }, 'Pflicht weg')
  ran(optional, { version: 'fassung-des-pr' })
  expect(await ask(optional)).toMatchObject([{ required: true, state: 'stale', because: 'definition' }])
})

it('nach einem neuen Commit ist das Ergebnis veraltet, bis der Check dafür lief', async () => {
  const { commit, ran, ask } = await setup()
  const first = await commit({ 'a.txt': 'eins' }, 'eins')
  ran(first)
  expect(await ask(first)).toMatchObject([{ state: 'passed', commit: first }])
  const second = await commit({ 'a.txt': 'zwei' }, 'zwei')
  expect(await ask(second)).toMatchObject([{ state: 'stale', because: 'commit', commit: first }])
  ran(second)
  expect(await ask(second)).toMatchObject([{ state: 'passed', commit: second }])
})

it('ein offener Lauf und eine fehlende Freigabe stehen als solche da', async () => {
  const { commit, ask, granted, listed, version } = await setup()
  const head = await commit({ 'a.txt': 'eins' }, 'eins')
  granted.now = false
  expect(await ask(head)).toMatchObject([{ state: 'approval' }])
  listed.push({
    ...{ runId: 'offen', workflow: { id: 'checks:lint', name: 'Lint', version: version.padEnd(64, '0') } },
    ...{ status: 'running', startedAt: 1, durationMs: 9, waitedMs: 4, sequence: 1, pull: '7', commit: head }
  })
  expect(await ask(head)).toMatchObject([{ state: 'running', run: 'offen', durationMs: 5 }])
})

it('ohne lesbare Läufe ist nichts bestanden', async () => {
  const { commit, ran, ask, broken } = await setup()
  const head = await commit({ 'a.txt': 'eins' }, 'eins')
  ran(head)
  broken.now = true
  expect(await ask(head)).toMatchObject([{ required: true, state: 'unavailable' }])
})

it('kennt Git die Spitze des Ziel-Branches nicht, gilt der Stand, den es hier hat', async () => {
  const { commit, ask } = await setup()
  const head = await commit({ '.minimap/checks/lint.yaml': null }, 'Check weg')
  const unknown = { baseHead: 'f'.repeat(40) }
  expect(await ask(head, unknown)).toMatchObject([{ name: 'lint', required: true }])
  // Ohne jeden Stand und ohne Checks im Ordner geht den Pull Request nichts davon an.
  expect(await ask(head, { ...unknown, base: 'gibt-es-nicht' })).toEqual([])
})

it('liest einen Commit auch aus einem Unterordner und nennt eine kaputte Definition, ohne zu sperren', async () => {
  const { repo, commit, ask, source } = await setup()
  const files = { 'app/.minimap/checks/test.yaml': 'run: t.mjs\n', 'app/t.mjs': '//\n' }
  const inside = await commit({ ...files, '.minimap/checks/kaputt.yaml': 'run: [\n' }, 'Unterordner')
  const read = await readCommittedChecks(source, absolutePath(join(repo, 'app')), inside)
  expect(read).toMatchObject({ checks: [{ check: { name: 'test' } }], problems: [] })
  expect(await ask(inside, { baseHead: inside })).toMatchObject([
    { name: 'lint', state: 'missing' },
    { name: 'kaputt.yaml', required: false, state: 'unavailable' }
  ])
  expect(await readCommittedChecks(source, absolutePath(repo), 'HEAD')).toHaveProperty('reason')
})

it('nennt einen Check, der woanders läuft, mit seinem Namen dort und ohne eigenes Ergebnis', async () => {
  const { git, main, commit, ask } = await setup()
  await git('switch', main)
  const baseHead = await commit({ '.minimap/checks/e2e.yaml': 'remote: CI / E2E\nrequired: true\n' }, 'Remote')
  const [, remote] = await ask(baseHead, { baseHead })
  expect(remote).toEqual({
    ...{ name: 'e2e', title: 'e2e', required: true, remote: 'CI / E2E', state: 'unavailable' },
    does: { kind: 'remote', value: 'CI / E2E' }
  })
})

it('ein Dokument wartet ohne Start und ohne Freigabe auf den Menschen, bei jedem Commit von Neuem', async () => {
  const { commit, ran, ask, granted, root, source } = await setup()
  granted.now = false
  const files = { 'FERTIG.md': '# Fertig\n', '.minimap/checks/fertig.yaml': 'document: FERTIG.md\nrequired: true\n' }
  const first = await commit(files, 'Dokument')
  const target = { baseHead: first }
  const one = async (head: string) => (await ask(head, target)).find(({ name }) => name === 'fertig')
  const waits = { name: 'fertig', title: 'fertig', required: true, manual: true, state: 'held' }
  const does = { kind: 'document', value: 'FERTIG.md' }
  expect(await one(first)).toEqual({ ...waits, does })
  const read = await readCommittedChecks(source, root, first)
  const found = 'checks' in read && read.checks.find(({ check }) => check.name === 'fertig')
  const version = found ? shortVersion(found.definition.version) : ''
  ran(first, { check: 'fertig', version, state: 'failed' })
  expect(await one(first)).toMatchObject({ state: 'failed', commit: first })
  ran(first, { check: 'fertig', version })
  expect(await one(first)).toMatchObject({ state: 'passed', commit: first })
  expect(await one(await commit({ 'neu.txt': 'neu' }, 'Weiter'))).toEqual({ ...waits, does })
})

it('eine offene Gruppe steht an jedem Pull Request: aus dem Ziel-Branch, oder neu im Ordner des Projekts', async () => {
  const { commit, ask, folder, git, main, root } = await setup()
  const KRITERIEN = '.minimap/checks/kriterien.yaml'
  const group = { name: 'kriterien', title: 'Kriterien', required: true, open: true, state: 'empty' }
  const text = 'title: Kriterien\nchecks: []\nrequired: true\n'
  const head = await commit({ 'a.txt': 'eins' }, 'eins')
  const groups = async (over = {}) => (await ask(head, over)).filter((row) => row.open)
  expect(await groups()).toEqual([])
  // Noch in keinem Commit: Sie gilt auf diesem Rechner sofort.
  await folder.makeFolder(root, entryPath('.minimap', 'checks'), { parents: true })
  expect(await folder.createExclusive(root, entryPath(KRITERIEN), text)).toHaveProperty('version')
  expect(await groups()).toEqual([group])

  await git('switch', main)
  const baseHead = await commit({ [KRITERIEN]: text.replace('Kriterien', 'Abnahme') }, 'Gruppe')
  expect(await groups({ baseHead })).toEqual([{ ...group, title: 'Abnahme' }])
  // Was ein Pull Request an ihr ändert, zählt nicht.
  await git('switch', 'feature')
  const eased = await commit({ [KRITERIEN]: text.replace('true', 'false') }, 'Pflicht weg')
  expect((await ask(eased, { baseHead })).filter((row) => row.open)).toMatchObject([{ required: true }])
})
