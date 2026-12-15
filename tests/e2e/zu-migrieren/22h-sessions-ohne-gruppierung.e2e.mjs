// „Anzeige“ im Menü Filtern (app-rahmen/73, Entscheidung 8): „Ohne Gruppierung“ zeigt die Sessions als flache
// Liste ohne Feature- und Ticketzeilen, auf der Linie bei 16 px ohne Pfeilspalte, hinter dem Titel leise
// „Feature › Ticketnummer“ nur, wenn es ganz in die Zeile passt; die Wahl bleibt je Ordner über einen Neustart.
// Ordnung und Wörter prüfen tests/unit/renderer/src/sessions/session-flat-list.test.ts und SessionTree.flat.test.ts.
import { readFile, rm } from 'node:fs/promises'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, expect, find, inPage, keys, restartApp, test, waitUntil } from '../support/harness.mjs'
import {
  aside,
  choose,
  openProject,
  scratch,
  seedTicket,
  settingsFile,
  showSessions,
  treeRow
} from '../support/session-tree.mjs'

const toggle = () => find('#sidebar-panel-sessions .sidebar-heading [data-action="filter"]')
const menu = () => find('#sidebar-panel-sessions [role="menu"]')
const displayItem = (word) =>
  find(`[role="menuitemradio"]*=${word}`, find('#sidebar-panel-sessions [data-group="display"]'))
/** Die gemerkten Anzeigen je Ordner; im Profil der Tests steht nur dieser Ordner. */
const savedGrouping = async () =>
  Object.values(JSON.parse(await readFile(settingsFile, 'utf8').catch(() => '{}')).sessionTreeGrouping ?? {})

/** Wählt eine Anzeige über das Menü und schließt es wieder. */
async function display(word) {
  await toggle().click()
  await expect(menu()).toBeVisible()
  await displayItem(word).click()
  await expect(displayItem(word)).toHaveAttribute('aria-checked', 'true')
  await keys(Key.Escape)
  await expect(menu()).not.toBeAttached()
}

/**
 * Die Zeile einer Session, gemessen im Fenster: wo ihr Inhalt beginnt (px vom Rand der Seitenleiste), ob sie
 * eine Pfeilspalte hat, und ob „Feature › …“ steht und ob es mit ihm ganz in den Titel passt.
 */
const measureRow = (title) =>
  inPage((title) => {
    const edge = document.querySelector('aside#environment-explorer').getBoundingClientRect().left
    const row = document.querySelector(`#session-tree li[aria-label^="${title}, "]`)
    const box = row.querySelector('.title')
    const hint = row.querySelector('.where-hint')
    const hidden = hint?.hidden ?? null
    let fits = null
    if (hint) {
      hint.hidden = false
      fits = box.scrollWidth <= box.clientWidth
      hint.hidden = hidden
    }
    return {
      start: Math.round(row.firstElementChild.getBoundingClientRect().left - edge),
      chevron: !!row.querySelector('.chevron'),
      hint: hint?.textContent.trim() ?? null,
      hidden,
      fits
    }
  }, title)

test.describe('Sessions ohne Gruppierung (app-rahmen/73)', () => {
  test.beforeAll(async () => {
    await restartApp()
    await openProject()
    await seedTicket()
  })

  test.afterAll(async () => {
    await rm(scratch, { recursive: true, force: true })
    // Der Bereich bleibt im Profil: Dateien wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await choose('explorer')
  })

  test('flache Liste bei 252 px, „Feature › Ticketnummer“ nur, wenn es passt, gemerkt über einen Neustart', async () => {
    await showSessions()
    expect(Math.round((await aside().boundingBox()).width)).toBe(252)
    await expect(find('#session-tree li.kind-ticket')).toBeVisible({ timeout: 20_000 })

    await display('Ohne Gruppierung')
    // Keine Feature- und Ticketzeilen mehr; „Anzeige“ ist kein Filter.
    await expect(find('#session-tree li.kind-ticket')).not.toBeAttached()
    await expect(find('#session-tree li.kind-feature')).not.toBeAttached()
    await expect(find('#session-tree li.kind-loose')).not.toBeAttached()
    await expect(toggle()).toHaveAttribute('aria-label', 'Filtern')
    await expect(find('#sidebar-panel-sessions .filter-line')).not.toBeAttached()

    // Braucht dich vor läuft; die Session am Ticket nennt „Baum › 01“ im Namen.
    await expect(treeRow(sessionTitles.review)).toHaveAttribute('aria-level', '1')
    await expect(treeRow(sessionTitles.active)).toHaveAttribute('aria-label', /Baum › 01/)
    const order = await inPage(() =>
      [...document.querySelectorAll('#session-tree li.kind-session')].map((row) => row.getAttribute('aria-label'))
    )
    const at = (title) => order.findIndex((label) => label.startsWith(`${title}, `))
    expect(at(sessionTitles.review)).toBeLessThan(at(sessionTitles.active))

    const row = await measureRow(sessionTitles.active)
    expect(row.start, 'Inhalt der Zeile').toBe(16)
    expect(row.chevron).toBe(false)
    expect(row.hint).toBe('· Baum › 01')
    // Bei 252 px: steht der Hinweis, passt er ganz; passt er nicht, entfällt er.
    expect(row.hidden).toBe(!row.fits)

    await waitUntil(async () => (await savedGrouping()).includes('flat'), {
      timeoutMsg: 'settings.json enthält sessionTreeGrouping „flat“ für den Ordner nicht.'
    })
    await restartApp()
    await openProject()
    await showSessions()
    await expect(treeRow(sessionTitles.active)).toHaveAttribute('aria-level', '1')
    await expect(find('#session-tree li.kind-ticket')).not.toBeAttached()

    // Zurück zu „Gruppiert“, damit die Fälle danach den Baum wie gewohnt sehen.
    await display('Gruppiert')
    await expect(find('#session-tree li.kind-ticket')).toBeVisible()
    await waitUntil(async () => (await savedGrouping()).includes('grouped'), {
      timeoutMsg: 'settings.json enthält sessionTreeGrouping „grouped“ für den Ordner nicht.'
    })
  })
})
