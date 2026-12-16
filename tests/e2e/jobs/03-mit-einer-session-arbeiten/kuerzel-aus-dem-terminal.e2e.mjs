// Job 03 „Mit einer Session arbeiten“, Use Case 3 (job.md), nur unter Windows: Unter macOS gilt Cmd, das
// xterm.js nicht anfasst, und echte Tasten erreichen das Menü von macOS im Test nicht (die Kürzel prüft dort
// `menu-template.test.ts`). Die Tasten drückt der Hauptprozess im Fenster wie eine Tastatur
// (`host.window.pressKey`): erst an die Seite, nur wenn sie sie nicht abfängt, ans Menü. Was davon im
// nachgebauten `claude attach` ankäme, stünde in seiner Mitschrift.
import { projectName, sessionTitles } from '../../fixtures/fixtures.mjs'
import { expect, find, inPage, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { isWindows, liveText, withDialogs, expectFirstFrame } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, openTile, received, sessionTitle, terminalInput } from './ausgangslage.mjs'

const attachId = 'kuerzel03'
const press = (keyCode, modifiers) => host.window.pressKey(projectName, keyCode, modifiers)
const ctrlShift = ['control', 'shift']
const ctrlAlt = ['control', 'alt']
// ohne Namen: Die Fläche des Terminals hat keinen zugänglichen Namen, nur das Eingabefeld darin, das
// xterm.js unsichtbar über die Schreibmarke legt.
const terminalScreen = () => find('.pane:not(.preview) .xterm-screen')
/** Wo der Fokus steht: im Session-Baum, im Baum des Explorers oder anderswo. */
const focusIn = () =>
  inPage(() => {
    const active = document.activeElement
    // ohne Namen: Der Fokus wird in inPage am DOM geprüft, die ID trennt die Bäume.
    if (active?.closest('#session-tree')) return 'Session-Baum'
    // ohne Namen: Der Fokus wird in inPage am DOM geprüft, die ID trennt die Bereiche.
    if (active?.closest('#sidebar-panel-explorer [role="tree"]')) return 'Explorer'
    return active?.className ?? ''
  })

async function intoTerminal() {
  await terminalScreen().click()
  await expect(terminalInput()).toBeFocused()
  await expectFirstFrame()
}

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Aus dem Terminal mit Kürzeln weiter', () => {
    const { runInBackground, attachStarted } = useStartState()

    ;(isWindows ? test : test.skip)(
      'Jedes Kürzel führt aus dem Terminal zum Ziel, die Session bekommt keins',
      async () => {
        await withDialogs(async ({ choose }) => {
          await test.step('Umgebung Nordlicht öffnen, Kachel der Session öffnen', async () => {
            await runInBackground(attachId)
            await openProject()
            await attachStarted(attachId)
            await openTile(sessionTitle).click()
            await expect(terminalInput()).toBeFocused()
          })

          await test.step('Strg+Umschalt+R', async () => {
            await press('R', ctrlShift)
            await expect(find('h1=Sessions')).toBeVisible()
          })

          await test.step('Kachel öffnen, Strg+Umschalt+S', async () => {
            await openTile(sessionTitle).click()
            await intoTerminal()
            await press('S', ctrlShift)
            await expect.poll(focusIn).toBe('Session-Baum')
          })

          await test.step('Strg+Umschalt+E', async () => {
            await press('E', ctrlShift)
            await expect.poll(focusIn).toBe('Explorer')
          })

          await test.step('Ins Terminal, Strg+Umschalt+D', async () => {
            await intoTerminal()
            await press('D', ctrlShift)
            await expect(find('h1=Leeres Feld')).toBeVisible()
          })

          await test.step('Strg+Alt+Links', async () => {
            await press('Left', ctrlAlt)
            await expect.poll(liveText).toMatch(/^Feld 1 von 2: /)
          })

          await test.step('Strg+Alt+Rechts, Strg+Umschalt+W', async () => {
            await press('Right', ctrlAlt)
            await expect.poll(liveText).toMatch(/^Feld 2 von 2: /)
            await press('W', ctrlShift)
            await expect(find('h1=Leeres Feld')).not.toBeAttached()
          })

          await test.step('Ins Terminal, Strg+Umschalt+O', async () => {
            await intoTerminal()
            await press('O', ctrlShift)
            await expect.poll(async () => (await choose.calls()).length).toBe(1)
          })

          await test.step('Ins Terminal, Strg+Umschalt+A', async () => {
            await intoTerminal()
            await press('A', ctrlShift)
            await expect(find(`h1*=${sessionTitles.review}`)).toBeVisible()
          })

          await test.step('Ins Terminal, Strg+O: nur das kommt bei claude an', async () => {
            await intoTerminal()
            await press('O', ['control'])
            await expect.poll(() => received(attachId)).toBe('\x0f')
          })
        })
      }
    )
  })
})
