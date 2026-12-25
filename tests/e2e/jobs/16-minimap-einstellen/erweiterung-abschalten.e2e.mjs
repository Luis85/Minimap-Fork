// Job 16 „Minimap einstellen“, Use Case 5 (job.md, erweiterungen/07). Echt sind das Menü des Hauptprozesses (der
// Eintrag „Diagnose › Systemmonitor“ geht aus und an), die Routen der Erweiterung im Hauptprozess,
// `settings.json` über einen Neustart und bei „Immer an“ (oberflaechen-architektur/26) Tab und Enter am nativen
// `summary`, die happy-dom nicht kennt; Liste, Status als Wort und Einstellungen aus dem Schema prüfen
// tests/unit/renderer/src/components/settings/SettingsExtensionsGroup.test.ts und
// tests/unit/renderer/src/components/extensions/SettingsExtensions.test.ts. Den laufenden Turn der Inbox spielt die
// Ersatz-CLI (`INBOX_WAIT` läuft bis zum Stopp, wie in Job 09); Profil und Chat räumt `useInboxTurnState` ab.
import { projectName } from '../../fixtures/fixtures.mjs'
import { byRole, expect, Key, keys, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { showInbox } from '../../support/inbox-fixture.mjs'
import { approveInboxRole } from '../../support/inbox-role.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { group, outlineEntry, settingsButton, useInboxTurnState, useStartState, writeAgent } from './ausgangslage.mjs'

/** Der Schalter des Systemmonitors; sein Name trägt dahinter die Kennung. */
const monitorSwitch = () => byRole('checkbox', /^Systemmonitor/, group('Erweiterungen'))
/** Der Schalter der Inbox. */
const inboxSwitch = () => byRole('checkbox', /^Inbox/, group('Erweiterungen'))
/** Die Rückfrage vor dem Abschalten, wie beim Beenden (erweiterungen/08). */
const switchOffQuestion = () => byRole('alertdialog', '1 Inbox-Turn wird beendet. Inbox abschalten?')
/** Die Überschrift „Immer an“, der Umschalter ihrer Gruppe (oberflaechen-architektur/26). */
const fixedToggle = () =>
  // ohne Namen: Ein `summary` hat keine Rolle, nach der `byRole` findet.
  group('Erweiterungen')
    .locator('summary')
    .filter({ hasText: /^\s*Immer an/ })
/** Die Zeile der festen Erweiterung Git in dieser Gruppe. */
const fixedGit = () =>
  // ohne Namen: Eine feste Zeile hat keinen Schalter, ihr Name ist nur Text.
  group('Erweiterungen').locator('[data-origin="core"] [data-extension="git"]')
/** Ob „Diagnose › Systemmonitor“ im Menü wählbar ist. */
const menuEnabled = () => host.menu.enabled('system-monitor')

nordlicht(({ openProject, restartAndOpenProject }) => {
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
        await restartAndOpenProject()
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

    // 1. Umgebung Nordlicht öffnen, „Einstellungen“, „Erweiterungen“ → unter den Schaltern steht „Immer an“ mit einer Zahl, zu: keine feste Erweiterung ist zu sehen.
    // 2. Tab am letzten Schalter (Worktrees) → der Fokus steht auf der Überschrift „Immer an“.
    // 3. Enter → die Gruppe ist offen, Git steht darin als „fest“.
    // 4. Enter → die Gruppe ist wieder zu, der Fokus bleibt auf der Überschrift.
    test('Tab erreicht „Immer an“, Enter klappt die festen Erweiterungen auf und wieder zu', async () => {
      await test.step('Die Gruppe steht eingeklappt unter den Schaltern', async () => {
        await openProject()
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await expect(byRole('heading', 'Erweiterungen')).toBeFocused()
        await expect(fixedToggle()).toHaveText(/^Immer an\s*\d+$/)
        await expect(fixedGit()).toBeHidden()
      })

      await test.step('Tab am letzten Schalter: Fokus auf „Immer an“', async () => {
        await byRole('checkbox', /^Worktrees/, group('Erweiterungen')).focus()
        await keys(Key.Tab)
        await expect(fixedToggle()).toBeFocused()
        await expect(fixedGit()).toBeHidden()
      })

      await test.step('Enter klappt die Gruppe auf', async () => {
        await keys(Key.Enter)
        await expect(fixedGit()).toBeVisible()
        await expect(fixedGit().getByText('fest', { exact: true })).toBeVisible()
      })

      await test.step('Enter klappt sie wieder zu', async () => {
        await keys(Key.Enter)
        await expect(fixedGit()).toBeHidden()
        await expect(fixedToggle()).toBeFocused()
      })
    })
  })

  test.describe('Minimap einstellen › Eine Erweiterung mit laufender Arbeit abschalten', () => {
    useStartState()
    useInboxTurnState()

    // 1. Umgebung Nordlicht öffnen, Inbox, Rolle „E2E Abschalten“ freigeben, „Neue Unterhaltung“ mit „INBOX_WAIT“ → die Zustellung ist in Arbeit.
    // 2. „Einstellungen“, „Erweiterungen“, die Inbox abhaken → die Rückfrage „1 Inbox-Turn wird beendet. Inbox abschalten?“.
    // 3. „Abbrechen“ → die Inbox bleibt „an“.
    // 4. Die Inbox abhaken, „Inbox abschalten“ → „aus“.
    test('Laufen Turns der Inbox, fragt das Abschalten wie das Beenden; „Abbrechen“ lässt sie an', async () => {
      await test.step('Ein Turn der Inbox läuft', async () => {
        await writeAgent('e2e-abschalten', 'E2E Abschalten')
        await openProject()
        await showInbox()
        await expect(byRole('button', 'Rollen prüfen')).toBeVisible()
        await approveInboxRole('e2e-abschalten')
        await byRole('button', 'Neue Unterhaltung').click()
        const dialog = byRole('dialog', 'Neue Unterhaltung')
        await dialog.getByRole('checkbox', { name: /E2E Abschalten/ }).check()
        await dialog.getByRole('textbox').first().fill('INBOX_WAIT')
        await byRole('button', 'Senden', dialog).click()
        await expect(byRole('button', /^an E2E Abschalten/)).toContainText('in Arbeit')
      })

      await test.step('Die Inbox abhaken: Rückfrage wie beim Beenden', async () => {
        await settingsButton().click()
        await outlineEntry('Erweiterungen').click()
        await inboxSwitch().click()
        await expect(switchOffQuestion()).toBeVisible()
      })

      await test.step('„Abbrechen“: Die Inbox bleibt an', async () => {
        await byRole('button', /^Abbrechen/, switchOffQuestion()).click()
        await expect(switchOffQuestion()).toHaveCount(0)
        await expect(inboxSwitch()).toBeChecked()
        await expect(inboxSwitch()).toHaveAccessibleDescription('an')
      })

      await test.step('„Inbox abschalten“: Sie ist aus', async () => {
        await inboxSwitch().click()
        await byRole('button', 'Inbox abschalten', switchOffQuestion()).click()
        await expect(inboxSwitch()).not.toBeChecked()
        await expect(inboxSwitch()).toHaveAccessibleDescription('aus')
      })
    })
  })
})
