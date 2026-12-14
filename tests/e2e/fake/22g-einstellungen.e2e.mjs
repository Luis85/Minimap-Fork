// Seite Einstellungen (app-rahmen/75, Entscheidungen 21, 26 und 27): über „Gehe zu“ öffnen, per Gliederung in der
// Seitenleiste zu Dokumente springen, Automatisch speichern umschalten; das Häkchen im Menü folgt.
import { evaluateMain, expect, find, restartApp, test, waitUntil } from '../support/harness.mjs'
import { choose, goTo, openProject } from './support/session-tree.mjs'

/** Das Häkchen „Datei › Automatisch speichern“ im Menü der App. */
const autoSaveChecked = () =>
  evaluateMain((electron) => electron.Menu.getApplicationMenu()?.getMenuItemById('auto-save')?.checked)

test.describe('Seite Einstellungen (app-rahmen/75)', () => {
  test.beforeAll(async () => {
    // Die Datei davor ließ das Fenster der Umgebung offen; nach dem Neustart steht die Startseite da.
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    // Ein Bereich im Ribbon verlässt die Seite (Entscheidung 28); Dateien wie in den Fällen danach.
    await choose('explorer')
  })

  test('über Gehe zu öffnen, zu Dokumente springen, Automatisch speichern umschalten', async () => {
    await goTo('go-settings')
    await expect(find('.settings-page h1')).toBeFocused()
    await expect(find('#ribbon-settings')).toHaveAttribute('aria-current', 'page')

    // Die Seitenleiste zeigt die Gliederung; ein Eintrag springt und gibt der Überschrift den Fokus.
    const outline = find('#sidebar-panel-settings')
    await expect(outline).toBeVisible()
    await expect(find('#sidebar-heading-settings')).toHaveText('Einstellungen')
    const documents = outline.locator('li[data-key="documents"]')
    await documents.click()
    await expect(find('#settings-documents-heading')).toBeFocused()
    await expect(documents).toHaveAttribute('aria-current', 'location')

    // Automatisch speichern auf der Seite: das Häkchen im Menü folgt, hin und zurück.
    const box = find('#settings-general input[name="auto-save"]')
    const before = await box.isChecked()
    expect(await autoSaveChecked()).toBe(before)
    await box.click()
    await waitUntil(async () => (await autoSaveChecked()) === !before, {
      timeoutMsg: 'Das Häkchen im Menü folgte der Seite nicht.'
    })
    await box.click()
    await waitUntil(async () => (await autoSaveChecked()) === before, {
      timeoutMsg: 'Das Häkchen im Menü kam nicht zurück.'
    })
  })
})
