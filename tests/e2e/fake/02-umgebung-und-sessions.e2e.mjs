// Übrig aus Job 02 (technik/208): Diese Fälle gehören zu anderen Jobs und warten auf deren Tickets.
// „hält den Tastaturfokus im schmalen Explorer …“ → Job 04 (technik/210); „schließt mit Esc nur die
// Rückfrage zum Beenden …“ → Job 12 (technik/217).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { lastReply, projectName, sessionTitles } from '../fixtures/fixtures.mjs'
import { Key, expect, find, inPage, innerText, keys, test, waitUntil, e2eRoot } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import {
  project,
  explorerRow,
  backToGrid,
  listBack,
  listEntry,
  endedButton,
  expectWindows
} from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test('hält den Tastaturfokus im schmalen Explorer und führt ihn beim Zurückgehen ins Raster', async () => {
    await openProject()
    await host.viewport.set(650, 760)
    const toggle = () => find('.sidebar-toggle')
    const tree = () => find('#environment-explorer [role="tree"]')
    const preview = () => find('.file-preview [aria-label="Inhalt der Datei"]')
    try {
      await toggle().click()
      // Der Fokus steht gleich im Baum: Pfeiltasten und Tippen wirken sofort (dateien/23).
      await expect(tree()).toBeFocused()
      await inPage(() => document.querySelector('.new-session').focus())
      // Der Rest des Fensters ist `inert`: Der Fokus bleibt im Baum.
      await expect(tree()).toBeFocused()

      // Die Suche steht in der Titelzeile (app-rahmen/28), die bei offener Schublade `inert` ist: Das Kürzel (der Eintrag im Menü) öffnet sie.
      await host.menu.click(['Datei', 'Datei suchen …'], { window: projectName })
      await expect(find('dialog.app-search input')).toBeFocused()
      await keys(Key.Escape)
      await expect(toggle()).toHaveAttribute('aria-expanded', 'true')

      // Ein Klick auf eine Datei im Feld macht ihr Feld aktiv (app-rahmen/39).
      await explorerRow('README.md').click()
      await expect(toggle()).toHaveAttribute('aria-expanded', 'false')
      await expect(preview()).toBeFocused()
      await toggle().click()
      await explorerRow('README.md').click()
      await expect(toggle()).toHaveAttribute('aria-expanded', 'false')
      await expect(preview()).toBeFocused()

      await backToGrid()
      const archive = () => find('button*=Archiv (')
      await archive().click()
      await expect(find('.archive h1')).toBeFocused()
      await listBack().click()
      await expect(archive()).toBeFocused()
    } finally {
      await host.viewport.clear()
    }
  })

  test('schließt mit Esc nur die Rückfrage zum Beenden, die Leseansicht bleibt (app-rahmen/34)', async () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    try {
      // Die arbeitende Session läuft im Hintergrund statt in einem Terminal: Nur dann fragt Beenden.
      const sessionId = '00000000-0000-4000-8000-000000000002'
      const background = {
        sessionId,
        id: 'demo0034',
        kind: 'background',
        status: 'busy',
        cwd: project,
        startedAt: Date.now()
      }
      await writeFile(
        agentsFile,
        JSON.stringify([...JSON.parse(agents).filter((agent) => agent.sessionId !== sessionId), background])
      )
      await openProject()
      await endedButton().click()
      await find('button.title', listEntry(sessionTitles.finished)).click()
      await expect(find(`h1=${sessionTitles.finished}`)).toBeVisible()
      // Der Hauptprozess liest `agents.json` nur alle 2 s; ein wiederverwendetes Fenster kennt noch den alten Stand.
      // Das Fenster hängt sich gleich selbst an (stores/terminals.ts, syncWithSessions): Dann heißt der Ort `app`.
      // Für die Rückfrage zählt beides (shared/session.ts, runsInBackground).
      await waitUntil(
        () =>
          inPage(
            async (id) =>
              (await window.minimap.sessions.list()).sessions.some(
                (session) =>
                  session.id === id &&
                  session.status === 'running' &&
                  (session.location === 'background' || session.location === 'app')
              ),
            sessionId
          ),
        { timeoutMsg: 'Der Hauptprozess sieht die Session nicht im Hintergrund laufen.' }
      )
      await host.quit()
      const question = find('dialog.quit-question')
      await expect(question).toBeVisible()
      await keys(Key.Escape)
      await expect(question).not.toBeAttached()
      await expectWindows(projectName)
      await expect(find(`h1=${sessionTitles.finished}`)).toBeVisible()
      await expect(find('[aria-label="Verlauf"]')).toContainText(lastReply, innerText)
      await backToGrid()
    } finally {
      await writeFile(agentsFile, agents)
    }
  })
})
