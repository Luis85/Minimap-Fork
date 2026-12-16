// Einstellung „Knopf Schließen“ (ADR 0025, app-rahmen/80): Mit „beenden“ beendet das letzte geschlossene Fenster
// die App wie vor app-rahmen/79, obwohl der Tray steht (`MINIMAP_E2E_TRAY=1`, Ersatz wie in Fall 72). Die Wahl
// gilt sofort: Sie wird in der laufenden App gesetzt, ohne Neustart. Der Fall läuft in einer eigenen App und
// stellt die Vorgabe „in den Tray“ danach wieder her; die Seite Einstellungen prüft der Komponententest.
import { host } from '../support/driver.mjs'
import { expect, inPage, restartApp, test, waitUntil } from '../support/harness.mjs'
import { projectName } from '../fixtures/fixtures.mjs'
import { openProject } from './support/session-tree.mjs'

const choose = (value) =>
  inPage((closeButton) => window.minimap.settings.set({ key: 'closeButton', value: closeButton }), value)

test.describe('Knopf Schließen: beenden (app-rahmen/80)', () => {
  test.beforeAll(() => restartApp({ env: { MINIMAP_E2E_TRAY: '1' } }))
  test.afterAll(() => restartApp())

  test('mit „in den Tray“ verbirgt Schließen, mit „beenden“ beendet das letzte Fenster die App', async () => {
    await openProject()
    await expect.poll(() => host.tray.state()).toMatchObject({ folders: [{ name: projectName }] })

    // Vorgabe: Schließen verbirgt, die App läuft weiter.
    const count = await host.window.count()
    await host.window.close(projectName)
    await waitUntil(async () => !(await host.window.visible(projectName)), { timeoutMsg: 'Nicht verborgen.' })
    expect(await host.window.count()).toBe(count)
    await host.tray.show(projectName)
    await waitUntil(() => host.window.visible(projectName), { timeoutMsg: '„Zeigen“ zeigt das Fenster nicht.' })

    // „beenden“ gilt sofort, ohne Neustart: Das letzte geschlossene Fenster beendet die App.
    await choose('quit')
    await host.window.closeAllExcept('')
    // Wartet, bis der Hauptprozess beendet ist; dann startet das Gerüst die App wieder.
    await restartApp({ afterCrash: true })
  })
})
