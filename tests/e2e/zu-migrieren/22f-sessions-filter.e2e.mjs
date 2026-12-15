// Menü „Filtern“ in der Kopfzeile von Sessions (app-rahmen/72, Entscheidungen 7, 9 und 10): per Tastatur öffnen,
// einen Status anhaken, Chip unter der Kopfzeile, Escape gibt den Fokus an den Knopf, „Filter löschen“ im Menü.
// Zahlen, Gruppen und Wörter prüfen tests/unit/renderer/src/sessions/session-filter-menu.test.ts und
// SessionFilterMenu.test.ts; hier nur der Weg durch die echte Oberfläche.
import { Key, expect, find, inPage, keys, restartApp, test } from '../support/harness.mjs'
import { choose, openProject, showSessions } from '../support/session-tree.mjs'

const toggle = () => find('#sidebar-panel-sessions .sidebar-heading [data-action="filter"]')
const menu = () => find('#sidebar-panel-sessions [role="menu"]')
const chip = () => find('#sidebar-panel-sessions .filter-line .chip-button')
const focused = () =>
  inPage(() => ({
    role: document.activeElement?.getAttribute('role'),
    text: document.activeElement?.textContent?.trim(),
    action: document.activeElement?.getAttribute('data-action')
  }))

test.describe('Sessions filtern (app-rahmen/72)', () => {
  test.beforeAll(async () => {
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('Filter per Tastatur setzen und löschen', async () => {
    await showSessions()
    await expect(toggle()).toHaveAttribute('aria-label', 'Filtern')
    await expect(toggle()).toHaveAttribute('aria-haspopup', 'menu')
    await expect(chip()).not.toBeAttached()

    await toggle().focus()
    await keys(Key.ArrowDown)
    await expect(menu()).toBeVisible()
    await expect(toggle()).toHaveAttribute('aria-expanded', 'true')
    expect(await focused()).toMatchObject({ role: 'menuitemcheckbox' })
    expect((await focused()).text).toMatch(/^braucht dich\d+$/)

    // Leertaste hakt an, das Menü bleibt offen; Escape schließt und gibt den Fokus an den Knopf.
    await keys(Key.Space)
    await expect(find('#sidebar-panel-sessions [role="menuitemcheckbox"][aria-checked="true"]')).toBeVisible()
    await keys(Key.Escape)
    await expect(menu()).not.toBeAttached()
    expect(await focused()).toMatchObject({ action: 'filter' })
    await expect(toggle()).toHaveAttribute('aria-label', 'Filtern, Filter aktiv')
    await expect(chip()).toHaveAttribute('aria-label', 'Filter aktiv: braucht dich')

    // Enter öffnet wieder; „Filter löschen“ steht am Ende, Enter löscht, der Chip verschwindet.
    await keys(Key.Enter)
    await expect(menu()).toBeVisible()
    await keys(Key.End)
    expect(await focused()).toMatchObject({ role: 'menuitem', text: 'Filter löschen' })
    await keys(Key.Enter)
    await expect(chip()).not.toBeAttached()
    await expect(toggle()).toHaveAttribute('aria-label', 'Filtern')
    // Tab schließt wie Escape und gibt den Fokus an den Knopf.
    await keys(Key.Tab)
    await expect(menu()).not.toBeAttached()
    expect(await focused()).toMatchObject({ action: 'filter' })
  })
})
