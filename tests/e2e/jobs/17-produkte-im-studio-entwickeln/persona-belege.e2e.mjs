import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, findAll, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'

async function openPersonas() {
  await sidebarTab('studio').click()
  await find('[data-research-open]').click()
  await find('[data-persona-open]').click()
}

nordlicht(({ openProject, restartAndOpenProject }) => {
  test('B-05 als Gegenbeleg und später als Kontext lokal vergleichen', async () => {
    test.setTimeout(90000)
    await openProject()
    const folder = join(project, '.minimap', 'studio', 'personas')
    const id = '00000000-0000-4000-8000-000000000009'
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
    await click('add-note')
    await find('[data-research-kind]').selectOption('observation')
    await find('[data-research-source]').fill('B-05')
    const originalText = 'Mira wartet ohne Signal.'
    await find('[data-research-text]').fill(originalText)
    await find('[data-research-save]').click()
    await expect(find('[data-research-detail]')).toContainText(originalText)
    await click('open')
    await find(`[data-persona-row="${id}"]`).click()
    async function publish(relation, assumption, version) {
      await click('edit')
      await find('[data-persona-assumption]').fill(assumption)
      await find('[data-source-id]').click()
      await find('[data-persona-relation]').selectOption(relation)
      await find('[data-persona-assessment]').fill('Lokale Bewertung')
      await find('[data-persona-experiment]').fill('Lokaler Versuch')
      await find('[data-persona-rationale]').fill('Präzisiert')
      await click('save')
      await expect(find('[data-persona-active]')).toContainText(version)
    }
    await publish('contradicts', 'Braucht ein Signal', 'v2')
    await publish('context', 'Braucht bei Lärm ein Signal', 'v3')
    await restartAndOpenProject()
    await open()
    await click('compare')
    const summaries = findAll('[data-source-id]')
    await expect(summaries).toHaveCount(3)
    await expect(summaries.nth(1)).toContainText('Widerspricht')
    await expect(summaries.nth(2)).toContainText('Kontext')
    for (const n of [1, 2]) {
      await summaries.nth(n).click()
      await expect(findAll('[data-persona-evidence]').nth(n)).toContainText(originalText)
    }
    const shared = await readFile(path, 'utf8')
    for (const marker of ['B-05', originalText, 'Lokale Bewertung', 'Lokaler Versuch', 'contradicts'])
      expect(shared).not.toContain(marker)
  })
})
