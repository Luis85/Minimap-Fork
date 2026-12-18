// Job 16 „Minimap einstellen“, Use Case 10 (job.md, app-rahmen/84). Echt sind das Kürzel Strg+, (Cmd+, über das
// Menü des Systems, `pressSettingsKey`), Fenster und Fokus nach dem Sprung; Filter, Treffer und Tasten prüfen
// tests/unit/renderer/src/components/frame/SidePanel.settings.test.ts und settings-filter.node.test.ts.
import { Key, byRole, expect, keys, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { pressSettingsKey } from '../../support/system.mjs'
import {
  outlineEntry,
  outlineFilter,
  pageHeading,
  selectNamed,
  settingsButton,
  useStartState
} from './ausgangslage.mjs'

nordlicht(({ openProject }) => {
  test.describe('Minimap einstellen › Eine Einstellung finden', () => {
    useStartState()

    // 1. Umgebung Nordlicht öffnen → das Raster „Sessions“.
    // 2. Strg+, → die Seite Einstellungen mit dem Abschnitt „Allgemein“, der Filter der Gliederung hat den Fokus.
    // 3. „Sprache“ tippen → statt der Gruppen steht der Treffer „Sprache“ mit seinem Abschnitt da.
    // 4. Enter → das Auswahlfeld „Sprache“ hat den Fokus, der Filter ist leer, die Gruppen stehen wieder da.
    test('Strg+, setzt den Fokus in den Filter, Enter springt zur Zeile', async () => {
      await test.step('Umgebung Nordlicht öffnen', async () => {
        await openProject()
        await expect(byRole('heading', 'Sessions')).toBeVisible()
      })

      await test.step('Strg+, öffnet die Seite mit Fokus im Filter', async () => {
        await pressSettingsKey()
        await expect(pageHeading('Allgemein')).toBeVisible()
        await expect(settingsButton()).toHaveAttribute('aria-current', 'page')
        await expect(outlineFilter()).toBeFocused()
      })

      await test.step('„Sprache“ tippen', async () => {
        await keys('Sprache')
        // Der Name eines Treffers ist Beschriftung und Abschnitt.
        await expect(byRole('button', /^Sprache/, byRole('navigation', 'Einstellungen'))).toBeVisible()
        await expect(outlineEntry('Dokumente')).not.toBeAttached()
      })

      await test.step('Enter springt zur Zeile', async () => {
        await keys(Key.Enter)
        await expect(selectNamed('Sprache')).toBeFocused()
        await expect(outlineFilter()).toHaveValue('')
        await expect(outlineEntry('Dokumente')).toBeVisible()
      })
    })

    // 1. Umgebung Nordlicht öffnen, „Einstellungen“ im Ribbon → der Abschnitt „Allgemein“.
    // 2. „Anbieter“ in der Gliederung → der Abschnitt „Anbieter / Vorgaben“, die Gruppe klappt ihre Unterpunkte auf.
    // 3. „Verbindungen und Diagnose“ → nur dieser Abschnitt steht da, seine Überschrift hat den Fokus, der Unterpunkt ist markiert.
    test('Die Gliederung geht zu einem Unterpunkt, die Seite zeigt nur ihn', async () => {
      await test.step('Umgebung Nordlicht öffnen, „Einstellungen“ im Ribbon', async () => {
        await openProject()
        await settingsButton().click()
        await expect(pageHeading('Allgemein')).toBeFocused()
      })

      await test.step('„Anbieter“ in der Gliederung', async () => {
        await outlineEntry('Anbieter').click()
        await expect(pageHeading('Anbieter / Vorgaben')).toBeFocused()
        await expect(outlineEntry('Anbieter')).toHaveAttribute('aria-expanded', 'true')
        await expect(outlineEntry('Vorgaben')).toHaveAttribute('aria-current', 'page')
      })

      await test.step('„Verbindungen und Diagnose“ in der Gliederung', async () => {
        await outlineEntry('Verbindungen und Diagnose').click()
        await expect(pageHeading('Anbieter / Verbindungen und Diagnose')).toBeFocused()
        await expect(pageHeading('Anbieter / Vorgaben')).not.toBeAttached()
        await expect(outlineEntry('Verbindungen und Diagnose')).toHaveAttribute('aria-current', 'page')
      })
    })
  })
})
