// Job 03 „Mit einer Session arbeiten“, Use Case 5 (job.md). Das nachgebaute `claude attach`
// (tests/e2e/fixtures/terminal-fixture.cjs) gibt mit `scheitert…` vor dem ersten Bild mit einem Grund auf
// und endet mit `kaputt…` mit Code 1, sobald seine Mitschrift fehlt. Jeder Start legt die Mitschrift neu an:
// Daran zeigt sich, dass die App neu angehängt hat. Für `helfer…` legt es bei jedem Start eine Zeile in
// `eingabe-<attachId>.spawns` ab, mit seiner PID und dem Zustand der vorigen (`process.kill(pid, 0)`).
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, find, findAll, inPage, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { isWindows, readmeShot } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import {
  attachRunning,
  useStartState,
  forgetReceived,
  openTile,
  received,
  sessionTitle,
  startSteps,
  terminalInput,
  terminalText,
  tileOf
} from './ausgangslage.mjs'

const reason = 'Fehler: keine Verbindung, später erneut versuchen…'
const notice = 'Verbindung zu den Terminals war kurz weg'
const spawnsFile = (attachId) => join(e2eRoot, `eingabe-${attachId}.spawns`)
/** Die Starts des nachgebauten `attach` für `attachId`: PID und was beim Start aus der vorigen PID wurde. */
const spawns = async (attachId) =>
  (await readFile(spawnsFile(attachId), 'utf8').catch(() => ''))
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Wenn das Anhängen scheitert', () => {
    const { runInBackground, attachStarted } = useStartState()
    const helpers = ['helfer0', 'helfer1', 'helfer2']
    const forgetSpawns = () => Promise.all(helpers.map((attachId) => rm(spawnsFile(attachId), { force: true })))
    test.afterEach(forgetSpawns)

    test('Kachel und Vollbild nennen den Grund; „Erneut versuchen“ hängt neu an', async () => {
      const attachId = 'scheitert03'

      await test.step('Umgebung Nordlicht öffnen', async () => {
        await runInBackground(attachId)
        await openProject()
        await expect(find('[role="alert"]', tileOf(sessionTitle))).toContainText('Verbinden gescheitert')
        await readmeShot('kachel-gescheitert')
      })

      await test.step('„Erneut versuchen“ auf der Kachel', async () => {
        await forgetReceived(attachId)
        await byRole('button', 'Erneut versuchen', tileOf(sessionTitle)).click()
        await expect.poll(() => attachRunning(attachId)).toBe(true)
      })

      await test.step('Das Raster bleibt, die Kachel meldet wieder den Fehler', async () => {
        await expect(find('[role="alert"]', tileOf(sessionTitle))).toContainText('Verbinden gescheitert')
      })

      await test.step('Kachel öffnen', async () => {
        await openTile(sessionTitle).click()
        await expect(startSteps()).toContainText(reason)
      })

      await test.step('Der Grund aus attach steht am Schritt, ohne „Attaching…“', async () => {
        await expect(startSteps()).toContainText('(Code 2)')
        await expect(startSteps()).not.toContainText('Attaching')
        await readmeShot('anhaengen-gescheitert')
      })

      await test.step('„Erneut versuchen“ am Schritt', async () => {
        await forgetReceived(attachId)
        await byRole('button', 'Erneut versuchen', startSteps()).click()
        await expect.poll(() => attachRunning(attachId)).toBe(true)
      })

      await test.step('Wieder der Grund und „Erneut versuchen“', async () => {
        await expect(byRole('button', 'Erneut versuchen', startSteps())).toBeVisible()
        await expect(startSteps()).toContainText(reason)
      })
    })

    test('„Neu verbinden“ hängt wieder an, nachdem attach mit Code 1 endete', async () => {
      const attachId = 'kaputt03'
      const ended = () => find('[role="alert"]*=Code 1')

      await test.step('Umgebung Nordlicht öffnen, Kachel der Session öffnen', async () => {
        await runInBackground(attachId)
        await openProject()
        await attachStarted(attachId)
        await openTile(sessionTitle).click()
        await expect.poll(() => terminalText()).toContain('Gleich Schluss.')
        // Erst wenn das Bild steht, endet attach nach dem ersten Bild und nicht am Schritt.
        await expect(startSteps()).not.toBeAttached()
      })

      await test.step('attach endet mit Code 1', async () => {
        await forgetReceived(attachId)
        await expect(ended()).toBeVisible()
        await readmeShot('vollbild-beendet')
      })

      await test.step('„Neu verbinden“', async () => {
        await byRole('button', 'Neu verbinden').click()
        await expect.poll(() => attachRunning(attachId)).toBe(true)
      })

      await test.step('Das Terminal läuft wieder, ohne Meldung', async () => {
        await expect(ended()).not.toBeAttached()
        await expect(terminalInput()).toBeAttached()
      })
    })

    // Nur unter Windows laufen die Terminals in einem eigenen Helfer.
    ;(isWindows ? test : test.skip)(
      'Nach einem Absturz des Helfers hängt jede Kachel von selbst wieder an, mit einem Hinweis',
      async () => {
        const running = helpers.map((attachId, index) => ({
          attachId,
          sessionId: `00000000-0000-4000-8000-00000000030${index}`,
          name: `Helfer ${index}`
        }))
        const allRunning = async () =>
          (await Promise.all(running.map(({ attachId }) => attachRunning(attachId)))).every(Boolean)
        /** Jede der drei Kacheln zeigt ihr Terminal, ohne Fläche darüber. */
        const allShown = () =>
          inPage(
            (titles) =>
              titles.every((title) => {
                const tile = [...document.querySelectorAll('article')].find((article) =>
                  article.querySelector(`[aria-label="Session öffnen: ${title}"]`)
                )
                // ohne Namen: Ob xterm zeichnet, zeigen nur seine Klassen.
                return !!tile?.querySelector('.host:not(.waiting) .xterm-screen') && !tile.querySelector('.surface')
              }),
            running.map(({ name }) => name)
          )
        const windowNotice = () => findAll('[role="status"]').filter({ hasText: notice })

        await test.step('Umgebung Nordlicht öffnen', async () => {
          await forgetSpawns()
          await runInBackground(...running)
          await openProject()
          await expect.poll(allRunning).toBe(true)
          await expect.poll(allShown, { timeout: 30_000 }).toBe(true)
        })

        await test.step('Der Helfer der Terminals stürzt ab', async () => {
          await Promise.all(running.map(({ attachId }) => forgetReceived(attachId)))
          // Wie oft der Hinweis erscheint: Er soll einmal kommen, nicht je Terminal.
          await inPage((notice) => {
            window.minimapNotices = 0
            let shown = false
            const observer = new MutationObserver(() => {
              // ohne Namen: Der Stapel der Hinweise hat keine Rolle, der Beobachter braucht das Element.
              const now = !!document.querySelector('.operation-stack .window-notice')?.textContent?.includes(notice)
              if (now && !shown) window.minimapNotices += 1
              shown = now
            })
            observer.observe(document.body, { childList: true, subtree: true, characterData: true })
          }, notice)
          expect(await host.process.kill('Minimap ConPTY')).toBe(true)
          await expect(windowNotice()).toBeVisible()
        })

        await test.step('Jedes attach startet von selbst neu, das vorige lebt nicht mehr', async () => {
          await expect.poll(allRunning, { timeout: 30_000 }).toBe(true)
          for (const attachId of helpers) {
            // Zwei Starts: der erste, dann der neue, als die PID des ersten schon weg war (ESRCH).
            const history = await spawns(attachId)
            expect(history.map(({ state }) => state)).toEqual(['erstes', 'ESRCH'])
            expect(history[0].pid).not.toBe(history[1].pid)
            // Das neue attach bekam nichts geschickt, auch keine Antworten aus der alten Verbindung.
            expect(await received(attachId)).toBe('')
          }
        })

        await test.step('Jede Kachel zeigt wieder ihr Terminal', async () => {
          await expect.poll(allShown, { timeout: 30_000 }).toBe(true)
        })

        await test.step('Der Hinweis kam einmal; „Schließen“', async () => {
          expect(await inPage(() => window.minimapNotices)).toBe(1)
          await byRole('button', 'Schließen', windowNotice()).click()
          await expect(windowNotice()).not.toBeAttached()
        })
      }
    )
  })
})
