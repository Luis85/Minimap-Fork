// Übrig aus Job 02 (technik/208), für die Tickets anderer Jobs: „Tickets: Klick auf den Titel …“ → Job 07
// (technik/212), „Strg+F öffnet die Suche …“ → Job 10 (technik/215), „ändert die Breite der Seitenleiste …“
// → Job 06 (technik/211). Die Hilfen stehen in tests/e2e/support/session-tree.mjs.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, ensureClaude, expect, find, keys, pointer, restartApp, test, waitUntil } from '../support/harness.mjs'
import {
  agentsFile,
  aside,
  goTo,
  menuEntries,
  openProject,
  root,
  scratch,
  seedTicket,
  separator,
  settingsFile,
  showSessions,
  tab,
  treeMenu,
  treeRow,
  onlyStartPage
} from '../support/session-tree.mjs'

test.describe('Session-Baum (sessions/42)', () => {
  let seededAgents

  test.beforeAll(async () => {
    seededAgents = await readFile(agentsFile, 'utf8')
    await rm(join(root, 'claude-fehlt'), { force: true })
    await ensureClaude()
    await onlyStartPage()
    await openProject()
  })

  test.afterEach(async () => {
    await writeFile(agentsFile, seededAgents)
  })

  test.afterAll(async () => {
    await writeFile(agentsFile, seededAgents)
    await rm(scratch, { recursive: true, force: true })
  })

  test('Tickets: Klick auf den Titel und „Ticket öffnen“ im Menü öffnen das Ticket im Board', async () => {
    await showSessions()
    const details = () => find('aside.ticket-details h2')
    const closeTicket = async () => {
      await goTo('go-backToGrid')
      await expect(find('h1=Sessions')).toBeVisible()
      await showSessions()
    }
    try {
      await seedTicket()
      const heading = find('#session-tree li.kind-ticket')
      await expect(heading).toBeVisible({ timeout: 20_000 })

      // Der Titel öffnet das Ticket; die Zeile bleibt dabei aufgeklappt.
      await heading.locator('.ticket-title').click()
      await expect(details()).toContainText('Ansicht prüfen')
      await expect(heading).toHaveAttribute('aria-expanded', 'true')
      await closeTicket()

      await heading.click({ button: 'right' })
      await expect(treeMenu()).toHaveAttribute('aria-label', 'Aktionen für „Baum, Ticket 01 Ansicht prüfen, 1 läuft“')
      expect(await menuEntries()).toEqual(['Ticket öffnen', 'Neue Session hier starten', 'Zuklappen'])
      await find('[role="menuitem"]=Ticket öffnen').click()
      await expect(details()).toContainText('Ansicht prüfen')
      await closeTicket()

      // Die Session des Tickets bietet es im Menü ebenfalls an.
      await treeRow(sessionTitles.active).click({ button: 'right' })
      expect(await menuEntries()).toContain('Ticket öffnen')
      await keys(Key.Escape)
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
    await expect(find('#session-tree li.kind-ticket')).not.toBeAttached({ timeout: 20_000 })
  })

  // Ein Neustart für zwei gemerkte Zustände: die Breite und den Reiter „Sessions“ (technik/201).
  test('ändert die Breite der Seitenleiste mit Maus und Tastatur; Breite und Reiter „Sessions“ bleiben über einen Neustart', async () => {
    const widthOf = async () => Math.round((await aside().boundingBox()).width)
    const saved = async () => JSON.parse(await readFile(settingsFile, 'utf8').catch(() => '{}')).sidebarWidth
    // Der Reiter gilt je Ordner und bleibt im Profil.
    await showSessions()
    await expect(separator()).toBeVisible()
    expect(await widthOf()).toBe(252)

    await pointer.moveTo(separator())
    await pointer.down()
    await pointer.moveBy(40, 0, { duration: 100 })
    await pointer.moveBy(40, 0, { duration: 100 })
    await pointer.up()
    await waitUntil(async () => (await widthOf()) === 332, {
      timeoutMsg: 'Das Ziehen hat die Breite nicht auf 332 gesetzt.'
    })
    await waitUntil(async () => (await saved()) === 332, {
      timeoutMsg: 'settings.json enthält sidebarWidth 332 nicht.'
    })

    await restartApp()
    await openProject()
    await test.step('Der Reiter „Sessions“ bleibt nach dem Neustart', async () => {
      await expect(tab('sessions')).toHaveAttribute('aria-selected', 'true')
      await expect(find('#session-tree')).toBeVisible()
    })
    await test.step('Die Breite bleibt nach dem Neustart', () =>
      waitUntil(async () => (await widthOf()) === 332, { timeoutMsg: 'Die Breite blieb nach dem Neustart nicht.' }))
    // Der Reiter bleibt im Profil: Den Explorer wieder einstellen, damit die Fälle danach nicht betroffen sind.
    await tab('explorer').click()
    await expect(tab('explorer')).toHaveAttribute('aria-selected', 'true')

    // Pfeil nach rechts: 16 px; Enter: die Voreinstellung.
    await separator().focus()
    await keys(Key.ArrowRight)
    await expect(separator()).toHaveAttribute('aria-valuenow', '348')
    expect(await widthOf()).toBe(348)
    await keys(Key.Enter)
    await expect(separator()).toHaveAttribute('aria-valuenow', '252')
    expect(await widthOf()).toBe(252)
    await waitUntil(async () => (await saved()) === 252, {
      timeoutMsg: 'settings.json enthält sidebarWidth 252 nicht.'
    })
  })
})
