// Ribbon anpassen (app-rahmen/77): echtes Ziehen, Ausblenden per Rechtsklick, Einblenden auf der Seite
// Einstellungen, gemerkt über einen Neustart. Die Hilfen stehen in support/session-tree.mjs.
import { expect, find, inPage, restartApp, test } from '../support/harness.mjs'
import { openProject } from './support/session-tree.mjs'

const areas = () =>
  inPage(() => [...document.querySelectorAll('.ribbon-areas button')].map(({ id }) => id.replace('ribbon-', '')))
const menuItem = (command) => find(`.context-menu [data-command="${command}"]`)

test.describe('Ribbon anpassen (app-rahmen/77)', () => {
  test.beforeAll(async () => {
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    // Reihenfolge und Auswahl bleiben im Profil: zurücksetzen, damit die Fälle danach nicht betroffen sind.
    await find('#ribbon-settings').click({ button: 'right' })
    await menuItem('ribbon-reset').click()
  })

  test('Ziehen ordnet um, Rechtsklick blendet aus; beides gilt nach dem Neustart', async () => {
    const standard = await areas()
    expect(standard).toHaveLength(8)
    // Obere Hälfte des Ziels: davor.
    await find('#ribbon-studio').dragTo(find('#ribbon-workspace'), { targetPosition: { x: 16, y: 6 } })
    const dragged = ['studio', ...standard.filter((area) => area !== 'studio')]
    await expect.poll(areas).toEqual(dragged)

    await find('#ribbon-inbox').click({ button: 'right' })
    await menuItem('ribbon-hide').click()
    const shown = dragged.filter((area) => area !== 'inbox')
    await expect.poll(areas).toEqual(shown)

    await restartApp()
    await openProject()
    await expect.poll(areas).toEqual(shown)
  })

  test('die Seite Einstellungen blendet einen Bereich wieder ein', async () => {
    await find('#ribbon-settings').click()
    const inbox = find('.settings-page input[name="ribbon-inbox"]')
    await expect(inbox).not.toBeChecked()
    await inbox.check()
    await expect(find('#ribbon-inbox')).toBeVisible()
  })
})
