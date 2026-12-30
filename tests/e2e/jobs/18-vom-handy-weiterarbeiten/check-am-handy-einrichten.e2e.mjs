// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 11 (job.md, checks/14). Der Agent ist ein MCP-Client aus dem
// Testprozess mit einem benannten Client-Token. Echt sind Endpunkt, Tor, Zugriff, Freigabe, Automatik, die Kopplung, die
// Handyseite und der Lauf des Skripts. Einen Pull Request gibt es hier nicht: git und Plattform sind in Nordlicht
// aufgezeichnet; dass ein neuer Pull Request den Check startet, prüft tests/unit/main/app/pull-request-autopilot/.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../../support/driver.mjs'
import { byRole, expect, inPage, test, waitUntil } from '../../support/harness.mjs'
import { callAsClient, freePort } from '../../support/mcp-endpoint.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project } from '../../support/shared.mjs'
import { setSettings } from '../../support/start-state.mjs'
import { allowControl, allowStarts, environment, pairPhone, shareComputer, useStartState } from './ausgangslage.mjs'

const clientName = 'E2E-Agent'
const folder = join(project, 'pruefen')
const checks = join(project, '.minimap', 'checks')
/** Die Ansicht liest alle 20 Sekunden neu. */
const nextLook = { timeout: 30_000 }

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Mit einem Agenten einen Check einrichten, ohne an den Rechner zu gehen', () => {
    useStartState()
    let clientId

    test.beforeEach(async () => {
      await mkdir(folder, { recursive: true })
      await writeFile(join(folder, 'lint.mjs'), "console.log('Lint ohne Fehler')\n")
    })
    test.afterEach(async () => {
      if (clientId) await host.clientTokens.revoke(clientId).catch(() => undefined)
      clientId = undefined
      await inPage(() => window.minimap.mcpEndpoint.stop()).catch(() => undefined)
      await setSettings({ mcpEndpointPort: 47615 }).catch(() => undefined)
      for (const path of [folder, checks]) await rm(path, { recursive: true, force: true })
    })

    // 1. Nordlicht öffnen, Handy koppeln, „Freigaben und Terminaleingaben“ und „Sessions starten“ erlauben.
    // 2. Einstellungen → „Checks“ → „Noch keine Checks“. Der Agent will „lint“ anlegen → `access-pending`.
    // 3. „E2E-Agent möchte Checks bearbeiten“ → „Zugriff erteilen“ → „Ja, erteilen“ → der Agent legt ihn an.
    // 4. „Lint · Freigabe fehlt“ → „Inhalt prüfen“ → das Skript; „Freigeben“, „Ja, freigeben“.
    // 5. „Von selbst starten“ → Rückfrage; „Ja, einschalten“ → der Schalter steht auf an. „Neuer Commit“ → Rückfrage nennt
    //    beide Ereignisse; „Ja, einschalten“ → an. „Neuer Pull Request“ aus → gilt ohne Rückfrage; die Datei bleibt gleich.
    // 6. „Jetzt starten“ → „Bestanden“; der Agent liest dasselbe Ergebnis.
    // 7. Zurück zur Liste → „Lint“ steht unter „Laufen bei Pull Requests“.
    // 8. Der Agent legt „Startseite ansehen“ mit `confirm` an; freigeben wie in 4. Er startet sie → am Handy „Zu prüfen“ mit
    //    dem Text; sein Versuch zu antworten → `human-only`, sie wartet weiter.
    // 9. Notiz schreiben, „Durchgefallen“ → Rückfrage; „Durchgefallen“ → der Agent liest `failed` und `manual`.
    test('Zugriff, Freigabe, Automatik und Lauf gehen am Handy; der Agent legt den Check an', async () => {
      const port = await freePort()
      let token = ''
      /** @returns {Promise<any>} */
      const call = async (operation, input = {}) =>
        (await callAsClient(port, token, 'call-operation', { operation, input })).structured
      const text = 'title: Lint\nrun: pruefen/lint.mjs\non: [opened]\n'
      const save = () => call('checks.save', { name: 'lint', text, revision: null })

      const phone = await test.step('Nordlicht öffnen und das Handy mit beiden Rechten koppeln', async () => {
        await restartAndOpenProject(environment)
        await setSettings({ mcpEndpointPort: port })
        expect(await inPage(() => window.minimap.mcpEndpoint.start())).toEqual({ state: 'running', port })
        const created = await host.clientTokens.create(clientName, project)
        expect(created).toHaveProperty('token')
        if (!('reason' in created)) {
          token = created.token
          clientId = created.entry.clientId
        }
        const paired = await pairPhone(await shareComputer())
        await allowControl()
        await allowStarts()
        return paired
      })
      const { page } = phone

      await test.step('Einstellungen, „Checks“: noch keiner; der Agent bittet um Zugriff', async () => {
        await page.getByRole('navigation').getByRole('button', { name: 'Einstellungen' }).click()
        await byRole('button', 'Checks', page).click()
        await expect(page.getByText('Noch keine Checks')).toBeVisible()
        expect(await save()).toMatchObject({ ok: false, reason: 'access-pending' })
      })

      await test.step('Zugriff erteilen: Erst nach der Rückfrage darf der Agent den Check anlegen', async () => {
        await byRole('button', /^E2E-Agent möchte Checks bearbeiten/, page).click(nextLook)
        await expect(page.getByText('Danach darf E2E-Agent')).toBeVisible()
        await byRole('button', 'Zugriff erteilen', page).click()
        expect(await save()).toMatchObject({ ok: false, reason: 'access-pending' })
        await byRole('button', 'Ja, erteilen', page).click()
        await expect(page.getByRole('status').filter({ hasText: 'Zugriff erteilt.' })).toBeAttached()
        expect(await save()).toMatchObject({ ok: true })
        expect(await readFile(join(checks, 'lint.yaml'), 'utf8')).toBe(text)
      })

      await test.step('Den Inhalt prüfen und freigeben', async () => {
        await byRole('button', /^Lint.*Freigabe fehlt/, page).click(nextLook)
        await byRole('button', 'Inhalt prüfen', page).click()
        await expect(page.getByText('Lint ohne Fehler')).toBeVisible()
        await byRole('button', 'Freigeben', page).click()
        expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
        await byRole('button', 'Ja, freigeben', page).click()
        await expect(page.getByText('Für diesen Inhalt freigegeben')).toBeVisible()
      })

      await test.step('Die Automatik einschalten', async () => {
        const automatic = byRole('switch', 'Von selbst starten', page)
        await automatic.click()
        await expect(automatic).toHaveAttribute('aria-checked', 'false')
        await byRole('button', 'Ja, einschalten', page).click()
        await expect(automatic).toHaveAttribute('aria-checked', 'true')
        const commits = byRole('switch', 'Neuer Commit', page)
        const opened = byRole('switch', 'Neuer Pull Request', page)
        await commits.click()
        await expect(page.getByText('Von selbst starten bei: Neuer Pull Request, Neuer Commit?')).toBeVisible()
        await expect(commits).toHaveAttribute('aria-checked', 'false')
        await byRole('button', 'Ja, einschalten', page).click()
        await expect(commits).toHaveAttribute('aria-checked', 'true')
        await opened.click()
        await expect(opened).toHaveAttribute('aria-checked', 'false')
        await expect(automatic).toHaveAttribute('aria-checked', 'true')
        expect(await readFile(join(checks, 'lint.yaml'), 'utf8')).toBe(text)
      })

      await test.step('Starten: Der Check besteht, auch für den Agenten', async () => {
        await byRole('button', 'Jetzt starten', page).click()
        await expect(page.getByText('Bestanden').first()).toBeVisible(nextLook)
        await waitUntil(async () => {
          const { result } = await call('checks.results', { name: 'lint' })
          return result?.results[0]?.state === 'passed'
        })
      })

      await test.step('In der Liste läuft er bei Pull Requests', async () => {
        await byRole('button', 'Zurück', page).click()
        await expect(byRole('heading', 'Laufen bei Pull Requests', page)).toBeVisible()
        await expect(byRole('button', /^Lint.*Bestanden/, page)).toBeVisible()
      })

      await test.step('Eine Sichtprüfung: Der Agent legt sie an, entscheiden kann er sie nicht', async () => {
        const sight = 'title: Startseite ansehen\nconfirm: Sind alle Knöpfe auf der Startseite ganz zu sehen?\n'
        expect(await call('checks.save', { name: 'sicht', text: sight, revision: null })).toMatchObject({ ok: true })
        await byRole('button', /^Startseite ansehen.*Freigabe fehlt/, page).click(nextLook)
        await byRole('button', 'Inhalt prüfen', page).click()
        await byRole('button', 'Freigeben', page).click()
        await byRole('button', 'Ja, freigeben', page).click()
        await expect(page.getByText('Für diesen Inhalt freigegeben')).toBeVisible()
        const { result } = await call('checks.run', { name: 'sicht' })
        const run = result?.run
        await expect(byRole('button', 'Durchgefallen', page)).toBeVisible(nextLook)
        await expect(page.getByText('Sind alle Knöpfe auf der Startseite ganz zu sehen?')).toBeVisible()
        const answer = { runId: run, sequence: 1, invocationId: 1, questionId: 'x', answer: 'accept' }
        expect(await call('workflows.answer', answer)).toMatchObject({ ok: false, reason: 'human-only' })
        expect((await call('checks.results', { run })).result.results[0]).toMatchObject({ state: 'held', manual: true })
      })

      await test.step('Der Mensch entscheidet am Handy, und der Agent liest das eine Ergebnis', async () => {
        await page.getByLabel('Notiz (freiwillig)').fill('Der Knopf „Speichern“ ist abgeschnitten.')
        await byRole('button', 'Durchgefallen', page).click()
        await expect(page.getByText('Als „Durchgefallen“ eintragen?')).toBeVisible()
        await byRole('button', 'Durchgefallen', page).click()
        await waitUntil(async () => {
          const { result } = await call('checks.results', { name: 'sicht' })
          return result?.results[0]?.state === 'failed'
        })
        const { result } = await call('checks.results', { name: 'sicht' })
        expect(result.results).toHaveLength(1)
        expect(result.results[0]).toMatchObject({ manual: true })
        await expect(byRole('button', 'Jetzt starten', page)).toBeVisible(nextLook)
        await expect(page.getByText('Durchgefallen').first()).toBeVisible(nextLook)
        expect(phone.errors(), 'Fehler auf der Konsole der Handyseite').toEqual([])
      })
    })
  })
})
