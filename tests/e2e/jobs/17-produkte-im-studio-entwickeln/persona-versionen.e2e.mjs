import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'

async function openPersonas() {
  await sidebarTab('studio').click()
  await find('[data-research-open]').click()
  await find('[data-persona-open]').click()
}

nordlicht(({ openProject, restartAndOpenProject }) => {
  test('v1 aus einem lokalen Entwurf als v3 freigeben', async () => {
    test.setTimeout(90000)
    await openProject()
    const folder = join(project, '.minimap', 'studio', 'personas')
    const id = '00000000-0000-4000-8000-000000000008'
    const path = join(folder, id + '.json')
    await mkdir(folder, { recursive: true })
    const original = JSON.stringify({ id, schema: 1, name: 'Mira', role: 'Lager', goal: 'Zählen', conditions: 'Lärm' })
    await writeFile(path, original)
    const click = async (key) => find('[data-persona-' + key + ']').click()
    const open = async () => {
      await openPersonas()
      await find(`[data-persona-row="${id}"]`).click()
    }
    await open()
    await click('edit')
    await find('[data-persona-goal]').fill('Buchen')
    await find('[data-persona-assumption]').fill('Ton fehlt')
    await find('[data-persona-confidence]').selectOption('medium')
    await find('[data-persona-rationale]').fill('Rückmeldung')
    expect(await readFile(path, 'utf8')).toBe(original)
    await click('save')
    await expect(find('[data-persona-active]')).toContainText('v2')
    const second = JSON.parse(await readFile(path, 'utf8'))
    await click('compare')
    await click('restore')
    await expect(find('[data-persona-goal]')).toHaveValue('Zählen')
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(second)
    await find('[data-persona-rationale]').fill('Ausgangslage')
    await click('save')
    await expect(find('[data-persona-active]')).toContainText('v3')
    await restartAndOpenProject()
    await open()
    await expect(find('[data-persona-active]')).toContainText('Ausgangslage')
    const third = JSON.parse(await readFile(path, 'utf8'))
    expect(third.history.slice(0, 2)).toEqual(second.history)
    expect(third.history[2].origin).toBe(id)
  })
})
