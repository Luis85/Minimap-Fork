// Job 03 „Mit einer Session arbeiten“, Use Case 10 (job.md). „Terminal“ steht für Codex ohne Schalter in den
// Einstellungen zur Wahl, auf jedem System (mehrere-konten/15). Statt Codex startet der E2E-Build tests/e2e/fixtures/direct-agent.cjs mit denselben Argumenten wie die App
// (tests/e2e/build/main.ts): Es schreibt seine Argumente als `ARGS-<base64>` und je Enter `PTY-<pid>-<n>`.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../../fixtures/fixtures.mjs'
import { host } from '../../support/driver.mjs'
import { openTile, terminalInput as sessionInput, terminalText, tileOf } from './ausgangslage.mjs'
import { Key, byRole, expect, find, findAll, inPage, keys, page, test } from '../../support/harness.mjs'
import { joinedBuffer } from '../../support/terminal-text.mjs'
import { backToGrid, expectWindows, showStartPage, startTitle } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'

// Ein Auftrag, den eine Shell zerlegen oder auswerten würde.
const directTitle = 'codex · ' + projectName
const prompt = '--model "A B" & %PATH%'
const newSessionDialog = () => byRole('dialog', 'Neue Session')
// ohne Namen: Das Feld eines Terminals hat keinen zugänglichen Namen, nur seine Kopfzeile und sein Terminal.
const terminalPane = () => find('.shell-pane')
const terminalInput = () => byRole('textbox', 'Terminal input', terminalPane())
/** Die Kachel eines Terminals im Raster, am Knopf erkannt, der es öffnet. */
const terminalTiles = () => findAll('article').filter({ has: byRole('button', /^Terminal öffnen: /) })
/** Was das Terminal im Feld zeigt, umbrochene Zeilen wieder als eine. */
const output = () => joinedBuffer('.shell-pane .stage .host')
/** Die Terminals, die der Hauptprozess für dieses Fenster hält. */
const kept = () => inPage(() => window.minimap.shell.kept())
/** Die PID des Prozesses im Terminal, aus seiner ersten Zeile. */
const pidOf = async () => /PTY-(\d+)-0/.exec(await output())?.[1]

// Die PID belegt die Antwort desselben Prozesses. Das Protokoll erfasst auch einen zweiten, nicht angezeigten Start.
async function directStarts(since) {
  // Der Hauptprozess wechselt bei 1 MiB die Datei, auch mitten in dieser Journey.
  const logs = await host.paths.logs()
  const previous = await readFile(join(logs, 'main.previous.log'), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
  const current = await readFile(join(logs, 'main.log'), 'utf8')
  return [previous, current]
    .join('\n')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter(({ at, operation, kind }) => Date.parse(at) >= since && operation === 'terminal.start' && kind === 'direct')
    .map(({ terminal }) => terminal)
}

async function pressEnter() {
  await terminalInput().focus()
  await keys(Key.Enter)
}

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Codex im Terminal starten', () => {
    test.afterEach(async () => {
      // Das Testprogramm kennt kein `exit`. Ein weiterhin geöffneter Shell-Tab hält sonst die PTY im Kern.
      await inPage(async () => {
        for (const { terminalId } of await window.minimap.shell.kept()) window.minimap.terminal.close({ terminalId })
      }).catch(() => undefined)
    })

    test('Codex bekommt den Auftrag als ein Argument, und sein Terminal übersteht das Neuladen', async () => {
      let pid
      let shellId

      await test.step('Umgebung Nordlicht öffnen', async () => {
        await openProject()
        expect(await kept()).toEqual([])
      })

      await test.step('„Mit Optionen“: Anbieter Claude Code', async () => {
        await byRole('button', 'Mit Optionen').click()
        await expect(byRole('combobox', 'Anbieter', newSessionDialog())).toHaveValue('claude')
      })

      await test.step('Anbieter „Codex“: Session-Art Terminal', async () => {
        await byRole('combobox', 'Anbieter', newSessionDialog()).selectOption({ label: 'Codex' })
        await expect(byRole('combobox', 'Session-Art', newSessionDialog())).toHaveValue('terminal:codex')
      })

      await test.step('Auftrag mit Anführungszeichen, & und %PATH%, „Starten“', async () => {
        await byRole('textbox', /^Erste Nachricht/, newSessionDialog()).fill(prompt)
        await byRole('button', /^Starten/, newSessionDialog()).click()
        // Neben den laufenden Sessions der Vorlage startet die App ohne Rückfrage (ADR 0024).
        await expect(terminalPane()).toBeVisible()
      })

      await test.step('Das Terminal von Codex: der Auftrag kam unverändert als ein Argument', async () => {
        await expect.poll(pidOf).toMatch(/^\d+$/)
        pid = await pidOf()
        expect(await output()).toContain(`ARGS-${Buffer.from(JSON.stringify(['--', prompt])).toString('base64')}`)
      })

      await test.step('Der Hauptprozess hält es als laufendes Terminal von Codex', async () => {
        const [first] = await kept()
        expect(first).toMatchObject({ agent: 'codex', ended: false, shellId: expect.stringMatching(/^agent-/) })
        shellId = first.shellId
      })

      await test.step('Enter: Codex bekommt die Taste', async () => {
        await pressEnter()
        await expect.poll(output).toContain(`PTY-${pid}-1`)
      })

      await test.step('Neu laden: das Terminal steht wieder vorn, mit seiner Ausgabe', async () => {
        await page().reload()
        // Die Tabs kommen wieder, wie sie waren (app-rahmen/95); der Kern hält das Terminal.
        await expect(terminalPane()).toBeVisible()
        await expect.poll(output).toContain(`PTY-${pid}-1`)
      })

      await test.step('Zurück zum Raster: genau eine Kachel mit dem Terminal', async () => {
        await backToGrid()
        await expect(byRole('button', /^Beendet \(/)).toBeVisible()
        await expect(terminalTiles()).toHaveCount(1)
      })

      await test.step('Kachel öffnen: dasselbe Terminal mit seiner Ausgabe', async () => {
        await byRole('button', /^Terminal öffnen: /, terminalTiles()).click()
        await expect.poll(output).toContain(`PTY-${pid}-1`)
        expect(await kept()).toMatchObject([{ shellId, agent: 'codex', ended: false }])
      })

      await test.step('Enter: derselbe Prozess antwortet', async () => {
        await pressEnter()
        await expect.poll(output).toContain(`PTY-${pid}-2`)
      })

      await test.step('„Weitere Aktionen“ › „Terminal schließen“, bestätigen: kein Terminal mehr', async () => {
        await byRole('button', 'Weitere Aktionen', terminalPane()).click()
        await byRole('menuitem', 'Terminal schließen').click()
        // Codex läuft noch: Die Rückfrage nennt das Programm („… läuft noch. Schließen?“).
        await byRole('button', /^Terminal schließen/, byRole('dialog', / läuft noch\. Schließen\?$/)).click()
        await expect(terminalTiles()).toHaveCount(0)
        await expect.poll(kept).toEqual([])
      })
    })

    test('Nordlicht erneut öffnen zeigt den Puffer und verbindet dasselbe Codex-Terminal', async () => {
      const first = await openProject()
      const since = Date.now()
      await byRole('button', 'Mit Optionen').click()
      await byRole('combobox', 'Anbieter', newSessionDialog()).selectOption({ label: 'Codex' })
      await expect(byRole('combobox', 'Session-Art', newSessionDialog())).toHaveValue('terminal:codex')
      await byRole('textbox', /^Erste Nachricht/, newSessionDialog()).fill(prompt)
      await byRole('button', /^Starten/, newSessionDialog()).click()
      await expect.poll(pidOf).toMatch(/^\d+$/)
      const pid = await pidOf()
      const [tab] = await kept()
      expect(tab).toMatchObject({ agent: 'codex', ended: false })
      const terminalId = tab?.terminalId
      await pressEnter()
      await expect.poll(output).toContain(`PTY-${pid}-1`)

      await test.step('Projektfenster schließen, die Startseite bleibt offen', async () => {
        await backToGrid()
        await expect(terminalTiles()).toHaveCount(1)
        await showStartPage()
        await host.window.close(projectName)
        await expectWindows(startTitle)
        await expect.poll(() => first.isClosed()).toBe(true)
      })

      await test.step('Nordlicht neu öffnen, die Session ohne Fenster läuft weiter', async () => {
        await openProject()
        await expect(tileOf(directTitle)).toHaveCount(1)
        await expect(tileOf(directTitle)).toContainText('läuft')
        await expect(tileOf(directTitle)).toContainText('Ohne Fenster')
        await openTile(directTitle).click()
        await expect.poll(() => terminalText()).toContain(`PTY-${pid}-1`)
      })

      await test.step('Enter nach dem Puffer, derselbe Prozess zählt weiter', async () => {
        await sessionInput().focus()
        await keys(Key.Enter)
        await expect.poll(() => terminalText()).toContain(`PTY-${pid}-2`)
        await expect.poll(() => directStarts(since)).toEqual([terminalId])
      })

      await test.step('Session beenden und die Rückfrage bestätigen', async () => {
        await backToGrid()
        await byRole('button', 'Session beenden', tileOf(directTitle)).click()
        await byRole('button', 'Beenden', byRole('alertdialog', `„${directTitle}“ beenden?`)).click()
        await expect(tileOf(directTitle)).toHaveCount(0)
      })
    })
  })
})
