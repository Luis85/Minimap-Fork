/** „PR erstellen“ in einem Chat (remote-control/212): welcher Chat es darf, was er zeigt, und dass nur einer entsteht. */
import { noContent, noPast } from '@tests/fakes/pull-views'
import { describe, expect, it, vi } from 'vitest'
import type { WorkPublish } from '@src/main/ports/work-publish'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

const tree = absolutePath('/root-tree')
const version = 'a'.repeat(64)

/** Ein Chat in seinem Worktree; `finish` beendet den Lauf seines Agenten. */
async function working(folder: RemoteStart['folder'] = 'worktree') {
  /** Die Pull Requests, die der Rechner kennt. */
  const known: { number?: number; state: 'open' | 'merged' | 'closed' }[] = []
  const folders = fakeNativeFolders()
  const released = vi.fn()
  folders.list = async () => ({ value: [root, tree].map((path) => ({ path, key: path, busy: false })) })
  folders.claim = async (_root, key) => ({
    value: { path: key === tree ? tree : root, key: key ?? root, dispose: () => {} }
  })
  const claimWriter = vi.fn<typeof folders.claimWriter>(async () => ({ value: { dispose: released } }))
  folders.claimWriter = claimWriter
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const port = {
    look: vi.fn<WorkPublish['look']>(async () => ({ value: { files: ['a.ts', 'b.ts'], version } })),
    count: vi.fn<WorkPublish['count']>(async () => 3),
    publish: vi.fn<WorkPublish['publish']>(async () => ({ value: 12 }))
  }
  const parts = await shared({
    folders,
    provider,
    sources: {
      publishWork: port,
      branchOf: async () => 'minimap/export',
      pulls: () => ({
        past: noPast,
        content: noContent,
        refresh: async () => ({ value: {} }),
        list: async () => ({
          value: {
            ...{ project: 'p', syncedAt: 1 },
            items: known.flatMap(({ number, state }) =>
              state === 'open'
                ? [
                    {
                      ...{ id: 'p', title: 'Export', stage: null, draft: true, review: false },
                      ...{ blocked: false, blockers: [], ...(number && { number }) }
                    }
                  ]
                : []
            )
          }
        }),
        read: async () => ({ reason: 'missing' })
      }),
      pullSessions: () => ({
        place: async () => ({ reason: 'missing' }),
        places: async () => ({ value: [] }),
        link: async () => ({ value: true }),
        unlink: async () => ({ value: true }),
        known: async () => ({
          value: known.map((one) => ({ id: 'p', title: 'Export', branch: 'minimap/export', sessions: [], ...one }))
        })
      })
    }
  })
  parts.sources.start.worktrees.create = async () => ({ path: tree, branch: 'minimap/export' })
  const { starts, works } = parts.chat
  async function begin(place: RemoteStart['folder']) {
    const order = {
      request: crypto.randomUUID(),
      project: (await starts.projects())[0]!.id,
      provider: 'fake',
      model: 'm'
    }
    const started = await starts.start(
      { ...order, effort: null, profile: 'ask-first', folder: place, prompt: 'Export als CSV' },
      () => true
    )
    if ('reason' in started) throw new Error(started.reason)
    const { runId, sessionId } = start.mock.lastCall![0]
    const finish = async () => {
      provider.report(sessionId, { kind: 'completed', runId })
      await new Promise((resolve) => setTimeout(resolve))
    }
    const found = parts.sessions.find(root, sessionId)
    if ('reason' in found) throw new Error(found.reason)
    return { id: started.row.id, finish, entry: found.value.entry }
  }
  const own = await begin(folder)
  const order = (request: string = crypto.randomUUID()) => ({
    ...{ request, id: own.id, repository: 'example/a', isPublic: true, title: 'Export als CSV', version }
  })
  return { ...parts, ...own, begin, known, port, works, order, claimWriter, released }
}

describe('Ansehen', () => {
  it('nennt Titel und Dateien und legt nichts an', async () => {
    const { finish, works, id, port } = await working()
    await finish()
    expect(await works.look(id)).toEqual({ title: 'Export als CSV', files: ['a.ts', 'b.ts'], total: 2, version })
    expect(port.look).toHaveBeenCalledWith(tree)
    expect(port.publish).not.toHaveBeenCalled()
  })

  it('kürzt eine lange Liste und zählt trotzdem alle', async () => {
    const { finish, works, id, port } = await working()
    await finish()
    port.look.mockResolvedValue({ value: { files: Array.from({ length: 250 }, (_, at) => `${at}.ts`), version } })
    const shown = await works.look(id)
    expect(shown).toMatchObject({ total: 250 })
    expect('files' in shown && shown.files).toHaveLength(200)
  })
})

describe('Zählen (remote-control/277)', () => {
  it.each([5, undefined])('nennt die Zahl auch, wo daraus keiner werden kann: %s', async (total) => {
    const { finish, works, id, port } = await working()
    await finish()
    port.look.mockResolvedValue({ reason: 'foreign' })
    port.count.mockResolvedValue(total)
    expect(await works.look(id)).toEqual({ reason: 'foreign', ...(total && { total }) })
  })
})

describe('Ablehnen, ohne dass Git etwas ändert', () => {
  type Parts = Awaited<ReturnType<typeof working>>
  async function refused({ works, id, order, port }: Parts, reason: string, total?: number) {
    expect(await works.look(id)).toEqual({ reason, ...(total !== undefined && { total }) })
    expect(await works.publish(order(), () => true)).toEqual({ reason })
    expect([port.look, port.publish].map((call) => call.mock.calls.length)).toEqual([0, 0])
  }

  it('im Hauptordner', async () => {
    const parts = await working('main')
    await parts.finish()
    await refused(parts, 'main')
  })

  it('solange der Agent arbeitet', async () => {
    await refused(await working(), 'busy', 3)
  })

  it('bei einer Idee, die ihren eigenen Weg hat', async () => {
    const parts = await working('idea')
    await parts.finish()
    await refused(parts, 'gone')
  })

  it('wenn im selben Worktree ein Chat aus einem anderen Gespräch arbeitete', async () => {
    const parts = await working()
    await parts.finish()
    const other = await parts.begin('worktree')
    await other.finish()
    await refused(parts, 'shared', 3)
    // Ohne eigene Änderungen gibt es nichts zu sagen.
    parts.port.count.mockResolvedValueOnce(0)
    expect(await parts.works.look(parts.id)).toEqual({ reason: 'empty' })
    // Ein Zweig aus diesem Chat gehört dagegen zum selben Gespräch.
    const { sessionId } = parts.entry.conversation.snapshot
    other.entry.branch = { from: [{ sessionId }] }
    expect(await parts.works.look(parts.id)).toMatchObject({ total: 2 })
  })

  it('wenn das Projekt nicht mehr offen ist oder das Recht fehlt', async () => {
    const parts = await working()
    await parts.finish()
    expect(await parts.works.publish(parts.order(), () => false)).toEqual({ reason: 'gone' })
    parts.windows.splice(0)
    await refused(parts, 'gone')
  })
})

describe('Anlegen', () => {
  it('gibt das Gezeigte weiter, hält den Ordner frei von anderen und nennt danach den Pull Request', async () => {
    const { finish, works, id, order, port, claimWriter, released } = await working()
    await finish()
    port.publish.mockImplementation(async (_cwd, { allowed }) => {
      expect([allowed(), released.mock.calls.length]).toEqual([true, 0])
      return { value: 12 }
    })
    expect(await works.publish(order(), () => true)).toEqual({ number: 12 })
    expect(claimWriter).toHaveBeenCalledWith(root, tree, { kind: 'git' })
    expect(released).toHaveBeenCalledOnce()
    const given = { repository: 'example/a', isPublic: true, title: 'Export als CSV', version }
    expect(port.publish).toHaveBeenCalledWith(tree, expect.objectContaining(given))
    expect(await works.look(id)).toEqual({ exists: true, number: 12 })
  })

  it.each([{}, { number: 9 }])('nennt einen offenen auch, wenn er anderswo entstand: %o', async (named) => {
    const { works, id, known, port } = await working()
    known.push({ state: 'open', ...named })
    expect(await works.look(id)).toMatchObject({ exists: true, ...named, pull: { title: 'Export', ...named } })
    expect(port.look).not.toHaveBeenCalled()
  })

  it.each(['merged', 'closed'] as const)('vergisst den angelegten, sobald er %s ist', async (state) => {
    const { finish, works, id, order, known } = await working()
    await finish()
    await works.publish(order(), () => true)
    known.push({ number: 11, state })
    expect(await works.look(id)).toEqual({ exists: true, number: 12 })
    known.push({ number: 12, state })
    expect(await works.look(id)).toMatchObject({ files: ['a.ts', 'b.ts'] })
    known.splice(0)
    expect(await works.look(id)).toMatchObject({ files: ['a.ts', 'b.ts'] })
  })

  it('legt bei doppeltem Tipp und nach verlorener Antwort nur einen an', async () => {
    const { finish, works, order, port } = await working()
    await finish()
    const first = order()
    const all = [works.publish(first, () => true), works.publish(first, () => true), works.publish(order(), () => true)]
    expect(await Promise.all(all)).toEqual([{ number: 12 }, { number: 12 }, { number: 12 }])
    expect(await works.publish(first, () => true)).toEqual({ number: 12 })
    expect(port.publish).toHaveBeenCalledOnce()
  })

  it('lässt nach einem Fehler einen neuen Versuch zu', async () => {
    const { finish, works, order, port, released } = await working()
    await finish()
    port.publish.mockResolvedValueOnce({ reason: 'push' })
    expect(await works.publish(order(), () => true)).toEqual({ reason: 'push' })
    expect(released).toHaveBeenCalledOnce()
    expect(await works.publish(order(), () => true)).toEqual({ number: 12 })
  })

  it('beginnt nicht, solange jemand anderes in den Ordner schreibt', async () => {
    const { finish, works, order, port, claimWriter } = await working()
    await finish()
    claimWriter.mockResolvedValueOnce({ reason: 'busy' })
    expect(await works.publish(order(), () => true)).toEqual({ reason: 'busy' })
    expect(port.publish).not.toHaveBeenCalled()
  })
})
