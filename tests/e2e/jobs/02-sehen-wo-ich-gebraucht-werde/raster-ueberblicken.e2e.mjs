// Job 02 „Sehen, wo ich gebraucht werde“, Use Case 1 (job.md). Status und Reihenfolge kommen aus
// `agents.json` und den Transkripten von Nordlicht, über Hauptprozess und IPC.
import { projectName, sessionTitles } from '../../fixtures/fixtures.mjs'
import { byRole, expect, findAll, inPage, innerText, page, test } from '../../support/harness.mjs'
import { assetShot, projectCard, readmeShot, windowTitles } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { ausgangslage } from './ausgangslage.mjs'

const question = 'Sollen angeheftete Projekte zuerst erscheinen?'
const tile = (title) => byRole('button', `Session öffnen: ${title}`)

nordlicht(({ openProject, startPage }) => {
  test.describe('Sehen, wo ich gebraucht werde › Im Raster sehen, welche Session mich braucht', () => {
    ausgangslage()

    test('Die wartende Session steht vorn im Raster und zeigt geöffnet ihre Frage', async () => {
      await test.step('Startseite: Nordlicht braucht dich', async () => {
        await startPage()
        await expect(page().getByText('1 Ordner braucht dich', { exact: true })).toBeVisible()
        await assetShot('startseite')
        if (process.env.MINIMAP_E2E_SCREENSHOTS) {
          // Der temporäre Pfad kann den lokalen Benutzernamen enthalten.
          await inPage((name) => {
            // ohne Namen: Der Pfad wird in inPage am DOM verborgen, dort gibt es kein byRole.
            const path = [...document.querySelectorAll('.card .path')].find((el) => el.textContent.endsWith(name))
            if (!path) throw new Error('Pfad der Beispielumgebung fehlt.')
            path.textContent = `/Projekte/${name}`
          }, projectName)
          await readmeShot('startseite')
        }
      })

      await test.step('Karte Nordlicht zeigt drei Sessions', async () => {
        await expect(projectCard()).toContainText('3 Sessions', innerText)
      })

      await test.step('Karte anklicken: Nordlicht im eigenen Fenster, die Startseite ist zu', async () => {
        await openProject()
        // Das README-Bild zeigt den Explorer; der Reiter bleibt je Ordner im Profil.
        await byRole('tab', 'Dateien').click()
        await expect.poll(windowTitles).toEqual([projectName])
      })

      await test.step('Über dem Raster: 1 braucht dich, 1 läuft, nichts Beendetes', async () => {
        await expect(byRole('list', 'Sessions je Status')).toHaveText(
          /^(?!.*beendet).*1 braucht dich.*1 läuft/s,
          innerText
        )
      })

      await test.step('Die wartende Kachel steht vorn, die beendete fehlt', async () => {
        await expect
          .poll(() => findAll('main h2').allInnerTexts())
          .toEqual([sessionTitles.review, sessionTitles.active])
        await readmeShot('session-raster')
      })

      await test.step('Die beendete steht hinter „Beendet (1)“', async () => {
        await expect(byRole('button', /^Beendet \(1\)/)).toBeEnabled()
      })

      await test.step('Wartende Kachel öffnen: ihre Frage steht am Ende des Verlaufs', async () => {
        await tile(sessionTitles.review).click()
        await expect(page().getByLabel('Verlauf', { exact: true })).toContainText(question, innerText)
      })
    })
  })
})
