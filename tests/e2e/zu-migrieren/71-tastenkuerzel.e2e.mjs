import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import {
  Key,
  expect,
  find,
  inPage,
  innerText,
  keys,
  page,
  pause,
  test,
  waitUntil,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, isMac } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

// Die Übersicht der Tastenkürzel öffnen (hotkeys-anzeigen/04): `?` außerhalb von Eingaben,
// Cmd+/ bzw. F1 auch aus dem Terminal, „Hilfe → Tastenkürzel“; nicht über einem anderen Dialog.
nordlicht(({ openProject, startPage }) => {
  test.describe('Übersicht der Tastenkürzel öffnen', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
    const overview = () => find('dialog.key-overview')
    const filter = () => find('input', overview())
    const ownRow = () => find('li.key-row*=Tastenkürzel', overview())
    const search = () => find('dialog.app-search')
    const focusedClass = () => inPage(() => document.activeElement?.className)
    /** Das Kürzel, wie Menü und Kürzel es auslösen: im Fenster dieser Seite. */
    const shortcutViaMenu = () => host.menu.clickIdOnPage('key-overview', page())

    test('auf der Startseite: `?` öffnet sie mit den Kürzeln dort, im Filter ist `?` ein Zeichen; das Menü schaltet um', async () => {
      await startPage()
      await keys('?')
      await expect(overview()).toBeVisible()
      await expect(filter()).toBeFocused()
      await expect(find('#key-area-general', overview())).toBeVisible()
      await expect(find('#key-area-grid', overview())).not.toBeAttached()
      await expect(find('.keys', ownRow())).toHaveText(isMac ? /^\?\s+oder\s+Cmd\+\/$/ : /^\?\s+oder\s+F1$/, innerText)
      // Ist sie offen, geht `?` in ihren Filter.
      await keys('?')
      await expect(filter()).toHaveValue('?')
      await expect(overview()).toBeVisible()
      // Esc leert erst den Filter, dann schließt es.
      await keys(Key.Escape)
      await expect(filter()).toHaveValue('')
      await keys(Key.Escape)
      await expect(overview()).not.toBeAttached()

      await shortcutViaMenu()
      await expect(overview()).toBeVisible()
      await shortcutViaMenu()
      await expect(overview()).not.toBeAttached()
    })

    test('in einer Umgebung: `?` im Raster und „Hilfe → Tastenkürzel“ öffnen, das Kürzel schließt', async () => {
      await openProject()
      await keys('?')
      await expect(overview()).toBeVisible()
      await expect(find('#key-area-grid', overview())).toBeVisible()
      await keys(Key.Escape)
      await expect(overview()).not.toBeAttached()

      await host.menu.click(['Hilfe', 'Tastenkürzel'], { window: projectName })
      await expect(overview()).toBeVisible()
      await shortcutViaMenu()
      await expect(overview()).not.toBeAttached()
    })

    test('nicht über einem anderen Dialog: In der Suche wird `?` getippt, das Kürzel öffnet nichts', async () => {
      await openProject()
      await find('header .app-search-toggle').click()
      const field = find('input[role="combobox"]', search())
      await expect(field).toBeFocused()
      await keys('?')
      await expect(field).toHaveValue('?')
      await shortcutViaMenu()
      await pause(300)
      await expect(overview()).not.toBeAttached()
      await keys(Key.Escape)
      await expect(search()).not.toBeAttached()
    })

    test('im Terminal: `?` geht an claude; das Kürzel öffnet und schließt die Übersicht, ohne dass claude es bekommt', async () => {
      const agents = await readFile(agentsFile, 'utf8')
      try {
        await writeFile(
          agentsFile,
          JSON.stringify([
            ...JSON.parse(agents),
            {
              sessionId: '00000000-0000-4000-8000-000000000071',
              id: 'kuerz0071',
              kind: 'background',
              status: 'idle',
              cwd: project,
              startedAt: Date.now()
            }
          ])
        )
        await openProject()
        await expect(find('article.has-live')).toBeVisible()
        await waitUntil(() =>
          received('kuerz0071').then(
            () => true,
            () => false
          )
        )
        await find('article.has-live').click()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')
        // Erst wenn das Bild steht, geht eine Taste als Taste an claude. Davor sammelt der
        // Aufbau das Getippte und fügt es danach ein (`ESC[200~?ESC[201~`); im vollen Lauf
        // ist der Fokus oft schon da, das Bild aber noch nicht.
        await waitUntil(() => inPage(() => !!document.activeElement?.closest('.host:not(.waiting)')), {
          timeoutMsg: 'Das Terminal mit dem Fokus zeigt noch kein Bild.'
        })

        await keys('?')
        await waitUntil(async () => (await received('kuerz0071')) === '?', {
          timeoutMsg: '`?` kam nicht bei claude an.'
        })
        await expect(overview()).not.toBeAttached()

        // Unter Windows und Linux eine echte Taste: F1 geht erst an die Seite, xterm.js lässt sie
        // liegen, dann nimmt das Menü sie. Unter macOS erreichen echte Tasten das Menü im Test
        // nicht (15-tastatur); dort löst der Menüeintrag aus, was Cmd+/ auslöst.
        const shortcut = () => (isMac ? shortcutViaMenu() : host.window.pressKey(projectName, 'F1', []))
        await shortcut()
        await expect(overview()).toBeVisible()
        await expect(filter()).toBeFocused()
        await shortcut()
        await expect(overview()).not.toBeAttached()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')
        // Weder F1 noch etwas anderes kam nach dem `?` bei claude an.
        await pause(300)
        expect(await received('kuerz0071')).toBe('?')
      } finally {
        await writeFile(agentsFile, agents)
      }
    })
  })
})
