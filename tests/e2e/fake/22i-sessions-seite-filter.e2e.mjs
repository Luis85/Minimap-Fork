// Die Seite Sessions folgt dem Filter der Seitenleiste (app-rahmen/74, Entscheidungen 10 und 18): Status im Menü
// „Filtern“ anhaken, die Seite zeigt nur passende Kacheln, den Zähler gedrückt und „Filter aktiv: …“ unter den
// Zählern; das Kreuz löscht alle Filter. Umgekehrt setzt ein Zähler den Status im Menü. Zahlen mit Anbieter, Art und
// Konto prüft tests/unit/renderer/src/components/sessions/SessionOverview.filters.test.ts; die Sessions der
// Testumgebung stammen alle aus Claude Code im Terminal, also stehen diese Gruppen hier nicht im Menü.
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, expect, find, inPage, innerText, keys, restartApp, test } from '../support/harness.mjs'
import { choose, openProject, showSessions } from './support/session-tree.mjs'

const toggle = () => find('#sidebar-panel-sessions .sidebar-heading [data-action="filter"]')
const menu = () => find('#sidebar-panel-sessions [role="menu"]')
const chip = () => find('#sidebar-panel-sessions .filter-line .chip-button')
const pageLine = () => find('.overview .overview-filters .page-filter')
const counter = (word) => find(`//ul[@aria-label="Sessions je Status"]//button[contains(., "${word}")]`)
/** Die Titel der sichtbaren Kacheln im Raster. */
const shown = () =>
  inPage(() =>
    [...document.querySelectorAll('.overview .raster article')]
      .filter((tile) => getComputedStyle(tile).display !== 'none')
      .map((tile) => tile.querySelector('h2')?.textContent.trim())
  )

test.describe('Seite Sessions filtert mit (app-rahmen/74)', () => {
  test.beforeAll(async () => {
    await restartApp()
    await openProject()
  })

  test.afterAll(async () => {
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('Filter der Seitenleiste wirkt auf der Seite, das Kreuz löscht', async () => {
    await showSessions()
    await expect(find('h1=Sessions')).toBeVisible()
    await expect(counter('braucht dich')).toContainText('1 braucht dich', innerText)
    const all = await shown()
    expect(all).toContain(sessionTitles.review)
    expect(all).toContain(sessionTitles.active)
    await expect(pageLine()).not.toBeAttached()

    // „braucht dich“ im Menü anhaken (erster Eintrag), Escape schließt.
    await toggle().focus()
    await keys(Key.ArrowDown)
    await expect(menu()).toBeVisible()
    await keys(Key.Space)
    await keys(Key.Escape)
    await expect(menu()).not.toBeAttached()
    await expect(chip()).toHaveAttribute('aria-label', 'Filter aktiv: braucht dich')

    // Die Seite: nur die passende Kachel, der Zähler gedrückt, die Zahlen bleiben, darunter die Zeile.
    await expect(counter('braucht dich')).toHaveAttribute('aria-pressed', 'true')
    await expect(counter('braucht dich')).toContainText('1 braucht dich', innerText)
    expect(await shown()).toEqual([sessionTitles.review])
    await expect(pageLine()).toContainText('Filter aktiv: braucht dich', innerText)

    // Das Kreuz löscht alle Filter: Zeile und Chip verschwinden, alle Kacheln stehen wieder.
    await find('.overview .page-filter [data-action="clear-filters"]').click()
    await expect(pageLine()).not.toBeAttached()
    await expect(chip()).not.toBeAttached()
    await expect(counter('braucht dich')).toHaveAttribute('aria-pressed', 'false')
    expect(await shown()).toEqual(all)
    await expect(find('h1=Sessions')).toBeFocused()
  })

  test('ein Zähler setzt den Status im Menü der Seitenleiste, ein zweiter Klick hebt ihn auf', async () => {
    await showSessions()
    await counter('braucht dich').click()
    await expect(chip()).toHaveAttribute('aria-label', 'Filter aktiv: braucht dich')
    await toggle().click()
    await expect(menu()).toBeVisible()
    await expect(
      find('#sidebar-panel-sessions [role="menuitemcheckbox"][aria-checked="true"]*=braucht dich')
    ).toBeVisible()
    await keys(Key.Escape)
    await expect(menu()).not.toBeAttached()
    await counter('braucht dich').click()
    await expect(chip()).not.toBeAttached()
    await expect(pageLine()).not.toBeAttached()
  })
})
