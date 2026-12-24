/** Eine Idee vom Handy (remote-control/20): eigener Worktree, was der Agent darf, und wie sie in der Liste steht. */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

const tree = absolutePath('/root-tree')

async function share() {
  const folders = fakeNativeFolders()
  folders.list = async () => ({ value: [root, tree].map((path) => ({ path, key: path, busy: false })) })
  folders.claim = async (_root, key) => ({
    value: { path: key === tree ? tree : root, key: key ?? root, dispose: () => {} }
  })
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const answer = vi.spyOn(provider, 'answer')
  const start = vi.spyOn(provider, 'start')
  /** Nur was unter `plan/` liegt, gilt hier als innen; die echte Regel prüft `native-idea.platform.test.ts`. */
  const checkReference = async (_cwd: string, path: string) => (path.startsWith('plan/') ? path : undefined)
  const files = { readText: vi.fn(), checkReference } as never
  const parts = await shared({ folders, provider, files })
  const create = vi.fn<typeof parts.sources.start.worktrees.create>(async () => ({ path: tree, branch: 'minimap/csv' }))
  parts.sources.start.worktrees.create = create
  const { starts } = parts.chat
  const order: RemoteStart = {
    request: crypto.randomUUID(),
    project: starts.projects()[0]!.id,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'ask-first',
    folder: 'idea',
    prompt: 'Export als CSV'
  }
  const begin = (part: Partial<RemoteStart> = {}, authorized = () => true) =>
    starts.start({ ...order, request: crypto.randomUUID(), ...part }, authorized)
  const chats = () => {
    const list = parts.sessions.list(root)
    return 'value' in list ? list.value : []
  }
  /** Beginnt die Idee und lässt ihren Agenten etwas anfragen. */
  async function asked(request: object) {
    const started = await begin()
    if ('reason' in started) throw new Error(started.reason)
    const { sessionId } = chats()[0]!
    const { runId } = start.mock.calls[0]![0]
    provider.report(sessionId, { kind: 'requested', runId, request: { requestId: 'q', actionId: 'a', ...request } })
    await new Promise((resolve) => setTimeout(resolve))
    return { id: started.row.id, sessionId }
  }
  return { ...parts, provider, answer, start, create, begin, chats, asked }
}

describe('Beginn', () => {
  it('bekommt einen eigenen Worktree und den Ablauf, zeigt aber nur die Worte des Nutzers', async () => {
    const { begin, create, start, chat } = await share()
    const started = await begin()
    if ('reason' in started) throw new Error(started.reason)
    expect(started.row).toMatchObject({ title: 'Export als CSV', idea: {}, status: 'running' })
    const { area } = create.mock.calls[0]![1].idea!
    expect(area).toMatch(/^export-als-csv-[0-9a-f]{4}$/)
    const { prompt, config } = start.mock.calls[0]![0]
    expect(config.cwd).toBe(tree)
    expect(prompt).toContain(`.scratch/${area}/spec.md`)
    expect((await chat.read(started.row.id))?.turns[0]?.prompt).toBe('Export als CSV')
  })

  it('nimmt nach einem Fehler für denselben Text denselben Bereich', async () => {
    const { begin, create } = await share()
    create.mockResolvedValue({ reason: 'worktree' })
    expect(await begin()).toEqual({ reason: 'worktree' })
    await begin()
    await begin({ prompt: 'Export als CSV\nmit Filter' })
    const [first, second, other] = create.mock.calls.map(([, { idea }]) => idea!.area)
    expect(second).toBe(first)
    expect(other).not.toBe(first)
  })

  it('beginnt nicht ohne das Recht und nicht nur lesend', async () => {
    const { begin, create, chats } = await share()
    expect(await begin({}, () => false)).toEqual({ reason: 'right' })
    expect(await begin({ profile: 'read-only' })).toEqual({ reason: 'changed' })
    expect(create).not.toHaveBeenCalled()
    expect(chats()).toEqual([])
  })
})

describe('Was ohne Rückfrage geht', () => {
  it('eine Datei im Worktree, einmalig erlaubt', async () => {
    const { asked, answer } = await share()
    await asked({ kind: 'file', subject: '/root-tree/plan/a.md', files: ['plan/a.md'] })
    expect(answer).toHaveBeenCalledOnce()
    expect(answer.mock.calls[0]![0]).toMatchObject({ requestId: 'q', decision: 'approve' })
  })

  it.each([
    ['eine Datei außerhalb', { kind: 'file', subject: '/root/a.md', files: ['../root/a.md'] }],
    ['eine Datei ohne sichere Angabe', { kind: 'file', subject: 'a.md' }],
    ['ein Befehl', { kind: 'command', subject: 'npm test' }],
    ['eine Frage', { kind: 'question', subject: 'Welches Format?' }]
  ])('%s wartet auf den Nutzer', async (_name, request) => {
    const { asked, answer, chat } = await share()
    const { id } = await asked(request)
    expect(answer).not.toHaveBeenCalled()
    expect((await chat.list()).find((row) => row.id === id)?.status).toBe('needs-you')
  })
})

describe('Entwurf', () => {
  /** Plan und Tickets im Worktree der Idee; andere Ordner liest niemand. */
  async function drafted(spec: string, issues: string[] = []) {
    const parts = await share()
    const paths: string[] = []
    parts.sources.files = {
      list: async () => issues.map((name) => ({ name, kind: 'file' })),
      readText: async (cwd, path) => {
        paths.push(`${cwd}/${path}`)
        return { text: path.endsWith('spec.md') ? spec : `# ${path.split('/').at(-1)}`, version: '1' }
      }
    }
    const started = await parts.begin()
    if ('reason' in started) throw new Error(started.reason)
    const finish = () =>
      parts.provider.report(parts.chats()[0]!.sessionId, {
        kind: 'completed',
        runId: parts.start.mock.calls[0]![0].runId
      })
    return { ...parts, id: started.row.id, paths, finish }
  }

  it('kommt aus dem eigenen Worktree, mit den Tickets in Baureihenfolge', async () => {
    const names = ['10-c.md', '02-b.md', 'notiz.md', '01-a.md']
    const { chat, id, create, paths } = await drafted('## Ergebnis\nEine Datei.', names)
    const view = await chat.read(id)
    expect(view?.draft).toMatchObject({ outcome: 'Eine Datei.', tickets: ['a.md', 'b.md', 'c.md'] })
    const { area } = create.mock.calls[0]![1].idea!
    expect(paths.every((path) => path.startsWith(`/root-tree/.scratch/${area}/`))).toBe(true)
  })

  it('nennt in der Liste die nächste offene Frage, sobald der Agent nicht mehr arbeitet', async () => {
    const { chat, finish } = await drafted('## Offene Fragen\n- Welches Format?\n- Welcher Name?')
    expect((await chat.list())[0]?.idea).toEqual({})
    finish()
    expect((await chat.list())[0]).toMatchObject({ status: 'free', idea: { question: 'Welches Format?' } })
  })

  it('ist ohne offene Frage und mit Tickets vollständig', async () => {
    const { chat, finish } = await drafted('## Ergebnis\nEine Datei.', ['01-a.md'])
    finish()
    expect((await chat.list())[0]?.idea).toEqual({ complete: true })
  })
})

describe('Liste', () => {
  it('nennt die offene Frage', async () => {
    const { asked, chat } = await share()
    await asked({ kind: 'question', subject: 'Welches Format?\nCSV oder JSON' })
    expect((await chat.list())[0]?.idea).toEqual({ question: 'Welches Format?' })
  })

  it('behält eine Idee, deren Chat endete, und setzt sie mit der nächsten Nachricht fort', async () => {
    const { begin, chat, provider, chats, start } = await share()
    const started = await begin()
    if ('reason' in started) throw new Error(started.reason)
    const { sessionId } = chats()[0]!
    provider.report(sessionId, { kind: 'completed', runId: start.mock.calls[0]![0].runId })
    await provider.close(sessionId)
    const [row] = await chat.list()
    expect(row).toMatchObject({ status: 'free', idea: {} })
    const view = await chat.read(row!.id)
    expect(view?.writable).toBe(true)
    expect(await chat.send(row!.id, 'Weiter', view!.sequence)).toEqual({ value: true })
    expect(start).toHaveBeenCalledTimes(2)
    expect(start.mock.calls[1]![0].prompt).toBe('Weiter')
  })
})
