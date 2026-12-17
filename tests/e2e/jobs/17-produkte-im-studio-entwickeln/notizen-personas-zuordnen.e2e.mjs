import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'

const mira = '00000000-0000-4000-8000-000000000001'
const jan = '00000000-0000-4000-8000-000000000002'
async function pool() {
  await sidebarTab('studio').click()
  await find('[data-research-open]').click()
}
nordlicht(({ openProject, restartAndOpenProject }) => {
  test('B-02 direkt an Mira anlegen, mit Jan verknüpfen und nach erneutem Öffnen wieder lösen', async () => {
    test.setTimeout(90_000)
    await openProject()
    const folder = join(project, '.minimap', 'studio', 'personas')
    await mkdir(folder, { recursive: true })
    const profile = { schema: 1, role: 'Lager', goal: 'Zählen', conditions: 'Lärm' }
    const file = join(folder, mira + '.json')
    const original = JSON.stringify({ ...profile, id: mira, name: 'Mira' })
    await writeFile(file, original)
    await writeFile(join(folder, jan + '.json'), JSON.stringify({ ...profile, id: jan, name: 'Jan' }))
    await pool()
    await find('[data-persona-open]').click()
    await find(`[data-persona-row="${mira}"]`).click()
    await find('[data-persona-add-note]').click()
    await find('[data-research-kind]').selectOption({ value: 'observation' })
    await find('[data-research-source]').fill('B-02')
    await find('[data-research-text]').fill('Nach zwei Sekunden scannt P-02 erneut.')
    await find('[data-research-save]').click()
    const link = (id) => find(`[data-research-persona="${id}"]`)
    await expect(link(mira)).toBeChecked()
    await link(jan).click()
    await expect(link(jan)).toBeChecked()
    expect(await readFile(file, 'utf8')).toBe(original)
    await unlink(file)
    await restartAndOpenProject()
    await pool()
    const filter = find('[data-research-filter]')
    await find(`[data-research-filter] option[value="${jan}"]`).waitFor({ state: 'attached' })
    await filter.selectOption({ value: jan })
    await find('[data-research-note]').click()
    await expect(find('[data-research-detail]')).toContainText('Profil fehlt')
    await expect(link(jan)).toBeChecked()
    await writeFile(file, JSON.stringify({ ...profile, id: mira, name: 'Mira Neu' }))
    await find('[data-research-back]').click()
    await find('[data-research-open]').click()
    await find('[data-research-note]').click()
    await expect(find('[data-research-detail]')).toContainText('Mira Neu')
    await link(mira).click()
    await expect(link(mira)).not.toBeChecked()
    await link(jan).click()
    await expect(link(jan)).not.toBeChecked()
    await find('[data-research-list]').click()
    await filter.selectOption({ value: 'unassigned' })
    await expect(find('[data-research-note]')).toContainText('B-02')
  })
})
