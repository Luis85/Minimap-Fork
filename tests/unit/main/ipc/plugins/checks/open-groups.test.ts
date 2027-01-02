/** Offene Gruppen eines Projekts vom Handy aus (checks/25): anlegen, ändern und warum es nicht geht. */
import { expect, it } from 'vitest'
import { saveOpenGroup } from '@src/main/ipc/plugins/checks/open-groups'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/laden')
const FILE = '.minimap/checks/akzeptanzkriterien.yaml'

function setup(more: Record<string, string> = {}) {
  const files = memoryFiles({ '.minimap/checks/lint.yaml': 'title: Lint\ncommand: npm run lint\n', ...more })
  const save = saveOpenGroup(files)
  const read = async () => {
    const found = await files.readText(root, entryPath(FILE))
    return 'text' in found ? { text: found.text, revision: found.version } : { text: '', revision: '' }
  }
  return { files, read, save: (group: Parameters<typeof save>[0]['group']) => save({ environment: root, group }) }
}
const wanted = { title: 'Akzeptanzkriterien', required: true }

it('legt eine leere Gruppe an und ändert Titel und Pflicht; was sonst in der Datei steht, bleibt', async () => {
  const { read, save, files } = setup()
  expect(await save(wanted)).toEqual({ value: null })
  const made = await read()
  expect(made.text).toBe('title: Akzeptanzkriterien\nchecks: []\nrequired: true\n')

  await files.update(root, entryPath(FILE), (text) => `# Für jede Arbeit\n${text}`)
  const { revision } = await read()
  const eased = { name: 'akzeptanzkriterien', revision, title: 'Abnahme', required: false }
  expect(await save(eased)).toEqual({ value: null })
  expect((await read()).text).toBe('# Für jede Arbeit\ntitle: Abnahme\nchecks: []\n')
  // Der gezeigte Stand ist nun alt.
  expect(await save(eased)).toEqual({ reason: 'changed' })
})

it('heißt schon ein Check so, entsteht keine zweite', async () => {
  const { save } = setup()
  expect(await save({ ...wanted, title: 'Lint' })).toEqual({ reason: 'exists' })
  expect(await save(wanted)).toEqual({ value: null })
  expect(await save(wanted)).toEqual({ reason: 'exists' })
})

it('einen anderen Check des Projekts ändert dieser Weg nicht', async () => {
  const { save } = setup()
  expect(await save({ ...wanted, name: 'lint', revision: 'r1' })).toEqual({ reason: 'gone' })
})
