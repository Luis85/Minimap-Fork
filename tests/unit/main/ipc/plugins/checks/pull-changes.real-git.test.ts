/**
 * Ein Check eines Pull Requests vom Handy aus (checks/21), mit echtem Git und echten Dateien: Jede Änderung ist ein Commit
 * nur mit dieser Datei, und hinaus geht nur, was dazugehört. Der Git-Server ist ein Ordner nebenan.
 */
import { chmod, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { filePublish } from '@src/main/adapters/git-cli/publish-file'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { pathPlatform } from '@src/main/adapters/platform'
import { spawnGit } from '@src/main/adapters/platform/git-launch'
import { checkFiles, pullReading } from '@src/main/checks'
import { gitWorkflow } from '@src/main/git'
import { pullCheckChange } from '@src/main/ipc/plugins/checks/pull-changes'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { absolutePath } from '@src/shared/brands'
import type { CheckFields, PullCheckChange } from '@src/shared/pr-checks'
import { realGitRepo } from '../../../git/real-git'

vi.setConfig({ testTimeout: 60_000 })

const PULL = 'pr-export-1'
const OWN = `.minimap/pull-requests/${PULL}/checks`
const URL = 'https://example.invalid/buchungen.git'
const fields: CheckFields = {
  ...{ title: 'Export ansehen', labels: ['csv'], required: true },
  does: { kind: 'confirm', value: 'Stimmen die Umlaute?' }
}

async function setup() {
  const { repo, cli, git, env } = await realGitRepo()
  const root = absolutePath(repo)
  const hub = join(repo, '..', 'hub.git').replaceAll('\\', '/')
  const put = async (path: string, text: string) => {
    await mkdir(join(repo, path, '..'), { recursive: true })
    await writeFile(join(repo, path), text)
  }
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  await rm(join(repo, '.git', 'hooks'), { recursive: true, force: true })
  const draft = { title: 'Export', description: '', branch: 'export', base: 'main', tickets: [], contextId: 'a' }
  const text = writeRecord(newRecord(PULL, draft))
  const record = (closed: boolean) =>
    put(
      `.minimap/pull-requests/${PULL}.md`,
      closed
        ? text.replace(/^local_merged_at:.*\n/m, '').replace('---\n', '---\nlocal_merged_at: 2026-01-01T00:00:00Z\n')
        : text
    )
  await put('README.md', 'Anfang\n')
  await git('add', '.')
  await git('commit', '-qm', 'Anfang')
  await git('switch', '-qc', 'export')
  await record(false)
  await put('.minimap/checks/lint.yaml', 'title: Lint\ncommand: npm run lint\n')
  await git('add', '.')
  await git('commit', '-qm', 'Akte')
  await git('init', '-q', '--bare', hub)
  await git('push', '-q', hub, 'export')
  await git('remote', 'add', 'origin', URL)
  const net = { up: true }
  const publish = filePublish({
    runGit: async (given, options) => {
      const args = [...given]
      const at = args.indexOf(URL)
      if (at > 0 && (args.includes('push') || args.includes('ls-remote'))) {
        if (!net.up) return { exitCode: 128, stdout: '', stderr: '' }
        // Das Protokoll `file` sperrt Minimap; hier steht es für den Git-Server.
        return spawnGit(
          'git',
          [...args.slice(0, 1), '-c', 'protocol.file.allow=always', ...args.slice(1)].map((one) =>
            one === URL ? hub : one
          ),
          {
            ...options,
            env
          }
        )
      }
      return spawnGit('git', args, { ...options, env })
    }
  })
  const workflow = gitWorkflow(cli, { files: nodeGitFiles, platform: pathPlatform })
  const change = pullCheckChange({
    ...{ files: environmentFiles, git: publish, foldersOf: () => [root] },
    pulls: pullReading(workflow, pathPlatform)
  })
  const order = (what: PullCheckChange, pull = PULL) => change({ environment: root, pull, change: what })
  const revisionOf = async (name: string) => {
    const read = await checkFiles(environmentFiles).source({ environment: root, name, pull: PULL })
    return 'value' in read ? read.value.revision : ''
  }
  const remote = async () => (await git('ls-remote', hub, 'refs/heads/export')).slice(0, 40)
  const head = async () => (await git('rev-parse', 'HEAD')).trim()
  const last = async () => (await git('show', '--name-status', '--format=%s', 'HEAD')).trim().split(/\n+/)
  return { ...{ repo, git, put, record, net, order, revisionOf, remote, head, last } }
}

it('anlegen, ändern und löschen ist je ein gepushter Commit nur mit dieser Datei', async () => {
  const { git, put, order, revisionOf, remote, head, last } = await setup()
  // Was jemand daneben vormerkte und änderte, bleibt liegen.
  await put('README.md', 'Halb fertig\n')
  await put('neu.txt', 'x\n')
  await git('add', 'README.md')
  const beside = await git('status', '--porcelain')

  expect(await order({ kind: 'add', fields })).toEqual({ value: { pushed: true } })
  expect(await last()).toEqual(['Check export-ansehen hinzugefügt', `A\t${OWN}/export-ansehen.yaml`])
  expect(await remote()).toBe(await head())

  const revision = await revisionOf('export-ansehen')
  const eased = { ...fields, required: false }
  expect(await order({ kind: 'edit', name: 'export-ansehen', revision, fields: eased })).toEqual({
    value: { pushed: true }
  })
  expect(await last()).toEqual(['Check export-ansehen geändert', `M\t${OWN}/export-ansehen.yaml`])
  // Der alte Stand gilt nicht mehr.
  expect(await order({ kind: 'remove', name: 'export-ansehen', revision })).toEqual({ reason: 'changed' })

  const now = await revisionOf('export-ansehen')
  expect(await order({ kind: 'remove', name: 'export-ansehen', revision: now })).toEqual({ value: { pushed: true } })
  expect(await last()).toEqual(['Check export-ansehen gelöscht', `D\t${OWN}/export-ansehen.yaml`])
  expect(await remote()).toBe(await head())
  expect(await git('status', '--porcelain')).toBe(beside)
})

it('ohne Netz bleibt der Commit hier, und der nächste nimmt ihn mit', async () => {
  const { net, order, remote, head } = await setup()
  const before = await remote()
  net.up = false
  expect(await order({ kind: 'add', fields })).toEqual({ value: { pushed: false } })
  expect(await remote()).toBe(before)
  net.up = true
  expect(await order({ kind: 'add', fields: { ...fields, title: 'Zweiter' } })).toEqual({ value: { pushed: true } })
  expect(await remote()).toBe(await head())
})

it('fremde Commits, die noch niemand pushte, gehen nicht nebenbei hinaus', async () => {
  const { git, put, order, remote } = await setup()
  const before = await remote()
  await put('README.md', 'Vom Agenten\n')
  await git('commit', '-qam', 'Vom Agenten')
  expect(await order({ kind: 'add', fields })).toEqual({ value: { pushed: false } })
  expect(await remote()).toBe(before)
})

it('nennt, warum nichts geschah, und schreibt dann auch nichts', async () => {
  const { repo, git, record, order, head } = await setup()
  const before = await head()
  const lint: CheckFields = { ...fields, title: 'Lint' }
  expect(await order({ kind: 'add', fields: lint })).toEqual({ reason: 'exists' })
  const two: CheckFields = { ...fields, does: { kind: 'command', value: 'npm test\nrm -rf x' } }
  expect(await order({ kind: 'add', fields: two })).toEqual({ reason: 'invalid' })
  expect(await order({ kind: 'remove', name: 'lint', revision: 'x' })).toEqual({ reason: 'gone' })
  const missing = { ...fields, does: { kind: 'document', value: 'docs/fehlt.md' } } as const
  expect(await order({ kind: 'add', fields: missing })).toEqual({ reason: 'no-document' })
  expect(await order({ kind: 'add', fields }, 'pr-fremd')).toEqual({ reason: 'no-branch' })

  await record(true)
  expect(await order({ kind: 'add', fields })).toEqual({ reason: 'pull-closed' })
  await record(false)

  await mkdir(join(repo, '.git', 'hooks'))
  await writeFile(join(repo, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\nexit 0\n')
  await chmod(join(repo, '.git', 'hooks', 'pre-commit'), 0o755)
  expect(await order({ kind: 'add', fields })).toEqual({ reason: 'terminal' })
  expect(await head()).toBe(before)
  expect(await git('status', '--porcelain')).toBe('')
})

it('in eine offene Gruppe kommt er auch, wenn der Branch sie noch nicht kennt, und bleibt beim Ändern darin', async () => {
  const { repo, order, revisionOf } = await setup()
  expect(await order({ kind: 'add', fields: { ...fields, group: 'kriterien' } })).toEqual({ value: { pushed: true } })
  const text = () => readFile(join(repo, OWN, 'export-ansehen.yaml'), 'utf8')
  expect(await text()).toContain('group: kriterien')
  const edit = { kind: 'edit', name: 'export-ansehen', revision: await revisionOf('export-ansehen') } as const
  expect(await order({ ...edit, fields: { ...fields, title: 'Umlaute' } })).toEqual({ value: { pushed: true } })
  expect(await text()).toMatch(/title: Umlaute[^]*group: kriterien/)
})
