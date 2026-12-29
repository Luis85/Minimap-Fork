// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 3 (job.md, checks/09, checks/11). Der Agent ist ein MCP-Client aus dem
// Testprozess mit einem benannten Client-Token. Echt sind Endpunkt, Tor, die Bitte in Fenster und Handyseite, die
// Kopplung und der Lauf des Skripts.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../../support/driver.mjs'
import { byRole, expect, find, inPage, test, waitUntil } from '../../support/harness.mjs'
import { callAsClient, freePort } from '../../support/mcp-endpoint.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { project, sidebarTab } from '../../support/shared.mjs'
import { setSettings } from '../../support/start-state.mjs'
import { environment, pairPhone, panel, shareComputer, useStartState } from './ausgangslage.mjs'

const clientName = 'E2E-Agent'
const folder = join(project, 'pruefen')
const checks = join(project, '.minimap', 'checks')
const access = () => byRole('region', 'Zugriff erteilen')
const dialog = () => byRole('dialog', /freigeben\?$/)
const writeScript = (text) => writeFile(join(folder, 'lint.mjs'), `console.log('${text}')\n`)

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Einen Check freigeben, um den ein Agent bittet', () => {
    useStartState()
    let clientId

    test.beforeEach(async () => {
      await mkdir(folder, { recursive: true })
      await writeScript('Lint ohne Fehler')
    })
    test.afterEach(async () => {
      if (clientId) await host.clientTokens.revoke(clientId).catch(() => undefined)
      clientId = undefined
      await inPage(() => window.minimap.mcpEndpoint.stop()).catch(() => undefined)
      await setSettings({ mcpEndpointPort: 47615 }).catch(() => undefined)
      for (const path of [folder, checks]) await rm(path, { recursive: true, force: true })
    })

    // 1. Nordlicht öffnen; der Agent legt „lint“ an und startet ihn → `denied`, und er bittet um die Freigabe.
    // 2. Workflows am Rechner → die Bitte; „Prüfen“ → Grund, Rechte und Skript; „Freigeben“ → der Check besteht, obwohl in
    //    Nordlicht Sessions offen sind (ADR 0024).
    // 3. Das Skript ändert sich → wieder `denied`, der Agent bittet erneut.
    // 4. Handy koppeln → keine Bitte. „Freigaben und Terminaleingaben erlauben“ → sie steht über den Sessions.
    // 5. Bitte auf dem Handy öffnen → die Änderung am Skript. „Freigeben“ → „Wirklich freigeben?“, noch ist nichts erteilt.
    // 6. „Ja, freigeben“ → „Freigegeben.“; der Agent startet den Check, er besteht.
    test('Der Check läuft erst nach der Freigabe am Rechner und nach einer Änderung erst nach der am Handy', async () => {
      const port = await freePort()
      let token = ''
      /** @returns {Promise<any>} */
      const call = async (operation, input = {}) =>
        (await callAsClient(port, token, 'call-operation', { operation, input })).structured
      const ask = async (reason) => {
        const { result } = await call('checks.inspect', { name: 'lint' })
        return call('workflows.request-grant', { ...result.workflow, reason })
      }
      const passes = async (output) => {
        const started = await call('checks.run', { name: 'lint' })
        expect(started).toMatchObject({ ok: true })
        await waitUntil(
          async () => {
            const { result } = await call('checks.results', { run: started.result.run })
            return result?.results[0]?.state === 'passed' && result.results[0].output.includes(output)
          },
          { timeout: 30_000, timeoutMsg: 'Der Check bestand nicht.' }
        )
      }

      await test.step('Der Agent legt den Check an; ohne Freigabe läuft er nicht, und der Agent bittet darum', async () => {
        await restartAndOpenProject(environment)
        await setSettings({ mcpEndpointPort: port })
        expect(await inPage(() => window.minimap.mcpEndpoint.start())).toEqual({ state: 'running', port })
        const created = await host.clientTokens.create(clientName, project)
        expect(created).toHaveProperty('token')
        if ('reason' in created) return
        token = created.token
        clientId = created.entry.clientId
        const text = 'title: Lint\nrun: pruefen/lint.mjs\n'
        const save = () => call('checks.save', { name: 'lint', text, revision: null })
        expect(await save()).toMatchObject({ ok: false, reason: 'access-pending' })
        await byRole('button', `${clientName} fragt an`, find('[data-access-status]')).click()
        await byRole('button', 'Erteilen', access()).click()
        await expect(access()).toHaveCount(0)
        expect(await save()).toMatchObject({ ok: true })
        expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
        expect(await ask('Ich prüfe meine Änderung vor dem Push.')).toMatchObject({ ok: true })
      })

      await test.step('Am Rechner: Bitte prüfen und freigeben, der Check besteht', async () => {
        await sidebarTab('workflows').click()
        await byRole('button', '„Lint“ prüfen', find('main')).click()
        await expect(dialog()).toContainText('Ich prüfe meine Änderung vor dem Push.')
        await expect(dialog()).toContainText('Vollzugriff')
        await expect(dialog()).toContainText('Lint ohne Fehler')
        await byRole('button', 'Freigeben', dialog()).click()
        await expect(dialog()).not.toBeAttached()
        await passes('Lint ohne Fehler')
      })

      await test.step('Das geänderte Skript braucht eine neue Freigabe', async () => {
        await writeScript('Lint mit neuer Regel')
        expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
        expect(await ask('Das Skript prüft jetzt eine Regel mehr.')).toMatchObject({ ok: true })
      })

      const phone = await test.step('Das Handy zeigt die Bitte erst mit dem Recht dazu', async () => {
        const paired = await pairPhone(await shareComputer())
        await expect(byRole('heading', 'Sessions', paired.page)).toBeVisible()
        await expect(byRole('heading', 'Bitten um Freigabe', paired.page)).not.toBeAttached()
        await byRole('checkbox', 'Freigaben und Terminaleingaben erlauben', panel()).click()
        await expect(byRole('heading', 'Bitten um Freigabe', paired.page)).toBeVisible()
        return paired
      })

      await test.step('Am Handy: Änderung ansehen, „Freigeben“ fragt nach, noch ist nichts erteilt', async () => {
        await byRole('button', /E2E-Agent bittet um Freigabe/, phone.page).click()
        await expect(phone.page.getByText('Das Skript prüft jetzt eine Regel mehr.')).toBeVisible()
        await expect(phone.page.getByText('Lint mit neuer Regel')).toBeVisible()
        await byRole('button', 'Freigeben', phone.page).click()
        await expect(phone.page.getByText('Wirklich freigeben?')).toBeVisible()
        expect(await call('checks.run', { name: 'lint' })).toMatchObject({ ok: false, reason: 'denied' })
      })

      await test.step('„Ja, freigeben“: Der Check besteht mit dem neuen Skript', async () => {
        await byRole('button', 'Ja, freigeben', phone.page).click()
        await expect(phone.page.getByText('Freigegeben.')).toBeVisible()
        await expect(byRole('heading', 'Bitten um Freigabe', phone.page)).not.toBeAttached()
        await passes('Lint mit neuer Regel')
        expect(phone.errors(), 'Fehler auf der Konsole der Handyseite').toEqual([])
      })
    })
  })
})
