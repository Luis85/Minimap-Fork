/** E89, E102, E154: Die Vorschau und die Laufzeit halten denselben Stand fest. */
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { effectiveLevel, projectAgents, readActivation, revisionOf } from '@src/main/agents'
import { readProfileFile } from '@src/shared/agent-profiles/read'
import { shippedAgent } from '@src/shared/agents/shipped'
import { entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { ROOT } from './runtime-bench.testutil'

const dir = '.minimap/agents/helper'
const own = entryPath(dir, 'profile.md')
const tree = entryPath(dir, 'tree.json')
const profile = readFileSync('fixtures/agents/project/profile.md', 'utf8')
const source = '{"type":"wait"}\n'
const initial = { [own]: profile, [tree]: source }

it('liest nach einem Wechsel im Projekt den Wortlaut erneut, auch wenn der Baum dasselbe tut', async () => {
  const files = memoryFiles(initial)
  const preview = await readActivation(files, ROOT, 'helper')
  expect(preview).toMatchObject({ profile, tree: source, tools: [], definition: { tree: { type: 'wait' } } })
  const [row] = await projectAgents(files, ROOT)
  if (!row || !('definition' in row)) throw Error('Profil fehlt')
  expect(preview?.revision).toBe(revisionOf(files, row.definition))
  await files.writeText(ROOT, tree, source.trim(), 'any')
  const changed = await readActivation(files, ROOT, 'helper')
  expect(changed?.tree).toBe(source.trim())
  expect(changed?.revision).not.toBe(preview?.revision)
  await files.writeText(ROOT, own, profile + 'Neu', 'any')
  const next = await readActivation(files, ROOT, 'helper')
  expect(next?.profile).toBe(profile + 'Neu')
  expect(next?.revision).not.toBe(changed?.revision)
  await files.writeText(ROOT, tree, '{', 'any')
  expect(await readActivation(files, ROOT, 'helper')).toBeUndefined()
})

it('deckt nur die Namen der Werkzeuge, weder deren Inhalt noch Gedächtnis, Arbeit oder Journal', async () => {
  const tool = dir + '/tools/z/README'
  const extra = dir + '/tools/a/tool.json'
  const first = await readActivation(memoryFiles({ ...initial, [tool]: 'eins' }), ROOT, 'helper')
  const files = memoryFiles({
    ...initial,
    [tool]: 'zwei',
    [dir + '/memory/note.md']: 'privat',
    [dir + '/journal/run']: 'privat',
    [dir + '/work/file']: 'privat'
  })
  const read = vi.spyOn(files, 'readText')
  const second = await readActivation(files, ROOT, 'helper')
  expect(read.mock.calls.map(([, path]) => path)).toEqual([own, tree])
  expect(second?.tools).toEqual(['z'])
  expect(second?.revision).toBe(first?.revision)
  const more = await readActivation(memoryFiles({ ...initial, [tool]: '', [extra]: '' }), ROOT, 'helper')
  expect(more?.tools).toEqual(['a', 'z'])
  expect(more?.revision).not.toBe(first?.revision)
})

it('verwendet bei flachen Profilen den mitgelieferten Baum und erhält die Revision des mitgelieferten Agenten', async () => {
  const files = memoryFiles({ [dir + '.md']: profile })
  const preview = await readActivation(files, ROOT, 'helper')
  expect(preview?.tree).toBe(JSON.stringify(shippedAgent.tree))
  expect(revisionOf(files, shippedAgent)).toBe(
    files.hash.sha256OfText(JSON.stringify(['assistant', '', shippedAgent.tree]))
  )
})

it('verweigert fehlende, doppelte, ungültige und für Sessions reservierte Profile', async () => {
  const files = memoryFiles({
    ...initial,
    [dir + '.md']: profile,
    '.minimap/agents/minimap.md': profile.replace('id: helper', 'id: minimap'),
    '.minimap/agents/assistant.md': 'defekt'
  })
  for (const id of ['helper', 'assistant', 'minimap', 'reviewer', '../helper'])
    expect(await readActivation(files, ROOT, id)).toBeUndefined()
})

it('beschränkt die Freigabe auf den Wunsch und die wirksame Stufe ohne Freigabe auf view', () => {
  expect(effectiveLevel('see', 'control')).toBe('see')
  expect(effectiveLevel('control', 'see')).toBe('see')
  expect(effectiveLevel('control', 'control')).toBe('control')
  expect(effectiveLevel('view', 'control')).toBe('view')
  expect(effectiveLevel('control')).toBe('view')
})

it.each(['view', 'see', 'control'] as const)(
  'liest den Wunsch %s aus dem Kopf und bleibt für den bisherigen Leser gültig',
  async (requested) => {
    for (const [id, source] of [
      ['reviewer', readFileSync('fixtures/agents/project/reviewer.md', 'utf8')],
      ['helper', profile]
    ] as const) {
      const next = source.replace('name:', 'agent_api_access: ' + requested + '\nname:')
      const file = id + '.md'
      const original = readProfileFile(file, source)
      expect(original).toMatchObject({ id })
      expect(readProfileFile(file, next)).toEqual(original)
      const files = memoryFiles({ ['.minimap/agents/' + file]: next })
      expect(await readActivation(files, ROOT, id)).toMatchObject({ requested, profile: next })
    }
  }
)

it.each(['', 'agent_api_access: full', 'agent_api_access: true', 'agent_api_access: [control]'])(
  'hält an view fest, wenn der Wunsch fehlt oder ungültig ist (%s)',
  async (field) => {
    const source = profile.replace('capability_profile: read-only', 'capability_profile: full\n' + field)
    expect(await readActivation(memoryFiles({ [own]: source }), ROOT, 'helper')).toMatchObject({ requested: 'view' })
  }
)
