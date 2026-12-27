/**
 * Ein gemergter Pull Request bleibt gemergt, auch wenn seine Kopplung gelöst wird: Was Minimap nur aus dem Abgleich
 * weiß, steht danach in der Akte (native-pull-requests/31). Mit echten Dateien.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { absolutePath } from '@src/shared/brands'
import type { PrAction, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { newRecord } from '@src/main/pull-requests/records'
import { azure, base, github, head, id, setup } from './unsavable.testutil'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-loesen-')))
})
afterEach(async () => {
  vi.restoreAllMocks()
  await rm(folder, { recursive: true, force: true })
})

const mergedAt = '2026-12-20T08:00:00.000Z'
const draft = { contextId: 'work', title: 'CSV', description: '', branch: 'feature/csv', base: 'main', tickets: [] }
const headIn = (text: string) => parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!) as Record<string, unknown>
type App = Awaited<ReturnType<typeof setup>>

/** Die Schritte, die nur an einem offenen Pull Request gehen. */
const steps: PrAction[] = [
  { kind: 'approve', id, head, base },
  { kind: 'stage', id, stage: 'refinement' },
  { kind: 'edit', id, title: 'Neu', description: '', tickets: [] },
  { kind: 'assign', id, contextId: null },
  { kind: 'dependencies', id, request: { op: 'blockers', refs: ['#1'] } }
]

describe.each([github, azure])('Lösen: $kind', (platform) => {
  const block =
    platform.kind === 'github'
      ? `github: {number: 42, url: "${github.url}", state: open}`
      : 'azure_devops: {repository: nordlicht/App/app, number: 12, state: open, draft: false, head_sha: null}'
  const root = () => absolutePath(folder)

  async function list(app: App): Promise<PrSnapshot> {
    const listed = await app.service.list(root())
    if ('reason' in listed) throw Error(listed.reason)
    return listed.value
  }
  const change = async (app: App, action: PrAction) => app.service.change(root(), (await list(app)).revision, action)
  const shown = async (app: App) => (await list(app)).items.find((item) => item.id === id)

  /** Die gekoppelte Akte in einem frischen Profil; `remote`: was der Abgleich dazu nennt, ohne Angabe gab es keinen. */
  async function coupled(remote?: Partial<PullRequest>, fields = block) {
    const app = await setup('eigen: 1', {}, root())
    const version = platform.kind === 'github' ? 3 : 4
    const text = `---\nschema_version: ${version}\nid: ${id}\ntitle: CSV\nbranch: feature/csv\n${fields}\n---\n# CSV\n`
    await app.write(text)
    if (!remote) return app
    const row: PullRequest = { ...newRecord('fern', draft), local: false, platform, ...remote }
    app.sync.mockResolvedValue({ value: { items: [row], login: 'Kim' } })
    expect(await app.service.sync(root(), new AbortController().signal)).toHaveProperty('value')
    // Als hätte der Abgleich den Merge nicht nachgetragen: bei GitHub immer so, sonst nach einem Fehler beim Schreiben.
    await app.write(text)
    return app
  }
  const { repository, number } = platform
  const unpair: PrAction = { kind: 'remote', id, request: { op: 'unpair', repository, number } }

  /** Nach einem Neustart auf einem anderen Rechner: dieselbe Datei, ein leeres Profil. */
  const reloaded = () => setup('', {}, root())

  it('trägt den Merge aus dem Abgleich ein; danach geht kein Schritt mehr, auch nicht neu geladen', async () => {
    const app = await coupled({ merged: true, closed: true })
    const calls = app.sync.mock.calls.length
    expect(await change(app, unpair)).toHaveProperty('value')
    expect(app.sync.mock.calls).toHaveLength(calls)
    expect(headIn((await app.now())!)).toHaveProperty('local_merged_at', expect.any(String))
    const text = await app.now()
    for (const at of [app, await reloaded()]) {
      expect(await shown(at)).toMatchObject({ platform: null, merged: true, closed: true })
      for (const step of steps) expect(await change(at, step), step.kind).toEqual({ reason: 'blocked' })
    }
    expect(await app.now()).toBe(text)
  })

  it('nimmt die Zeit des Merges, wo eine bekannt ist', async () => {
    const app = await coupled({ merged: true, closed: true, mergedAt })
    expect(await change(app, unpair)).toHaveProperty('value')
    expect(headIn((await app.now())!)['local_merged_at']).toBe(mergedAt)
  })

  it('behält auch den Merge, der nur im Block der Akte steht, mit seiner Zeit', async () => {
    const app = await coupled(undefined, block.replace('state: open', `state: merged, merged_at: "${mergedAt}"`))
    expect(await change(app, unpair)).toHaveProperty('value')
    expect(headIn((await app.now())!)['local_merged_at']).toBe(mergedAt)
    expect(await shown(await reloaded())).toMatchObject({ platform: null, merged: true, closed: true })
  })

  it.each([
    ['offen laut Abgleich', {}],
    ['ohne Abgleich', undefined]
  ])('behauptet keinen Merge: %s', async (_, remote) => {
    const app = await coupled(remote)
    expect(await change(app, unpair)).toHaveProperty('value')
    expect(await app.now()).not.toContain('local_merged_at')
    expect(await shown(app)).toMatchObject({ platform: null, merged: false, closed: false })
    expect(await change(app, { kind: 'stage', id, stage: 'refinement' })).toHaveProperty('value')
  })

  it('bleibt gekoppelt und gemergt, wenn das Schreiben scheitert', async () => {
    const app = await coupled({ merged: true, closed: true })
    const text = await app.now()
    vi.spyOn(environmentFiles, 'writeText').mockResolvedValue({ reason: 'failed' })
    expect(await change(app, unpair)).toEqual({ reason: 'unavailable' })
    expect(await app.now()).toBe(text)
    expect(await shown(app)).toMatchObject({ platform: { number }, merged: true, closed: true })
  })
})
