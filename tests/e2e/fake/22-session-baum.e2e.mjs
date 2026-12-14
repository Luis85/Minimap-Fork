// Übrig aus Job 02 (technik/208): `/` im Session-Baum öffnet die Suche (suche/07) und gehört zu Job 10
// „Etwas finden“ (technik/215). Beginnt mit der Startseite als einzigem Fenster (`onlyStartPage`).
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, ensureClaude, expect, find, innerText, keys, test, waitUntil } from '../support/harness.mjs'
import {
  agentsFile,
  backToGrid,
  background,
  childId,
  focusIn,
  goTo,
  openProject,
  root,
  scratch,
  sessionId,
  showSessions,
  transcriptOf,
  treeRow,
  onlyStartPage
} from '../support/session-tree.mjs'

test.describe('Session-Baum (sessions/42)', () => {
  let seededAgents

  test.beforeAll(async () => {
    seededAgents = await readFile(agentsFile, 'utf8')
    await rm(join(root, 'claude-fehlt'), { force: true })
    await onlyStartPage()
    await ensureClaude()
    await openProject()
  })

  test.afterEach(async () => {
    await writeFile(agentsFile, seededAgents)
  })

  test.afterAll(async () => {
    await writeFile(agentsFile, seededAgents)
    await rm(scratch, { recursive: true, force: true })
    await rm(transcriptOf(childId), { force: true })
  })

  test('/ im Baum öffnet die Suche mit „Sessions“: Esc schließt sie, Enter öffnet den Treffer (suche/07)', async () => {
    const appSearch = () => find('dialog.app-search')
    const field = () => find('input[role="combobox"]', appSearch())
    await showSessions()
    // Der Reiter hat kein Suchfeld mehr (Q14).
    await expect(find('#sidebar-panel-sessions input[type="search"]')).not.toBeAttached()
    await goTo('go-sessions')
    await waitUntil(() => focusIn('sessions'), { timeoutMsg: 'Der Fokus steht nicht im Session-Baum.' })
    await keys('/')
    await expect(appSearch()).toBeVisible()
    await expect(find('[role="tab"][aria-selected="true"]', appSearch())).toHaveText('Sessions', innerText)
    await expect(field()).toBeFocused()

    // Esc schließt nur die Suche, der Fokus kommt in den Baum zurück. Der Fall wartet auf diesen
    // Zustand, nicht auf ein Zeitfenster, und hängt so nicht von der Reihenfolge der Dateien ab (technik/174).
    await keys(Key.Escape)
    await expect(appSearch()).not.toBeAttached()
    await waitUntil(() => focusIn('sessions'), { timeoutMsg: 'Nach Esc steht der Fokus nicht im Session-Baum.' })

    // Enter öffnet den Treffer im Vollbild, wie ein Klick im Baum.
    await writeFile(agentsFile, JSON.stringify([...JSON.parse(seededAgents), background(sessionId(3), 'baum42')]))
    await expect(find('li.kind-fold')).not.toBeAttached()
    await keys('/')
    await expect(field()).toBeFocused()
    await keys('startseite')
    await expect(find('[role="option"][aria-selected="true"] .name', appSearch())).toHaveText(
      sessionTitles.finished,
      innerText
    )
    await keys(Key.Enter)
    await expect(appSearch()).not.toBeAttached()
    await expect(find('.terminal-frame .xterm-screen')).toBeVisible()
    await expect(treeRow(sessionTitles.finished)).toHaveAttribute('aria-current', 'true')
    await backToGrid()
  })
})
