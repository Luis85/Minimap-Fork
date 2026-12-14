// Übrig aus Job 02 (technik/208): Dieser Fall gehört zu einem anderen Job und wartet auf dessen Ticket.
// „hält den Tastaturfokus im schmalen Explorer …“ → Job 04 (technik/210; laut dessen Ticket bleibt er für technik/218).
// „schließt mit Esc nur die Rückfrage zum Beenden …“ ist nach tests/e2e/jobs/12-nichts-verlieren umgezogen (technik/217).
import { projectName } from '../fixtures/fixtures.mjs'
import { Key, expect, find, inPage, keys, test } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { explorerRow, backToGrid, listBack } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test('hält den Tastaturfokus im schmalen Explorer und führt ihn beim Zurückgehen ins Raster', async () => {
    await openProject()
    await host.viewport.set(650, 760)
    const toggle = () => find('.sidebar-toggle')
    const tree = () => find('#environment-explorer [role="tree"]')
    const preview = () => find('.file-preview [aria-label="Inhalt der Datei"]')
    try {
      await toggle().click()
      // Der Fokus steht gleich im Baum: Pfeiltasten und Tippen wirken sofort (dateien/23).
      await expect(tree()).toBeFocused()
      await inPage(() => document.querySelector('.new-session').focus())
      // Der Rest des Fensters ist `inert`: Der Fokus bleibt im Baum.
      await expect(tree()).toBeFocused()

      // Die Suche steht in der Titelzeile (app-rahmen/28), die bei offener Schublade `inert` ist: Das Kürzel (der Eintrag im Menü) öffnet sie.
      await host.menu.click(['Datei', 'Datei suchen …'], { window: projectName })
      await expect(find('dialog.app-search input')).toBeFocused()
      await keys(Key.Escape)
      await expect(toggle()).toHaveAttribute('aria-expanded', 'true')

      // Ein Klick auf eine Datei im Feld macht ihr Feld aktiv (app-rahmen/39).
      await explorerRow('README.md').click()
      await expect(toggle()).toHaveAttribute('aria-expanded', 'false')
      await expect(preview()).toBeFocused()
      await toggle().click()
      await explorerRow('README.md').click()
      await expect(toggle()).toHaveAttribute('aria-expanded', 'false')
      await expect(preview()).toBeFocused()

      await backToGrid()
      const archive = () => find('button*=Archiv (')
      await archive().click()
      await expect(find('.archive h1')).toBeFocused()
      await listBack().click()
      await expect(archive()).toBeFocused()
    } finally {
      await host.viewport.clear()
    }
  })
})
