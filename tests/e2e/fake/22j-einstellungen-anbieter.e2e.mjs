// Gruppe Anbieter auf der Seite Einstellungen (app-rahmen/76, Entscheidungen 19 und 25): über „Einstellungen“ im
// Ribbon öffnen, die Vorgabe „Für alle Ordner“ ändern und speichern; die Seite bleibt stehen, und „Neue Session“
// zeigt die neue Vorgabe. Das Zahnrad über dem Raster springt zur Gruppe. Rückfrage, stale und Tastatur prüfen
// tests/unit/renderer/src/components/settings/SettingsProviders.test.ts.
import { Key, expect, find, inPage, keys, restartApp, test } from '../support/harness.mjs'
import { allSessions } from './support/shared.mjs'
import { choose, openProject } from './support/session-tree.mjs'

const group = () => find('#settings-providers')
const stored = () => inPage(() => window.minimap.providers.preferences())

/** Die Vorgabe der Testumgebung wieder herstellen: Claude Code im Terminal für alle Ordner. */
async function resetPrimary() {
  await inPage(async () => {
    const api = window.minimap.providers
    const { value } = await api.preferences()
    const { file: _file, last: _last, ...expected } = value
    const primary = { instanceId: 'claude', kind: 'terminal' }
    const result = await api.savePreferences({ ...expected, primary, expected, confirm: true })
    if ('reason' in result) throw new Error(result.reason)
  })
}

test.describe('Anbieter auf der Seite Einstellungen (app-rahmen/76)', () => {
  test.beforeAll(async () => {
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    await resetPrimary()
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('Vorgabe für alle Ordner auf der Seite speichern; „Neue Session“ zeigt sie', async () => {
    await find('#ribbon-settings').click()
    await expect(find('#ribbon-settings')).toHaveAttribute('aria-current', 'page')
    await expect(find('#settings-providers-heading')).toHaveText('Anbieter')
    const global = group().locator('label.field select').first()
    await expect(global).toBeVisible()
    await global.selectOption({ label: 'Codex · Chat' })
    await group().locator('button.save').click()
    await expect(group().locator('.saved')).toBeVisible()
    expect((await stored()).value.primary).toEqual({ instanceId: 'codex', kind: 'native' })
    // Nach dem Speichern bleibt die Seite stehen.
    await expect(find('.settings-page')).toBeVisible()

    // „Sessions“ in der Seitenleiste des Workspace verlässt die Seite ins Raster.
    await allSessions()
    await expect(find('button*=Beendet (')).toBeVisible()
    await find('.new-actions > button.new-options').click()
    const dialog = find('dialog.new-session-dialog')
    await expect(dialog.locator('select.session-provider')).toHaveValue('codex')
    await expect(dialog.locator('select.session-kind')).toHaveValue('native')
    await keys(Key.Escape)
    await expect(dialog).toHaveCount(0)
  })

  test('das Zahnrad über dem Raster springt zur Gruppe Anbieter', async () => {
    await expect(find('button*=Beendet (')).toBeVisible()
    const gear = find('.overview-controls button.preferences')
    await expect(gear).not.toHaveAttribute('aria-haspopup', 'dialog')
    await gear.click()
    await expect(find('#settings-providers-heading')).toBeFocused()
    await expect(find('#sidebar-panel-settings li[data-key="providers"]')).toHaveAttribute('aria-current', 'location')
    await expect(find('dialog.preferences')).toHaveCount(0)
    await allSessions()
    await expect(find('button*=Beendet (')).toBeVisible()
  })
})
