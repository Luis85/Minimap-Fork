// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 5 (job.md): Die App endet für ein Update von selbst, und das Handy
// arbeitet danach im selben Chat weiter (remote-control/121); eine ältere Seite lädt die neue auf Antippen (123). Den Dienst ersetzt hier die Datei, die er schreibt; jeden
// Grund, der gegen Ruhe spricht, prüft tests/unit/main/quit/calm.test.ts.
import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import { byRole, e2eRoot, expect, restartApp, test, waitUntil } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { windowTitles } from '../../support/shared.mjs'
import { allowStarts, environment, pairPhone, panel, shareComputer, useStartState } from './ausgangslage.mjs'

const folder = join(e2eRoot, 'update')
const request = join(folder, 'vorgemerkt')
const first = 'Prüfe die Navigation.'
const second = 'Und jetzt die Startseite.'
const answer = 'Antwort aus claude'

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Nach einem Update weiterarbeiten', () => {
    useStartState()
    test.afterEach(() => rm(folder, { recursive: true, force: true }))

    // 1. Umgebung öffnen, freigeben, „Beim Start von Minimap aktivieren“, Handy koppeln → „Gekoppelte Geräte“.
    // 2. „Sessions starten erlauben“, Auftrag vom Handy → die Antwort.
    // 3. Update vormerken → die App nimmt es an und endet ohne Rückfrage.
    // 4. App startet → das Fenster von Nordlicht geht ohne Klick auf.
    // 5. Zweiter Auftrag auf dem Handy → beide Aufträge und die neue Antwort im selben Chat.
    test('Die App endet für das Update von selbst; danach schreibt das Handy im selben Chat weiter', async () => {
      // Die App sieht alle zehn Sekunden nach und verlangt zweimal Ruhe; dazu kommen zwei Starts.
      test.setTimeout(120_000)
      const env = { ...environment.env, MINIMAP_UPDATE_FOLDER: folder }

      const { phone, port } = await test.step('Freigeben, mit der App einschalten und das Handy koppeln', async () => {
        await mkdir(folder, { recursive: true })
        await restartAndOpenProject({ env })
        const share = await shareComputer()
        await byRole('checkbox', 'Beim Start von Minimap aktivieren', panel()).click()
        const paired = await pairPhone(share)
        await expect(panel()).toContainText('Gekoppelte Geräte')
        return { phone: paired, port: new URL(share.url).port }
      })

      await test.step('Auftrag vom Handy: die Antwort steht dort', async () => {
        await allowStarts()
        await byRole('textbox', 'Auftrag', phone.page).fill(first)
        await byRole('button', 'Senden', phone.page).click()
        await expect(phone.page.getByText(answer).first()).toBeVisible()
      })

      await test.step('Update vorgemerkt: Die App nimmt es an und endet von selbst', async () => {
        await writeFile(request, 'neuer Stand')
        await waitUntil(() => !existsSync(request), {
          timeout: 45_000,
          timeoutMsg: 'Die App nahm das Update nicht an.'
        })
        await restartApp({ afterExit: true, env: { ...env, MINIMAP_E2E_REMOTE_PORT: port } })
        expect(existsSync(request)).toBe(false)
      })

      await test.step('Das Projekt ist ohne Klick wieder offen', async () => {
        await expect.poll(windowTitles).toEqual([expect.stringContaining(projectName)])
      })

      await test.step('Zweiter Auftrag auf dem Handy: derselbe Chat antwortet', async () => {
        await byRole('textbox', 'Nachricht', phone.page).fill(second)
        await byRole('button', 'Senden', phone.page).click()
        const history = byRole('log', first, phone.page)
        await expect(history).toContainText(second)
        await expect(history.getByText(answer)).toHaveCount(2)
      })
    })

    // 1. Umgebung öffnen, freigeben, Handy koppeln; seine Seite nennt eine ältere Fassung → „Neue Fassung der Seite“.
    // 2. „Sessions starten erlauben“, Auftrag vom Handy → die Antwort; der Hinweis steht noch, die Seite lud nicht neu.
    // 3. Text eintippen, Hinweis antippen, „Neu laden“ → derselbe Chat, der Text steht im Eingabefeld, der Auftrag ging einmal ab.
    test('Eine ältere Seite lädt auf Antippen die neue; Chat und angefangener Text bleiben', async () => {
      const page = await test.step('Koppeln: Die ältere Seite nennt die neue Fassung', async () => {
        await restartAndOpenProject(environment)
        const { page } = await pairPhone(await shareComputer())
        await allowStarts()
        // Nur beim nächsten Laden: Die Seite hält sich für älter, als der Rechner sie ausliefert.
        await page.addInitScript(() => {
          if (sessionStorage.getItem('e2e-aelter')) return
          sessionStorage.setItem('e2e-aelter', 'ja')
          document.addEventListener(
            'readystatechange',
            () => void (document.documentElement.dataset.version = 'aelter'),
            { once: true }
          )
        })
        await page.reload()
        await expect(byRole('button', 'Neue Fassung der Seite', page)).toBeVisible()
        return page
      })

      await test.step('Auftrag vom Handy: Die Seite lädt nicht von selbst neu', async () => {
        await byRole('textbox', 'Auftrag', page).fill(first)
        await byRole('button', 'Senden', page).click()
        await expect(byRole('log', first, page).getByText(answer)).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('data-version', 'aelter')
      })

      await test.step('„Neu laden“: derselbe Chat, der Text bleibt, nichts geht doppelt ab', async () => {
        await byRole('textbox', 'Nachricht', page).fill(second)
        await byRole('button', 'Neue Fassung der Seite', page).click()
        await byRole('button', 'Neu laden', page).click()
        await expect(page.locator('html')).toHaveAttribute('data-version', /^[0-9a-f]{16}$/)
        await expect(byRole('textbox', 'Nachricht', page)).toHaveValue(second)
        const history = byRole('log', first, page)
        await expect(history.getByText(answer)).toHaveCount(1)
        await expect(history).not.toContainText(second)
        await expect(byRole('button', 'Neue Fassung der Seite', page)).toBeHidden()
      })
    })
  })
})
