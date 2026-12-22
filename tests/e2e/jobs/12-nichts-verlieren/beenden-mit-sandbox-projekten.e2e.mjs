// Job 12 „Nichts verlieren“, Use Case 8 (job.md). Ordner, Fenster und Löschen sind echt; `git` ersetzt die Plattform des
// Testprofils: Nur `geaendert.txt` zählt als Änderung (`sandboxState` in tests/fakes/platform.ts).
import { existsSync } from 'node:fs'
import { readdir, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
  Key,
  byRole,
  clickClosingWindow,
  e2eRoot,
  expect,
  inPage,
  keys,
  restartApp,
  switchTo,
  test,
  waitUntil,
  windows
} from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { environmentReady, switchToNewWindow, windowTitles } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'

const sandboxes = join(e2eRoot, 'profile', 'Sandboxes')

const sandboxFolders = async () => (existsSync(sandboxes) ? (await readdir(sandboxes)).sort() : [])
const shownFolder = () => inPage(() => window.minimap.app.environment()).then(({ path }) => basename(path))
const question = () => byRole('alertdialog', 'Minimap beenden?')

/** Die Rückfrage kommt in dem Fenster, das den Fokus hat, sonst in irgendeinem: Dorthin wechseln. */
const switchToQuestion = () =>
  waitUntil(
    async () => {
      for (const window of windows()) {
        await switchTo(window)
        if (await question().isVisible()) return true
      }
      return false
    },
    { timeoutMsg: 'Keine Rückfrage beim Beenden.' }
  )

nordlicht(({ startPage }) => {
  test.describe('Nichts verlieren › Beenden mit Sandbox-Projekten', () => {
    // Scheitert die Journey davor, bleiben Ordner und Einträge sonst für die nächste Datei stehen.
    test.afterAll(async () => {
      await inPage(async () => {
        for (const { name, path } of await window.minimap.environments.recent())
          if (name.startsWith('Sandbox · ')) await window.minimap.environments.forget(path)
      })
      await rm(sandboxes, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    })

    test('Die Rückfrage nennt nur die geänderte Sandbox; nach „Beenden“ sind beide Ordner fort', async () => {
      let both
      await test.step('Zwei Sandbox-Projekte anlegen: beide Ordner sind da', async () => {
        const start = await startPage()
        await clickClosingWindow(byRole('button', 'Sandbox-Projekt'))
        const first = await switchToNewWindow([start], environmentReady)
        const unchanged = await shownFolder()
        await byRole('button', /^Sandbox · /).click()
        await byRole('menuitem', 'Sandbox-Projekt').click()
        await switchToNewWindow([first], environmentReady)
        const changed = await shownFolder()
        await writeFile(join(sandboxes, changed, 'geaendert.txt'), 'neu')
        both = [unchanged, changed].sort()
        expect(await sandboxFolders()).toEqual(both)
      })

      await test.step('Minimap beenden: eine Zeile, „1 Änderung“, „Löschen“ ist gewählt', async () => {
        await host.quit()
        await switchToQuestion()
        await expect(question().getByRole('listitem')).toHaveCount(1)
        await expect(question().getByRole('listitem')).toContainText('1 Änderung')
        await expect(byRole('button', 'Löschen', question())).toHaveAttribute('aria-pressed', 'true')
      })

      await test.step('Esc: die Rückfrage ist weg, beide Fenster und Ordner bleiben', async () => {
        await keys(Key.Escape)
        await expect(question()).not.toBeAttached()
        expect(await windowTitles()).toHaveLength(2)
        expect(await sandboxFolders()).toEqual(both)
      })

      await test.step('Noch einmal, „Beenden“ (das Gerüst bestätigt): Beide Ordner sind fort, solange die App zu ist', async () => {
        let left
        await restartApp({ whileClosed: async () => void (left = await sandboxFolders()) })
        expect(left).toEqual([])
      })
    })
  })
})
