// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 5 (job.md): Die App endet für ein Update von selbst, und das Handy
// arbeitet danach im selben Chat weiter (remote-control/121). Den Dienst ersetzt hier die Datei, die er schreibt; jeden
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
  })
})
