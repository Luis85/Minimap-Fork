import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { describe, it, expect, vi } from 'vitest'
import { absolutePath, childEntry, ROOT_ENTRY } from '@src/shared/brands'
import type { PrAction, PrInspection, PrResult, PullRequest } from '@src/shared/pull-requests'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createPullRequests } from '@src/main/pull-requests'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { parseRecord } from '@src/shared/pull-request-record'
import { createWorkContexts } from '@src/main/work-contexts'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { expectQuick } from '@tests/unit/shared/costly-yaml.testutil'

const root = absolutePath('/test')
const id = 'pr-csv'
const head = 'a'.repeat(40)
const base = 'b'.repeat(40)
const draft = {
  contextId: 'work',
  title: 'CSV',
  description: 'Export',
  branch: 'feature/csv',
  base: 'main',
  tickets: []
}
const info: PrInspection = { head, base, dirty: false, diff: 'Änderung', commits: ['a'], checks: [], comments: [] }
const approve = { kind: 'approve', head, base, id } as const
const merge = { kind: 'merge', head, base, id } as const
const github = {
  repository: 'user/repo',
  number: 42,
  url: 'https://github.com/user/repo/pull/42',
  draft: false,
  author: 'ann',
  labels: [],
  head
}
const pair = { kind: 'remote', id, request: { op: 'pair', ...github, base } } as const
function value<T>(reply: PrResult<T>) {
  if ('reason' in reply) throw Error(reply.reason)
  return reply.value
}

function setup(overrides: Partial<PullRequest> = {}) {
  const pr = { ...newRecord(id, draft), ...overrides }
  const files = memoryFiles({ ['.minimap/pull-requests/' + id + '.md']: writeRecord(pr) })
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: 'worktree /test\nHEAD ' + head + '\nbranch refs/heads/feature/csv\n\n'
  })
  git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'key', busy: false }] })
  const dispose = vi.fn()
  git.nativeFolders.claimWriter = async () => ({ value: { dispose } })
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  workContexts.projectId = async () => ({ value: 'project' })
  const { appData } = memoryAppData()
  const remote: PullRequestGit = {
    inspect: async () => ({ value: { ...info } }),
    sync: async () => ({ value: { login: 'ann', items: [{ ...pr, github, id: 'foreign', local: false }] } }),
    watched: async () => ({ reason: 'unavailable' }),
    claims: async () => ({ reason: 'unavailable' }),
    fastlane: async () => ({ value: true }),
    interact: async (_root, item, req) => ({ value: { ...item, github: req.op === 'unpair' ? null : github } }),
    run: async (_root, item, action) => ({ value: action.kind === 'publish' ? { ...item, github } : item })
  }
  const parts = {
    git,
    files,
    workContexts,
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    ports: { pullRequestGit: remote }
  }
  const service = createPullRequests(parts)
  const change = async (action: PrAction) => service.change(root, value(await service.list(root)).revision, action)
  const perform = async (action: PrAction) => value(await change(action)).items[0]!
  return { pr, parts, remote, git, dispose, service, change, perform }
}

describe('PR-Aktionen an der Projektgrenze', () => {
  it('schreibt keine Akte, die sich danach nicht mehr läse, und lässt die alte stehen', async () => {
    const refs = Array.from({ length: 200 }, (_, index) => `${index}-${'x'.repeat(250)}`)
    const { parts, service } = setup()
    for (const ref of refs) {
      const other = newRecord(ref, { ...draft, title: ref, branch: ref })
      await parts.files.writeText(
        root,
        childEntry(ROOT_ENTRY, '.minimap', 'pull-requests', `${ref}.md`),
        writeRecord(other),
        'absent'
      )
    }
    const revision = value(await service.list(root)).revision
    const request = { op: 'blockers', refs } as const
    expect(await service.change(root, revision, { kind: 'dependencies', id, request })).toEqual({ reason: 'invalid' })
    const { items, invalid } = value(await service.list(root))
    expect(items.find((item) => item.id === id)).toMatchObject({ title: 'CSV', blockers: [] })
    expect(invalid).toBe(0)
  })
  // `stringify` rückte je Ebene ein (19 Sekunden bei 56.837 Zeichen) und warf ab rund 1.100 Ebenen.
  it.each([
    ['tief', '{a: '.repeat(2500) + '}'.repeat(2500)],
    ['viele Werte in der Tiefe', `${'{a: '.repeat(900)}[${'1,'.repeat(26_000)}]${'}'.repeat(900)}`]
  ])(
    'ändert eine Akte mit teuren fremden Feldern nicht und hält nicht auf (KIT-25): %s',
    async (_, value) => {
      const { pr, parts, change } = setup()
      const path = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests', `${id}.md`)
      const source = writeRecord(pr).replace('schema_version: 3', `schema_version: 3\nx: ${value}`)
      await parts.files.update(root, path, () => source)
      await expectQuick(
        () => expect(parseRecord(source)).toBeDefined(),
        async () =>
          expect(await change({ kind: 'dependencies', id, request: { op: 'blockers', refs: ['b'] } })).toEqual({
            reason: 'invalid'
          })
      )
      const after = await parts.files.readText(root, path)
      expect('text' in after && after.text === source).toBe(true)
    },
    120_000
  )
  it('merkt nur die bestätigten Ticketpfade, unabhängig von späterer Erweiterung und Neustart', async () => {
    const a = 'planung/export/issues/01-csv.md'
    const b = 'planung/export/issues/02-neu.md'
    const { parts, change, perform } = setup({ tickets: [a] })
    expect((await perform({ kind: 'schedule', id, tickets: [a] })).scheduledTickets).toEqual([a])
    expect(await change({ kind: 'schedule', id, tickets: [b] })).toEqual({ reason: 'invalid' })
    await perform({ kind: 'edit', id, title: 'Export', description: 'Neu', tickets: [a, b] })
    const reopened = value(await createPullRequests(parts).list(root)).items[0]!
    expect(reopened.tickets).toEqual([a, b])
    expect(reopened.scheduledTickets).toEqual([a])
    expect((await perform({ kind: 'schedule', id, tickets: [] })).scheduledTickets).toEqual([])
    expect((await perform({ kind: 'schedule', id, tickets: [b] })).scheduledTickets).toEqual([b])
    expect((await perform({ kind: 'assign', id, contextId: null })).scheduledTickets).toEqual([])
  })
  it('bewahrt Entwurf, Verlauf und ausgewählte Tickets getrennt von einer neuen Stufe', async () => {
    const { perform, change } = setup()
    const tickets = ['.scratch/example/issues/01-csv.md']
    expect((await perform({ kind: 'edit', id, title: 'Umbenannt', description: 'Neu', tickets })).tickets).toEqual(
      tickets
    )
    expect((await perform({ kind: 'stage', id, stage: 'design' })).stage).toBe('design')
    expect((await perform({ kind: 'assign', id, contextId: null })).assignments?.[0]).toMatchObject({
      from: 'work',
      to: null
    })
    expect(await change({ kind: 'assign', id, contextId: 'missing' })).toEqual({ reason: 'missing' })
    expect((await perform({ kind: 'link-session', id, session: 'chat' })).sessions).toEqual(['chat'])
    expect((await perform({ kind: 'link-session', id, session: 'chat' })).sessions).toEqual(['chat'])
  })
  it('bindet Diskussion, Antworten und Freigabe an den Stand und trennt sie vom Merge', async () => {
    const { perform, change, dispose, parts } = setup()
    expect(await change(merge)).toEqual({ reason: 'unapproved' })
    await perform({ kind: 'note', id, head, base, excerpt: 'Zeile', text: 'Falsch' })
    expect(await change(approve)).toEqual({ reason: 'blocked' })
    expect((await perform({ kind: 'reply', id, index: 0, text: 'Behoben' })).notes[0]?.replies?.[0]?.text).toBe(
      'Behoben'
    )
    expect(await change({ kind: 'reply', id, index: 1, text: 'Antwort' })).toEqual({ reason: 'invalid' })
    await perform({ kind: 'resolve', id, index: 0 })
    expect((await perform(approve)).approval).toBe(head + ':' + base)
    expect(await change({ ...merge, head: 'neu' })).toEqual({ reason: 'unapproved' })
    expect((await perform(merge)).merged).toBe(true)
    expect(dispose).toHaveBeenCalledOnce()
    expect(value(await createPullRequests(parts).list(root)).items[0]?.merged).toBe(true)
    expect(await change(merge)).toEqual({ reason: 'blocked' })
  })
  it('verweigert alte, schmutzige, nicht lesbare und extern blockierte Stände', async () => {
    const { change, remote } = setup()
    expect(await change({ ...approve, base: 'neu' })).toEqual({ reason: 'stale' })
    expect(await change({ ...approve, head: 'neu' })).toEqual({ reason: 'stale' })
    remote.inspect = async () => ({ value: { ...info, dirty: true } })
    expect(await change(approve)).toEqual({ reason: 'dirty' })
    remote.inspect = async () => ({ reason: 'offline' })
    expect(await change(approve)).toEqual({ reason: 'offline' })
    expect(await setup({ blockers: ['#9'] }).change(approve)).toEqual({ reason: 'blocked' })
    expect(await setup({ tickets: ['.scratch/x/issues/99-x.md'] }).change(approve)).toEqual({ reason: 'blocked' })
  })
  it('gibt die Reservierung auch bei Abbruch der Veröffentlichung frei', async () => {
    const { git, perform, change, dispose, remote } = setup()
    await perform({ ...merge, kind: 'push' })
    expect(dispose).toHaveBeenCalledOnce()
    remote.run = async () => ({ reason: 'offline' })
    expect(await change({ ...merge, kind: 'publish' })).toEqual({ reason: 'offline' })
    expect(dispose).toHaveBeenCalledTimes(2)
    git.nativeFolders.claimWriter = async () => ({ reason: 'busy' })
    expect(await change({ ...merge, kind: 'push' })).toEqual({ reason: 'busy' })
  })
  it('zeigt Fastlane sofort nach dem Setzen, auch nach einem Neustart, und nimmt danach den Stand von GitHub (workflows/87)', async () => {
    const { pr, perform, change, remote, parts } = setup({ github })
    expect((await perform({ kind: 'fastlane', id, on: true })).github?.labels).toEqual(['fastlane'])
    expect(value(await createPullRequests(parts).list(root)).items[0]?.github?.labels).toEqual(['fastlane'])
    expect((await perform({ kind: 'sync' })).github?.labels).toEqual([])
    // Der gelesene Stand ist neuer als der Datensatz und bleibt, bis auf das Label.
    const read = { ...github, labels: ['ui'], draft: true }
    remote.sync = async () => ({
      value: { login: 'ann', items: [{ ...pr, github: read, id: 'foreign', local: false }] }
    })
    await perform({ kind: 'sync' })
    expect((await perform({ kind: 'fastlane', id, on: true })).github).toEqual({ ...read, labels: ['ui', 'fastlane'] })
    remote.fastlane = async () => ({ reason: 'signed-out' })
    expect(await change({ kind: 'fastlane', id, on: true })).toEqual({ reason: 'signed-out' })
  })
  it.each(['closed', 'merged'] as const)(
    'lehnt Fastlane über Eintrag und Nummer ab: %s (workflows/90)',
    async (field) => {
      const { pr, service, change, remote } = setup({ github })
      const item = { ...pr, github, id: 'foreign', local: false, [field]: true }
      remote.sync = async () => ({ value: { login: 'ann', items: [item] } })
      remote.fastlane = vi.fn<PullRequestGit['fastlane']>(async () => ({ value: true }))
      await change({ kind: 'sync' })
      const target = { repository: 'User/repo', number: 42, on: true }
      expect(await change({ kind: 'fastlane', id, on: true })).toEqual({ reason: 'blocked' })
      expect(await service.setFastlane(root, target)).toEqual({ reason: 'blocked' })
      expect(remote.fastlane).not.toHaveBeenCalled()
      expect(await service.setFastlane(root, { ...target, number: 7 })).toEqual({ value: null })
    }
  )
  it('setzt Fastlane über die Nummer, ohne die Datensätze aller Worktrees zu lesen (workflows/90)', async () => {
    const { pr, service, change, remote, git } = setup({ github })
    const read = { ...github, labels: ['ui'] }
    remote.sync = async () => ({
      value: { login: 'ann', items: [{ ...pr, github: read, id: 'foreign', local: false }] }
    })
    await change({ kind: 'sync' })
    const listed = vi.spyOn(git.workflow, 'listWorktrees')
    const target = { repository: 'User/repo', number: 42, on: true }
    expect(await service.setFastlane(root, target)).toEqual({ value: null })
    expect(listed).not.toHaveBeenCalled()
    expect(value(await service.list(root)).items[0]?.github?.labels).toEqual(['ui', 'fastlane'])
  })
  it('verbindet und trennt GitHub unter Beibehaltung der lokalen ID und der Favoriten', async () => {
    const { perform, change, remote } = setup()
    const synced = value(await change({ kind: 'sync' }))
    expect(synced.items).toHaveLength(2)
    await perform({ kind: 'favorite', id: 'foreign' })
    const linked = value(await change(pair))
    expect(linked.items).toHaveLength(1)
    expect(linked.items[0]).toMatchObject({ id, github, favorite: true })
    expect(await change(approve)).toEqual({ reason: 'blocked' })
    // Ein lückenhafter Diff trägt keine Freigabe, auch wenn sonst alles grün ist.
    remote.inspect = async () => ({ value: { ...info, checksPassed: true, incomplete: true } })
    expect(await change(approve)).toEqual({ reason: 'blocked' })
    remote.inspect = async () => ({ value: { ...info, checksPassed: true } })
    expect((await perform(approve)).approval).toBeTruthy()
    const request = {
      op: 'comment',
      body: 'Test',
      reply: null,
      login: 'ann',
      head,
      number: 42,
      repository: github.repository
    } as const
    await perform({ kind: 'remote', id, request })
    expect((await perform({ kind: 'remote', id, request: { op: 'unpair', ...github } })).github).toBeNull()
    remote.interact = async () => ({ reason: 'offline' })
    expect(await change(pair)).toEqual({ reason: 'offline' })
  })
  it('behandelt eine externe Übernahme nur nach ausdrücklicher Bestätigung und erneuter Prüfung', async () => {
    const { remote, perform, change } = setup()
    const action = { kind: 'integrated', id, head, base } as const
    expect(await change({ ...action, head: base })).toEqual({ reason: 'stale' })
    remote.inspect = async () => ({ reason: 'missing' })
    expect(await change(action)).toEqual({ reason: 'missing' })
    remote.inspect = async () => ({ value: { ...info, dirty: true } })
    expect(await change(action)).toEqual({ reason: 'dirty' })
    remote.inspect = async () => ({ value: info })
    expect((await perform(action)).closed).toBe(true)
    expect(await change(action)).toEqual({ reason: 'blocked' })
  })
})
