import { readdir, readFile } from 'node:fs/promises'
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
  test('Persona ohne Forschungsnotiz im Projekt anlegen und nach Neustart bearbeiten', async () => {
    // Zwei vollständige App-Starts.
    test.setTimeout(90_000)
    await openProject()
    await openPersonas()
    await find('[data-persona-new]').click()
    await find('[data-persona-name]').fill('Mira')
    await find('[data-persona-role]').fill('Lager')
    await find('[data-persona-goal]').fill('Zählen')
    await find('[data-persona-conditions]').fill('Lärm')
    await find('[data-persona-save]').click()
    await expect(find('[data-persona-edit]')).toBeVisible()
    const folder = join(project, '.minimap', 'studio', 'personas')
    const names = await readdir(folder)
    expect(names).toHaveLength(1)
    if (!names[0]) throw new Error('Persona-Datei fehlt')
    const file = join(folder, names[0])
    const saved = JSON.parse(await readFile(file, 'utf8'))
    expect(saved.name).toBe('Mira')
    await restartAndOpenProject()
    await openPersonas()
    await find(`[data-persona-row="${saved.id}"]`).click()
    await find('[data-persona-edit]').click()
    await find('[data-persona-name]').fill('Jan')
    await find('[data-persona-rationale]').fill('Korrektur')
    await find('[data-persona-save]').click()
    await expect(find('[data-persona-edit]')).toBeVisible()
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({
      schema: 2,
      history: [{ profile: { name: 'Mira' } }, { profile: { name: 'Jan' }, rationale: 'Korrektur' }]
    })
  })
})
