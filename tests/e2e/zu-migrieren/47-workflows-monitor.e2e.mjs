import { copyFile, mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, test } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { project } from '../support/shared.mjs'
const sidebarTab = (name) => find(`#sidebar-tab-${name}`) // ohne Namen: vorläufig, bis zur Journey

const folder = join(project, '.minimap', 'workflows')
const draft = join(folder, 'E2E-Review.bpmn')
const fixture = join(import.meta.dirname, '../../../fixtures/workflows/human-approval.bpmn')

nordlicht(({ openProject }) => {
  test('Workflows: veröffentlichte Fassung freigeben, menschlich abnehmen und im Monitor abschließen', async () => {
    await mkdir(folder, { recursive: true })
    const before = new Set(await readdir(folder))
    await copyFile(fixture, draft)
    try {
      await openProject()
      await sidebarTab('sessions').click()
      await find('.view-row:has-text("Workflows")').click()
      await find('.entry-open[title="E2E Review"]').click()
      await find('[data-action=publish]').click()
      await find('.workflow-action [type=submit]').click()
      await find('[data-action=run]').click()
      await expect(find('.run-start .primary')).toBeDisabled()
      await find('.run-start input[type=checkbox]').check()
      await find('.run-start .primary').click()
      await expect(find('.run-monitor .bar .status')).toContainText('Wartet')
      await expect(find('[data-decision=submit]')).toBeDisabled()
      await find('[data-decision=approve]').selectOption('accept')
      await find('[data-decision=evidence]').fill('Abnahme im Monitor geprüft')
      await find('[data-decision=submit]').click()
      await expect(find('.run-monitor .bar .status')).toContainText('Abgeschlossen')
      await expect(find('.run-inspector a[download$=".json"]')).toBeVisible()
      await expect(find('.run-inspector a[download$=".md"]')).toBeVisible()
    } finally {
      await rm(draft, { force: true })
      for (const name of await readdir(folder)) {
        if (before.has(name) || !name.endsWith('.published.bpmn')) continue
        const file = join(folder, name)
        if ((await readFile(file, 'utf8')).includes('id="E2E_Human_Approval"')) await rm(file, { force: true })
      }
      await sidebarTab('explorer').click()
    }
  })
})
