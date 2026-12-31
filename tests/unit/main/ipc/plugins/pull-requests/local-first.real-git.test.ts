/**
 * Woher Titel, Beschreibung und Tickets eines Pull Requests kommen (remote-control/531), mit echtem Git: aus der
 * Arbeitskopie seines Branches, dann aus dem Branch auf dem Rechner, zuletzt vom Stand auf GitHub.
 */
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it as test, vi } from 'vitest'
import { pullRequestViews } from '@src/main/ipc/plugins/pull-requests/view'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { PullRequest } from '@src/shared/pull-requests'
import { exec, repo } from '../../../pull-requests/repo'

const [first, second] = ['01-a', '02-b'].map((name) => `.scratch/shop/issues/${name}.md`) as [string, string]
const ticket = (built: boolean) => `# 01: A\n\n**Status:** ${built ? 'resolved' : 'ready-for-agent'}\n`
const FAR = 'f'.repeat(40)
const platform = {
  ...{ kind: 'github' as const, number: 7, url: '', repository: 'org/shop', draft: true, head: FAR },
  ...{ labels: [], author: 'kim' }
}
const record = (title: string, tickets: string[]) =>
  writeRecord({
    ...newRecord('pr-a', {
      title,
      description: `Text ${title}`,
      branch: 'thema',
      base: 'main',
      tickets,
      contextId: ''
    }),
    contextId: null,
    platform
  })
const RECORD = '.minimap/pull-requests/pr-a.md'
const onGitHub = {
  ...newRecord('github-7', {
    title: 'Fern',
    description: '',
    branch: 'thema',
    base: 'main',
    tickets: [],
    contextId: ''
  }),
  ...{ description: 'Text Fern\n\n<!-- minimap-pr: pr-a -->', local: false, contextId: null },
  platform
} satisfies PullRequest

async function setup(folder: string) {
  const { root, parts } = await repo(folder)
  const git = async (cwd: string, ...args: string[]) => {
    const user = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid']
    return (await exec('git', [...user, ...args], { cwd, windowsHide: true })).stdout.trim()
  }
  async function write(cwd: string, contents: Record<string, string>) {
    for (const [path, text] of Object.entries(contents)) {
      await mkdir(dirname(join(cwd, path)), { recursive: true })
      await writeFile(join(cwd, path), text)
    }
  }
  /** Committet auf `thema`; danach liegt wieder `main` im Hauptordner. */
  async function onBranch(contents: Record<string, string>) {
    await git(root, 'switch', '-q', '-c', 'thema')
    await write(root, contents)
    await git(root, 'add', '-A')
    await git(root, 'commit', '-qm', 'thema')
    await git(root, 'switch', '-q', 'main')
  }
  const { pullRequestGit } = parts.ports
  const texts = pullRequestGit.texts!
  /** Auf GitHub ist nur das erste Ticket verknüpft und nichts gebaut. */
  const far: Record<string, string> = { [RECORD]: record('Fern', [first]), [first]: ticket(false) }
  Object.assign(pullRequestGit, {
    fetch: undefined,
    refresh: async () => ({ value: { items: [onGitHub], login: 'kim' } }),
    texts: (async (env, files) =>
      files.every(({ commit }) => commit === FAR)
        ? files.map(({ path }) => far[path])
        : texts(env, files)) satisfies PullRequestGit['texts'],
    // Die Einzelheiten kommen nie.
    inspect: vi.fn<PullRequestGit['inspect']>(() => new Promise(() => {}))
  })
  const core = { ...parts, boardConfig: { read: (_root: string, defaults: unknown) => ({ value: defaults }) } }
  const service = createPullRequests(parts)
  const { view } = pullRequestViews(core as never, service)
  /** Zeile und Seite; sie müssen dieselbe Zahl nennen. */
  async function shown() {
    const listed = await view.list({ root })
    if ('reason' in listed) throw Error(listed.reason)
    const [row, ...more] = listed.value.items
    expect(more).toEqual([])
    const read = await view.read({ root, id: row!.id, local: true, signal: new AbortController().signal })
    const content = await view.content({ root, id: row!.id })
    if ('reason' in read || 'reason' in content) throw Error('nicht gelesen')
    for (const { glance } of [read.value, content.value]) expect(glance.progress).toEqual(row!.progress)
    expect(content.value.view).toMatchObject({
      tickets: read.value.view.tickets,
      description: read.value.view.description
    })
    const { title, progress } = row!
    return { title, progress, description: read.value.view.description.split('\n')[0] }
  }
  /** Die Tickets der Seite und eines davon geöffnet. */
  async function opened(path: string) {
    const listed = await view.list({ root })
    const { id } = ('value' in listed && listed.value.items[0]) || { id: '' }
    const content = await view.content({ root, id })
    return {
      items: 'value' in content && content.value.view.tickets.items,
      read: await view.ticket({ root, id, path })
    }
  }
  return { root, git, write, onBranch, shown, opened, refresh: () => view.refresh({ root }) }
}

function it(name: string, work: (all: Awaited<ReturnType<typeof setup>>, folder: string) => Promise<void>): void {
  test(
    name,
    async () => {
      const folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-rechner-')))
      try {
        await work(await setup(folder), folder)
      } finally {
        await rm(folder, { recursive: true, force: true })
      }
    },
    60_000
  )
}

it('nimmt sie aus der Arbeitskopie, auch ohne Commit, und lässt sie stehen, wenn GitHub älteres nennt', async (all) => {
  const { root, git, write, onBranch, shown, refresh } = all
  await onBranch({ [RECORD]: record('Hier', [first, second]), [first]: ticket(false), [second]: ticket(false) })
  await git(root, 'switch', '-q', 'thema')
  const before = { title: 'Hier', description: 'Text Hier', progress: { built: 0, total: 2 } }
  expect(await shown()).toEqual(before)
  await refresh()
  expect(await shown()).toEqual(before)
  await write(root, { [second]: ticket(true) })
  expect(await shown()).toEqual({ ...before, progress: { built: 1, total: 2 } })
})

it('nimmt sie aus dem Branch auf dem Rechner, wenn ihn niemand ausgecheckt hat', async (all) => {
  const { onBranch, shown, refresh } = all
  await onBranch({ [RECORD]: record('Hier', [first, second]), [first]: ticket(true), [second]: ticket(false) })
  const here = { title: 'Hier', description: 'Text Hier', progress: { built: 1, total: 2 } }
  expect(await shown()).toEqual(here)
  await refresh()
  expect(await shown()).toEqual(here)
})

it('nimmt sie von GitHub, wenn der Branch nicht auf dem Rechner liegt, nie aus dem Hauptordner', async (all) => {
  const { root, write, shown, refresh } = all
  await write(root, { [first]: ticket(true) })
  await refresh()
  expect(await shown()).toMatchObject({ title: 'Fern', progress: { built: 0, total: 1 } })
})

it('liest ohne Akte auf dem Rechner den Stand der Tickets trotzdem aus der Arbeitskopie des Branches', async (all) => {
  const { root, git, onBranch, shown, refresh } = all
  await onBranch({ [first]: ticket(true) })
  await git(root, 'switch', '-q', 'thema')
  await refresh()
  expect(await shown()).toMatchObject({ title: 'Fern', progress: { built: 1, total: 1 } })
})

it('zählt alle verknüpften Tickets, auch wenn es mehr sind, als es liest', async ({ root, git, onBranch, shown }) => {
  const many = Array.from({ length: 130 }, (_, n) => `.scratch/shop/issues/${n + 1}-t.md`)
  await onBranch({
    [RECORD]: record('Viele', many),
    ...Object.fromEntries(many.map((path) => [path, ticket(true)]))
  })
  await git(root, 'switch', '-q', 'thema')
  expect((await shown()).progress).toEqual({ built: 100, total: 130 })
})

it('öffnet ein verknüpftes Ticket aus derselben Quelle, auch ohne Commit, und kein anderes', async (all) => {
  const { root, git, write, onBranch, opened } = all
  await onBranch({ [RECORD]: record('Hier', [first, second]), [first]: ticket(true) })
  const other = '.scratch/shop/issues/03-c.md'
  // Der Branch liegt nur im Verlauf: Gelesen wird seine Spitze, nicht der Hauptordner.
  await write(root, { [second]: ticket(true), [other]: ticket(true) })
  const committed = await opened(first)
  expect(committed.read).toMatchObject({ value: { title: 'A', markdown: ticket(true) } })
  expect(committed.items).toEqual([
    { name: 'shop/01 A', state: expect.any(String), path: first, built: true },
    { name: 'shop/02-b', path: second, missing: true }
  ])
  await rm(join(root, '.scratch'), { recursive: true })
  await git(root, 'switch', '-q', 'thema')
  await write(root, { [second]: ticket(false), [other]: ticket(true) })
  const here = await opened(second)
  expect(here.read).toMatchObject({ value: { markdown: ticket(false) } })
  expect(here.items).toMatchObject([{ built: true }, { path: second }])
  expect((await opened(other)).read).toEqual({ reason: 'missing' })
})
