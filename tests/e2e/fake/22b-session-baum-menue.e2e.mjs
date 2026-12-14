// Übrig aus Job 02 (technik/208): „Tickets: Klick auf den Titel …“ gehört zu Job 07 (technik/212) und geht an
// technik/218. Die Hilfen stehen in tests/e2e/support/session-tree.mjs.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, ensureClaude, expect, find, keys, test } from '../support/harness.mjs'
import {
  agentsFile,
  goTo,
  menuEntries,
  openProject,
  root,
  scratch,
  seedTicket,
  showSessions,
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
})
