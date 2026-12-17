// Job 16 „Minimap einstellen“, Use Case 5 (job.md, erweiterungen/07). Echt sind das Menü des Hauptprozesses (der
// Eintrag „Diagnose › Systemmonitor“ geht aus und an), die Routen der Erweiterung im Hauptprozess und
// `settings.json` über einen Neustart; Liste, Status als Wort und Einstellungen aus dem Schema prüfen
// tests/unit/renderer/src/components/settings/SettingsExtensionsGroup.test.ts und
// tests/unit/renderer/src/components/extensions/SettingsExtensions.test.ts.
import { projectName } from '../../fixtures/fixtures.mjs'
import { byRole, expect, restartApp, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { group, outlineEntry, settingsButton, useStartState } from './ausgangslage.mjs'

/** Der Schalter des Systemmonitors; sein Name trägt dahinter die Kennung. */
const monitorSwitch = () => byRole('checkbox', /^Systemmonitor/, group('Erweiterungen'))
/** Ob „Diagnose › Systemmonitor“ im Menü wählbar ist. */
const menuEnabled = () => host.menu.enabled('system-monitor')

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Eine Erweiterung abschalten', () => {
    useStartState()

    // 1. Umgebung Nordlicht öffnen, „Einstellungen“ im Ribbon, „Erweiterungen“ in der Gliederung → die Überschrift „Erweiterungen“ hat den Fokus, der Systemmonitor steht als „an“.
    // 2. Den Systemmonitor abhaken → „aus“, „Diagnose › Systemmonitor“ ist im Menü aus.
    // 3. Minimap neu starten, Nordlicht öffnen → der Eintrag im Menü ist weiter aus; in den Einstellungen steht der Systemmonitor als „aus“.
    // 4. Den Systemmonitor anhaken → „an“, der Eintrag im Menü ist wieder wählbar.
    // 5. „Diagnose › Systemmonitor“ → die Seite Systemmonitor.
    test('Abschalten wirkt ohne Neustart, bleibt über einen Neustart, und Einschalten bringt den Systemmonitor zurück', async () => {
      await test.step('Die Erweiterungen in den Einstellungen', async () => {
        await openProject()
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(byRole('heading', 'Erweiterungen')).toBeFocused()
        await expect(monitorSwitch()).toBeChecked()
        await expect(monitorSwitch()).toHaveAccessibleDescription('an')
        await expect.poll(menuEnabled).toBe(true)
      })

      await test.step('Den Systemmonitor abhaken', async () => {
        await monitorSwitch().click()
        await expect(monitorSwitch()).not.toBeChecked()
        await expect(monitorSwitch()).toHaveAccessibleDescription('aus')
        await expect.poll(menuEnabled).toBe(false)
      })

      await test.step('Minimap neu starten', async () => {
        await restartApp()
        await openProject()
        await expect.poll(menuEnabled).toBe(false)
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(monitorSwitch()).not.toBeChecked()
        await expect(monitorSwitch()).toHaveAccessibleDescription('aus')
      })

      await test.step('Den Systemmonitor anhaken', async () => {
        await monitorSwitch().click()
        await expect(monitorSwitch()).toBeChecked()
        await expect(monitorSwitch()).toHaveAccessibleDescription('an')
        await expect.poll(menuEnabled).toBe(true)
      })

      await test.step('„Diagnose › Systemmonitor“ öffnet die Seite', async () => {
        await host.menu.clickId('system-monitor', { window: projectName })
        await expect(byRole('heading', 'Systemmonitor')).toBeVisible()
      })
    })
  })
})
