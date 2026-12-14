// Übrig aus Job 02 (technik/208), für die Tickets anderer Jobs: „Tickets: Klick auf den Titel …“ → Job 07
// (technik/212), „Strg+F öffnet die Suche …“ → Job 10 (technik/215), „ändert die Breite der Seitenleiste …“
// → Job 06 (technik/211). Die Hilfen stehen in tests/e2e/support/session-tree.mjs.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import {
  Key,
  ensureClaude,
  expect,
  find,
  innerText,
  keys,
  pointer,
  restartApp,
  test,
  waitUntil
} from '../support/harness.mjs'
import {
  agentsFile,
  aside,
  backToGrid,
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

  test('Strg+F öffnet die Suche mit „Sessions“; im Feature Backlog fokussiert es den Filter der Seite, aus der Seitenleiste die Suche (suche/07, Q13)', async () => {
    const ctrlF = () => keys(process.platform === 'darwin' ? Key.Meta : Key.Control, 'f')
    const appSearch = () => find('dialog.app-search')
    // Aus dem Raster, mit dem Explorer offen: die Suche unter „Sessions“; der Reiter bleibt.
    await tab('explorer').click()
    await find('h1=Sessions').click()
    await ctrlF()
    await expect(appSearch()).toBeVisible()
    await expect(find('[role="tab"][aria-selected="true"]', appSearch())).toHaveText('Sessions', innerText)
    await expect(tab('explorer')).toHaveAttribute('aria-selected', 'true')
    await keys(Key.Escape)
    await expect(appSearch()).not.toBeAttached()

    // Im Feature Backlog fokussiert Strg+F den Filter der Seite (das Suchfeld gibt es erst mit einem Feature);
    // mit dem Fokus in der Seitenleiste öffnet es die Suche unter „Sessions“ (abgenommener Klickdummy).
    try {
      await seedTicket()
      await goTo('go-features')
      const heading = find('h1#features-title')
      const featureSearch = find('main input[type="search"]')
      await expect(heading).toBeVisible()
      await expect(featureSearch).toBeVisible({ timeout: 20_000 })
      await heading.click()
      await ctrlF()
      await expect(featureSearch).toBeFocused()
      await tab('explorer').click()
      await ctrlF()
      await expect(appSearch()).toBeVisible()
      await expect(find('[role="tab"][aria-selected="true"]', appSearch())).toHaveText('Sessions', innerText)
      await keys(Key.Escape)
      await expect(appSearch()).not.toBeAttached()
      await backToGrid()
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
    // Erst wenn die Überschrift des Tickets weg ist, steht der Baum still für den nächsten Fall.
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
