// Job 03 „Mit einer Session arbeiten“, Use Case 1 (job.md). `claude --bg` ist nachgebaut
// (tests/fakes/platform.ts): „langsamer Start“ legt die Session `langsam` an; ohne Prompt scheitert der
// Start am Vertrauen, und das Terminal im Rahmen fragt wie Claude Code (tests/e2e/fixtures/fake-claude-bg.cjs).
// Neben den laufenden Sessions der Vorlage fragt die App vor jedem Start eines Schreibers im Ordner nach.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, find, inPage, keys, test } from '../../support/harness.mjs'
import {
  backToGrid,
  confirmParallel,
  expectLive,
  liveText,
  readmeShot,
  timesAnnounced,
  writerQuestion
} from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, pasted, received, startSteps, terminalInput } from './ausgangslage.mjs'

const newSession = () => byRole('button', /^Neue Session/)
// Unter Linux schickt die Tastatur „ü“ je nach Belegung als „[“, darum dort ohne Umlaut.
const early = process.platform === 'linux' ? 'frueh' : 'früh'
/** Was das Terminal zeigt, in dem Claude Code beim Start nachfragt. */
// ohne Namen: xterm-Zeilen haben keinen Namen.
const question = () => inPage(() => document.querySelector('.start-terminal .xterm-rows')?.textContent ?? '')
const refused = 'ohne neue Session aufgehört'

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Neue Session starten', () => {
    useStartState()

    test('Vor dem ersten Bild Getipptes kommt als Eingefügtes in der neuen Session an', async () => {
      await test.step('Umgebung Nordlicht öffnen', async () => {
        await openProject()
        await expect(newSession()).toBeEnabled()
      })

      await test.step('„Mit Optionen“', async () => {
        await byRole('button', 'Mit Optionen').click()
        await expect(byRole('textbox', /^Erste Nachricht/)).toBeVisible()
        // Das README-Bild des Dialogs, noch leer (bis technik/210 im Fall 03-explorer-loeschen).
        await readmeShot('neue-session')
      })

      await test.step('Erste Nachricht „langsamer Start“, „Starten“: die Rückfrage zum zweiten Schreiber', async () => {
        await byRole('textbox', /^Erste Nachricht/).fill('langsamer Start')
        await byRole('button', /^Starten/).click()
        await expect(writerQuestion()).toBeVisible()
      })

      await test.step('„Einmal parallel starten“: die Schritte des Aufbaus', async () => {
        await confirmParallel()
        await expect(startSteps()).toBeVisible()
      })

      await test.step(`„${early}“ tippen, bevor das Bild steht`, async () => {
        await expectLive('Session wird gestartet …')
        await keys(early)
        await expect(find('[aria-label="Schon getippt"]')).toHaveText(early)
      })

      await test.step('Auf die Schritte klicken und weitertippen', async () => {
        await startSteps().click()
        await keys(' klick')
        await expect(find('[aria-label="Schon getippt"]')).toHaveText(`${early} klick`)
        await readmeShot('start-erstes-bild')
      })

      await test.step('Das erste Bild steht', async () => {
        await expect(startSteps()).not.toBeAttached()
        await expect(terminalInput()).toBeFocused()
      })

      await test.step('Mitschrift: das Getippte als Eingefügtes', async () => {
        await expect.poll(() => received('langsam').catch(() => '')).toBe(pasted(`${early} klick`))
      })
    })

    test('Claude Code fragt im Rahmen nach dem Vertrauen; nach „j“ läuft die Session', async () => {
      await test.step('Umgebung Nordlicht öffnen', async () => {
        await openProject()
        await expect(newSession()).toBeEnabled()
      })

      await test.step('„Neue Session“: die Rückfrage zum zweiten Schreiber', async () => {
        await newSession().click()
        await expect(writerQuestion()).toBeVisible()
      })

      await test.step('„Einmal parallel starten“: „Startordner geprüft“', async () => {
        await confirmParallel()
        await expect(startSteps()).toContainText('Startordner geprüft')
        await readmeShot('start-schritte')
      })

      await test.step('Zurück ins Raster', async () => {
        await backToGrid()
        await expect(find('article*=Session wird gestartet …')).toBeVisible()
      })

      await test.step('Claude Code soll im Rahmen starten: nach der Rückfrage fragt es nach dem Vertrauen', async () => {
        await expect(writerQuestion()).toBeVisible({ timeout: 15_000 })
        await confirmParallel()
        await expect.poll(question, { timeout: 15_000 }).toContain('Vertraust du diesem Ordner?')
      })

      await test.step('„n“: der Start scheitert am Schritt', async () => {
        await keys('n')
        await expect(startSteps()).toContainText(refused)
      })

      await test.step('Die Meldung steht genau einmal im Live-Bereich', async () => {
        await expect.poll(liveText).toContain(refused)
        expect(await timesAnnounced(refused)).toBe(1)
        await readmeShot('start-gescheitert')
      })

      await test.step('„In Minimap bestätigen“, nach der Rückfrage „Einmal parallel starten“', async () => {
        await byRole('button', 'In Minimap bestätigen', startSteps()).click()
        await expect(writerQuestion()).toBeVisible()
        await confirmParallel()
        await expect.poll(question).toContain('Vertraust du diesem Ordner?')
      })

      await test.step('„j“: die neue Session zeigt ihr Terminal im selben Rahmen', async () => {
        await keys('j')
        await expect(terminalInput()).toBeAttached()
      })

      await test.step('agents.json: Claude Code hat die Session angelegt', async () => {
        await expect.poll(() => readFile(join(e2eRoot, 'agents.json'), 'utf8')).toContain('vertraut1')
      })
    })
  })
})
