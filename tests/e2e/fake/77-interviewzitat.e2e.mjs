import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, findAll, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { project, sidebarTab, withDialogs } from './support/shared.mjs'

const quote = 'Überblick\nfür März'
const source = 'ANFANG77' + quote + 'ENDE77'

async function transfer() {
  await find('[data-research-new]').click()
  await find('[data-research-kind]').selectOption('interview')
  await find('[data-research-source]').fill('Kürzel77')
  await find('[data-research-text]').fill(source)
  await find('[data-research-save]').click()
  await find('[data-quote-body]').evaluate((node) => {
    const text = node.firstChild
    const selection = document.getSelection()
    if (!text || !selection) throw new Error('Textauswahl fehlt')
    selection.setBaseAndExtent(text, 8, text, (text.textContent ?? '').length - 6)
  })
  await find('[data-transfer-open]').click()
  await expect(find('[data-transfer-preview] p')).toHaveText(quote)
  await find('[data-transfer-confirm]').click()
}

nordlicht(({ openProject }) => {
  for (const remove of [false, true]) {
    test(
      remove ? 'Entferntes Zitat bleibt aus der Version' : 'Nur der markierte Wortlaut gelangt in die Version',
      async () => {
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
          await transfer()
          await expect(input).toHaveValue('Entwurf behalten\n' + quote)
          expect(await message.calls()).toHaveLength(1)
          if (remove) await input.fill('Entwurf behalten')
          await submit.click()
          await expect(versions).toHaveCount(2)
          const folder = join(project, '.minimap', 'studio', 'ideas')
          const saved = await Promise.all(
            (await readdir(folder)).map((id) => readFile(join(folder, id, 'version.json'), 'utf8'))
          )
          expect(saved.join('')).not.toMatch(/ANFANG77|ENDE77|Kürzel77/)
          const expected = remove ? 'Entwurf behalten' : 'Entwurf behalten\n' + quote
          expect(saved.some((entry) => JSON.parse(entry).version.feedback === expected)).toBe(true)
          await find('[data-research-open]').click()
          await find('[data-research-note]').click()
          await expect(find('[data-quote-body]')).toHaveText(source)
        })
      }
    )
  }
})
