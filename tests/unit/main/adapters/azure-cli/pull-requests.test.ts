/** Pull Requests über `az` (azure-devops/06): Argumente je Vorgang und die Antworten nach der Dokumentation. */
import { mkdtempSync, readFileSync, realpathSync, rmSync, existsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { azureCliOn } from '@src/main/adapters/azure-cli'

const system = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
const standIn = join(import.meta.dirname, '../../../../fakes/azure-cli.mjs')
const connection = { organization: 'nordlicht', project: 'Übersicht Süd' }
const signal = new AbortController().signal
vi.setConfig({ testTimeout: 60_000, hookTimeout: 30_000 })

let home: string
beforeEach(() => {
  home = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-az-pr-')))
})
afterEach(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))
function client(answers: Record<string, unknown>) {
  const outputs = Object.entries(answers).map(([name, answer]) => [name, { stdout: JSON.stringify(answer) }])
  writeFileSync(join(home, 'az.json'), JSON.stringify(Object.fromEntries(outputs)))
  return azureCliOn(system, {
    home,
    bodyFolder: join(home, 'bodys'),
    program: () => ({ file: process.execPath, before: [standIn] })
  })
}
const calls = (): string[][] => {
  const file = join(home, 'calls.jsonl')
  if (!existsSync(file)) return []
  const lines = readFileSync(file, 'utf8').trim().split('\n')
  return lines.map((line) => (JSON.parse(line) as { args: string[] }).args)
}
const answer = {
  pullRequestId: 12,
  title: 'CSV',
  description: 'x'.repeat(4000),
  status: 'active',
  isDraft: true,
  sourceRefName: 'refs/heads/feature/csv',
  targetRefName: 'refs/heads/main',
  lastMergeSourceCommit: { commitId: 'a', url: '…' },
  lastMergeTargetCommit: { commitId: 'b' },
  createdBy: { id: 'k', displayName: 'Kim', uniqueName: 'kim@example.invalid' },
  reviewers: [{ id: 'r', vote: -5, displayName: 'Rae' }],
  labels: [
    { name: 'stage:design', active: true },
    { name: 'alt', active: false }
  ],
  repository: { name: 'app', project: { name: 'Übersicht Süd' } }
}
const shown = {
  number: 12,
  title: 'CSV',
  description: answer.description,
  status: 'active',
  draft: true,
  source: 'refs/heads/feature/csv',
  target: 'refs/heads/main',
  head: 'a',
  mergedInto: 'b',
  author: { id: 'k', name: 'Kim' },
  reviewers: [{ id: 'r', vote: -5 }],
  labels: ['stage:design'],
  repository: 'app',
  project: 'Übersicht Süd'
}
const end = ['--detect', 'false', '--output', 'json']

it('liest eine Seite und einen einzelnen PR mit voller Beschreibung', async () => {
  const page = { status: 'completed', skip: 100 } as const
  expect(await client({ repos: [answer] }).pullRequests(connection, 'app', page, signal)).toEqual({ value: [shown] })
  expect(await client({ repos: answer }).pullRequest(connection, 12, signal)).toEqual({ value: shown })
  expect(calls()).toEqual([
    [
      ...['repos', 'pr', 'list', '--org=https://dev.azure.com/nordlicht', '--project=Übersicht Süd'],
      ...['--repository=app', '--detect', 'false', '--status=completed', '--top=100', '--skip=100', '--output', 'json']
    ],
    ['repos', 'pr', 'show', '--org=https://dev.azure.com/nordlicht', '--id=12', ...end]
  ])
})
it('liest Threads ohne Meldungen des Systems und ohne Gelöschtes', async () => {
  const text = (content: string, more = {}) => ({
    content,
    commentType: 'text',
    author: { displayName: 'Kim' },
    ...more
  })
  const value = [
    { status: 'active', comments: [text('Bitte prüfen'), text('weg', { isDeleted: true })] },
    { status: 'fixed', comments: [text('Fertig')] },
    { comments: [text('Kim hat abgestimmt', { commentType: 'system' })] },
    { status: 'active', isDeleted: true, comments: [text('gelöscht')] }
  ]
  const azure = client({ pullRequestThreads: { value } })
  expect(await azure.pullRequestThreads(connection, 'app', 12, signal)).toEqual({
    value: [
      { open: true, comments: [{ author: 'Kim', text: 'Bitte prüfen' }] },
      { open: false, comments: [{ author: 'Kim', text: 'Fertig' }] }
    ]
  })
  expect(calls()[0]).toEqual([
    ...['devops', 'invoke', '--org=https://dev.azure.com/nordlicht', '--area=git', '--resource=pullRequestThreads'],
    ...['--route-parameters', 'project=Übersicht Süd', 'repositoryId=app', 'pullRequestId=12', '--api-version=7.1'],
    ...end
  ])
})
it('nimmt die Spitze genau des genannten Branches', async () => {
  const refs = [
    { name: 'refs/heads/main-alt', objectId: 'a' },
    { name: 'refs/heads/main', objectId: 'b' }
  ]
  expect(await client({ repos: refs }).branchTip(connection, 'app', 'main', signal)).toEqual({ value: 'b' })
  expect(await client({ repos: [] }).branchTip(connection, 'app', 'main', signal)).toEqual({ value: null })
  expect(calls()[0]).toContain('--filter=heads/main')
})
it('liest das Konto ohne Mailadresse', async () => {
  const authenticatedUser = {
    id: 'k',
    providerDisplayName: 'Kim',
    properties: { Account: { $value: 'k@example.invalid' } }
  }
  expect(await client({ ConnectionData: { authenticatedUser } }).account(connection, signal)).toEqual({
    value: { id: 'k', name: 'Kim' }
  })
})
it('ruft mit einem ungültigen Namen von Repository oder Branch nichts auf', async () => {
  const azure = client({ repos: [], pullRequestThreads: { value: [] } })
  const refused = { reason: 'unavailable' }
  for (const name of ['@geheim.txt', 'a/b', 'a\nb', '', ' app']) {
    expect(await azure.pullRequests(connection, name, { status: 'active', skip: 0 }, signal)).toEqual(refused)
    expect(await azure.pullRequestThreads(connection, name, 1, signal)).toEqual(refused)
    expect(await azure.branchTip(connection, name, 'main', signal)).toEqual(refused)
  }
  expect(await azure.branchTip(connection, 'app', '../main', signal)).toEqual(refused)
  expect(calls()).toEqual([])
})
