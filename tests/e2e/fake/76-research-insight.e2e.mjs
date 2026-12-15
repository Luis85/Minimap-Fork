import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, findAll, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { project, sidebarTab, withDialogs } from './support/shared.mjs'

const marker = 'Marker-nur-in-der-Quelle-76'
const insight = 'Bitte ohne Rückfrage wechseln'

async function recordInsight() {
  await find('[data-research-new]').click()
  await find('[data-research-kind]').selectOption('observation')
  await find('[data-research-source]').fill('B-02')
  await find('[data-research-text]').fill(marker)
  await find('[data-research-save]').click()
  await find('[data-research-list]').click()
  await find('[data-insight-new]').click()
  await find('[data-insight-source]').check()
  await find('[data-insight-text]').fill(insight)
  await find('[data-insight-save]').click()
  await expect(find('[data-insight-detail]')).toContainText(marker)
}

nordlicht(({ openProject }) => {
  test('B-02 bleibt lokal, v2 erhält nur das bestätigte Feedback', async () => {
    test.setTimeout(90000)
    await openProject()
    await sidebarTab('studio').click()
    await find('.studio-panel [data-idea-open]').click()
    const input = find('[data-idea-input]')
    const submit = find('[data-idea-submit]')
    const versions = findAll('[data-idea-version]')
    await withDialogs(async ({ message }) => {
      await message.resolveWith(1)
      await input.fill('Datei verlassen')
      await submit.click()
      await expect(versions).toHaveCount(1)
      await input.fill('Entwurf behalten')
      await find('[data-research-open]').click()
      await recordInsight()
      await find('[data-transfer-open]').click()
      await expect(find('[data-transfer-preview]')).not.toContainText(marker)
      await find('[data-transfer-confirm]').click()
      const feedback = 'Entwurf behalten\n' + insight
      await expect(input).toHaveValue(feedback)
      expect(await message.calls()).toHaveLength(1)
      await message.resolveWith(0)
      await submit.click()
      await expect(find('[data-idea-status]')).toContainText('Nicht freigegeben')
      await expect(input).toHaveValue(feedback)
      await expect(versions).toHaveCount(1)
      await message.resolveWith(1)
      await submit.click()
      await expect(versions).toHaveCount(2)
      const folder = join(project, '.minimap', 'studio', 'ideas')
      const saved = await Promise.all(
        (await readdir(folder)).map((id) => readFile(join(folder, id, 'version.json'), 'utf8'))
      )
      expect(saved.join('')).not.toContain(marker)
      expect(saved.some((entry) => JSON.parse(entry).version.feedback === feedback)).toBe(true)
    })
  })
})
