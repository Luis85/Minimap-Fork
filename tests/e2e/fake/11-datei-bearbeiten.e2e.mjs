import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import {
  Key,
  clickClosingWindow,
  expect,
  find,
  inPage,
  keys,
  switchTo,
  test,
  waitUntil,
  windows,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, explorerRow, switchFolder, isMac, expectWindows, withDialogs, pick } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

// Die übrigen Fälle sind nach tests/e2e/jobs/04-projektdateien-lesen-und-aendern umgezogen (technik/210).
// Diese beiden gehören zu Job 12 „Nichts verlieren“ und warten auf technik/217.
nordlicht(({ openProject }) => {
  test.describe('Datei bearbeiten', () => {
    const editor = (scope = '.file-preview') => find(`${scope} [aria-label="Text der Datei"]`)
    const mark = (scope = '.file-preview') => find(`${scope} .dirty`)
    const dialog = () => find('dialog.ask-dialog')
    const choose = async (label) => {
      await expect(dialog()).toBeVisible()
      await find(`button=${label}`, dialog()).click()
      await expect(dialog()).not.toBeAttached()
    }
    const read = (file) => readFile(file, 'utf8')

    /** Stellt die Schreibmarke ans Ende des Textfelds, das dabei den Fokus bekommt, und tippt. */
    // Der Parameter heißt `text`, weil `keys` die Funktion des Gerüsts ist.
    async function typeAtEnd(text, scope = '.file-preview') {
      // Eine eben geöffnete Hälfte lädt ihren Text noch: erst warten, bis das Feld da ist.
      await expect(find(`${scope} [aria-label="Text der Datei"]`)).toBeVisible()
      await inPage((selector) => {
        const field = document.querySelector(`${selector} [aria-label="Text der Datei"]`)
        field.focus()
        field.setSelectionRange(field.value.length, field.value.length)
      }, scope)
      await keys(text)
    }

    const created = []
    async function make(name, content) {
      const file = join(project, name)
      created.push(file)
      await writeFile(file, content)
      return file
    }
    test.afterEach(async () => {
      await Promise.all(created.splice(0).map((file) => rm(file, { force: true })))
    })

    /**
     * Verlässt die Detailansicht und verwirft dabei die Änderungen: Esc fragt, solange die Datei
     * ungespeicherte Änderungen hat, „Verwerfen“ führt ins Raster zurück.
     */
    async function leaveDiscarding() {
      await keys(Key.Escape)
      await choose('Verwerfen')
    }

    test.describe('Ungespeicherte Änderungen nicht verlieren', () => {
      test('fragt beim Wechseln der Umgebung, bevor das alte Fenster sich schließt', async () => {
        const folder = join(e2eRoot, 'andere-umgebung')
        await mkdir(folder, { recursive: true })
        const file = await make('wechsel.txt', 'wechsel')
        const first = await openProject()
        await explorerRow('wechsel.txt').click()
        await typeAtEnd('!')
        await withDialogs(async ({ choose }) => {
          await pick(choose, folder)
          await switchFolder().click()
          // Das neue Fenster ist da, das alte fragt.
          await waitUntil(async () => windows().length === 2)
          await switchTo(first)
          await expect(dialog()).toBeVisible()
          await find('button=Abbrechen', dialog()).click()
          await expect(dialog()).not.toBeAttached()
          await expectWindows(projectName, 'andere-umgebung')
          await expect(editor()).toHaveValue('wechsel!')

          await switchFolder().click()
          await expect(dialog()).toBeVisible()
          // Das alte Fenster schließt sich mit der Antwort.
          await clickClosingWindow(find('button=Verwerfen', dialog()))
          await expectWindows('andere-umgebung')
        })
        expect(await read(file)).toBe('wechsel')
        await rm(folder, { recursive: true, force: true })
      })

      test('fragt beim Schließen des Fensters und beim Beenden der App', async () => {
        const file = await make('fenster.txt', 'fenster')
        await openProject()
        await explorerRow('fenster.txt').click()
        await typeAtEnd('!')
        const closeWindow = () => host.window.close(projectName)

        await closeWindow()
        await choose('Abbrechen')
        await expectWindows(projectName)
        await expect(editor()).toHaveValue('fenster!')

        // Cmd+Q: Die App bleibt offen.
        await host.quit()
        await choose('Abbrechen')
        await expectWindows(projectName)
        await expect(mark()).toBeVisible()

        // Unter Windows und Linux endet die App mit dem letzten Fenster.
        if (!isMac) return leaveDiscarding()
        await closeWindow()
        await expect(dialog()).toBeVisible()
        // Das Fenster schließt sich mit der Antwort.
        await clickClosingWindow(find('button=Verwerfen', dialog()))
        await expectWindows()
        expect(await read(file)).toBe('fenster')
      })
    })
  })
})
