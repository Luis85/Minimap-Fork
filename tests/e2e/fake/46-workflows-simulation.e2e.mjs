import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from './support/nordlicht.mjs'
import { project, sidebarTab } from './support/shared.mjs'

const add = (kind) => find(`.palette [data-kind="${kind}"]`).click()
async function append(kind) {
  await find('.inspector button[aria-label="Element anfügen"]').click()
  await add(kind)
}
async function task(kind) {
  await append(kind)
  await find('summary=Konfiguration').click()
  await find('.inspector input[value="confirmation"]').check()
}
nordlicht(({ openProject }) => {
  test('Workflows: von der leeren Fläche über zwei Aufgaben bis zur simulierten Überarbeitung', async () => {
    await openProject()
    const title = 'E2E-Revision'
    const file = join(project, '.minimap', 'workflows', title + '.bpmn')
    try {
      // Der Bereich Workflows im Ribbon zeigt die Bibliothek; „Neuer Workflow“ steht auf der Seite (app-rahmen/65).
      await sidebarTab('workflows').click()
      await find('button*=Neuer Workflow', find('main')).click()
      await find('.workflow-action input[required]').fill(title)
      await find('.workflow-action [type=submit]').click()
      await add('start')
      await task('prompt')
      await task('human')
      await append('end')
      await find('[data-action=save]').click()
      await expect(find('[data-action=save]')).toBeDisabled()
      await expect(find('[data-action=publish]')).toBeEnabled()
      const before = await readFile(file, 'utf8')
      await find('[data-mode=simulate]').click()
      await expect(find('[data-pending]')).toContainText('Prompt')
      await find('[data-sim=step]').click()
      await expect(find('[data-pending]')).toContainText('Mensch')
      await find('[data-sim=revise]').click()
      await expect(find('[data-sim=revision]')).toHaveText('Revision 1')
      await expect(find('[data-pending]')).toContainText('Prompt')
      await find('[data-mode=design]').click()
      expect(await readFile(file, 'utf8')).toBe(before)
    } finally {
      await rm(file, { force: true })
      await sidebarTab('explorer').click()
    }
  })
})
