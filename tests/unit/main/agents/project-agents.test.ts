/** E48, E154: Projektdateien sind Daten und lösen weder Takte noch Schreibvorgänge aus. */
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { revisionOf } from '@src/main/agents'
import { projectAgents } from '@src/main/agents/project-agents'
import { shippedAgent } from '@src/shared/agents/shipped'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, ROOT } from './runtime-bench.testutil'

const dir = '.minimap/agents'
const flat = readFileSync('fixtures/agents/project/reviewer.md', 'utf8')
const profile = readFileSync('fixtures/agents/project/profile.md', 'utf8')
const folder = dir + '/helper'
const own = folder + '/profile.md'

it('liest beide Profilformen und nur die Namen von Gedächtnis und Werkzeugen, nie Arbeitsdaten', async () => {
  const files = memoryFiles({
    [dir + '/reviewer.md']: flat,
    [own]: profile,
    [folder + '/memory/note.md']: 'Geheim',
    [folder + '/memory/note.txt']: 'Geheim',
    [folder + '/tools/z/api.json']: 'Geheim',
    [folder + '/tools/a/readme']: 'Geheim',
    [folder + '/tools/alone']: 'Geheim',
    [folder + '/journal/test.jsonl']: 'Geheim',
    [folder + '/work/local']: 'Geheim'
  })
  const before = new Map(files.contents())
  const folders = new Set(files.folders())
  const read = vi.spyOn(files, 'readText')
  const rows = await projectAgents(files, ROOT)
  expect(rows).toEqual([
    {
      id: 'helper',
      name: 'Helper',
      project: 'folder',
      status: 'inactive',
      definition: {
        id: 'helper',
        name: 'Helper',
        origin: 'project',
        profile,
        tree: shippedAgent.tree,
        memory: ['note.md'],
        tools: ['a', 'z']
      }
    },
    {
      id: 'reviewer',
      name: 'Review',
      project: 'file',
      status: 'inactive',
      definition: {
        id: 'reviewer',
        name: 'Review',
        origin: 'project',
        profile: flat,
        tree: shippedAgent.tree,
        memory: [],
        tools: []
      }
    }
  ])
  expect(read.mock.calls.map(([, entry]) => entry)).toEqual([own, dir + '/reviewer.md'])
  expect(files.contents()).toEqual(before)
  expect(files.folders()).toEqual(folders)
})

it('zeigt den eigenen Baum getrennt vom mitgelieferten und behandelt unbekannte Knoten und Syntaxfehler als Fehler', async () => {
  const tree = folder + '/tree.json'
  const read = (text: string) => projectAgents(memoryFiles({ [own]: profile, [tree]: text }), ROOT)
  expect(await read('{"type":"wait"}')).toMatchObject([{ definition: { tree: { type: 'wait' } } }])
  for (const invalid of ['{', '{"type":"selector","children":[{"type":"wait"},{"type":"foreign"}]}']) {
    expect(await read(invalid)).toEqual([
      { id: 'helper', name: 'Helper', project: 'folder', status: 'behavior-invalid' }
    ])
  }
})

it('behandelt eine Doppelung vor jeder Prüfung des Inhalts und überspringt reine Journalordner', async () => {
  const files = memoryFiles({
    [own]: profile,
    [dir + '/helper.md']: 'defekt',
    [dir + '/assistant/journal/test.jsonl']: 'lokal',
    [dir + '/broken.md']: 'defekt',
    [dir + '/mismatch/profile.md']: profile,
    [dir + '/reviewer/profile.md']: flat
  })
  const read = vi.spyOn(files, 'readText')
  expect(await projectAgents(files, ROOT)).toEqual([
    { id: 'broken', name: 'broken', project: 'profile-invalid', status: 'inactive' },
    { id: 'helper', name: 'helper', project: 'duplicate', status: 'inactive' },
    { id: 'mismatch', name: 'mismatch', project: 'profile-invalid', status: 'inactive' },
    { id: 'reviewer', name: 'reviewer', project: 'profile-invalid', status: 'inactive' }
  ])
  expect(read.mock.calls.map(([, entry]) => entry)).not.toContain(own)
})

it('zeigt aus einem geklonten Projekt nur ruhende Einträge ohne Profiltext, Takt, Lauf oder Journal', async () => {
  const files = memoryFiles({ [own]: profile, [dir + '/reviewer.md']: flat })
  const before = new Map(files.contents())
  const folders = new Set(files.folders())
  const bench = agentBench({ files, agents: [] })
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  const rows = await bench.runtime.overview(ROOT)
  expect(rows).toEqual([
    { id: 'helper', name: 'Helper', project: 'folder', status: 'inactive', brain: false },
    { id: 'reviewer', name: 'Review', project: 'file', status: 'inactive', brain: false }
  ])
  expect(bench.chats.open).not.toHaveBeenCalled()
  expect(bench.read).not.toHaveBeenCalled()
  expect(bench.turns).toEqual([])
  expect(bench.replies).toEqual([])
  expect(bench.journal()).toEqual([])
  expect(files.contents()).toEqual(before)
  expect(files.folders()).toEqual(folders)
  bench.runtime.dispose()
})

it('erhält bei einem Projektprofil assistant die eigene Adresse des Projekts und lässt es ruhen', async () => {
  const files = memoryFiles({ [dir + '/assistant/profile.md']: profile.replace('id: helper', 'id: assistant') })
  const bench = agentBench({ files })
  bench.state.profile = true
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  expect(await bench.runtime.overview(ROOT)).toEqual([
    { id: 'assistant', name: 'Helper', project: 'folder', status: 'inactive', brain: false }
  ])
  expect(bench.chats.open).not.toHaveBeenCalled()
  expect(bench.journal()).toEqual([])
  bench.runtime.dispose()
})

it('legt beim ersten Takt eines aktivierten Projektagenten die Ausnahmen für Journal und Arbeitsdateien an', async () => {
  const files = memoryFiles({ [dir + '/reviewer.md']: flat })
  const [agent] = await projectAgents(files, ROOT)
  if (!agent || !('definition' in agent)) throw Error('Profil fehlt')
  const bench = agentBench({ files, agents: [agent.definition] })
  bench.state.activation = revisionOf(files, agent.definition)
  bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  const ignore = dir + '/reviewer/.gitignore'
  await vi.waitFor(() => expect(files.contents().has(ignore)).toBe(true))
  expect(new TextDecoder().decode(files.contents().get(ignore))).toBe('journal/\nwork/\n')
  expect(new TextDecoder().decode(files.contents().get(dir + '/reviewer.md'))).toBe(flat)
  expect(await projectAgents(files, ROOT)).toMatchObject([{ id: 'reviewer', project: 'file' }])
  bench.runtime.dispose()
})

it('liest keinen verlinkten Baum und ersetzt ihn auch nicht durch den Standardbaum', async () => {
  const tree = folder + '/tree.json'
  const files = memoryFiles({ [own]: profile, [tree]: '{"type":"wait"}' })
  const kind = files.kind
  vi.spyOn(files, 'kind').mockImplementation((root, path, options) =>
    path === tree && options?.follow === false ? Promise.resolve('link' as const) : kind(root, path, options)
  )
  const read = vi.spyOn(files, 'readText')
  expect(await projectAgents(files, ROOT)).toEqual([
    { id: 'helper', name: 'Helper', project: 'folder', status: 'behavior-invalid' }
  ])
  expect(read.mock.calls.map(([, entry]) => entry)).toEqual([own])
})

it.each([
  { link: 'helper', single: false },
  { link: 'helper', single: true },
  { link: 'helper.md', single: true },
  { link: 'helper/profile.md', single: true }
])(
  'sperrt einen Verweis auf $link auch neben einer gültigen Profilform (Einzeldatei: $single)',
  async ({ link, single }) => {
    const files = memoryFiles({ [own]: profile, ...(single && { [dir + '/helper.md']: profile }) })
    const kind = files.kind
    const list = files.list
    vi.spyOn(files, 'kind').mockImplementation((root, path, options) =>
      path === dir + '/' + link && options?.follow === false
        ? Promise.resolve('link' as const)
        : kind(root, path, options)
    )
    vi.spyOn(files, 'list').mockImplementation(async (root, path, options) => {
      const entries = await list(root, path, options)
      if (!Array.isArray(entries)) return entries
      return entries.map((item) =>
        path + '/' + item.name === dir + '/' + link ? { ...item, kind: 'link' as const } : item
      )
    })
    const read = vi.spyOn(files, 'readText')
    expect(await projectAgents(files, ROOT)).toEqual([
      { id: 'helper', name: 'helper', project: 'profile-invalid', status: 'inactive' }
    ])
    expect(read).not.toHaveBeenCalled()
  }
)
