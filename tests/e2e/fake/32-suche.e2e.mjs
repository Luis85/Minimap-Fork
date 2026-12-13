import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import {
  Key,
  expect,
  find,
  findAll,
  inPage,
  innerText,
  keys,
  pause,
  restartApp,
  test,
  waitUntil,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, isMac, backToGrid, explorerRow, sidebarTab } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

// Die Suche der App (suche/02): Lupe und Mod+K, auch aus dem Terminal, eine Aktion ausführen, Esc.
nordlicht(({ openProject, startPage }) => {
  test.describe('Suche', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
    const search = () => find('dialog.app-search')
    const field = () => find('input[role="combobox"]', search())
    const lupe = () => find('header .app-search-toggle')
    const selectedTab = () => find('[role="tab"][aria-selected="true"]', search())
    const tabs = () => findAll('[role="tab"]', search())
    const focusedClass = () => inPage(() => document.activeElement?.className)
    /** Ein echter Tastendruck im Fenster der Umgebung: erst die Seite, dann das Menü. */
    const press = (keyCode, modifiers) => host.window.pressKey(projectName, keyCode, modifiers)
    const mod = isMac ? 'meta' : 'control'

    test('auf der Startseite öffnet die Lupe die Suche mit nur „Alle“ und „Aktionen“', async () => {
      await startPage()
      await lupe().click()
      await expect(field()).toBeFocused()
      await expect(field()).toHaveAttribute('placeholder', 'Suchen')
      expect((await tabs().allInnerTexts()).map((tab) => tab.trim())).toEqual(['Alle', 'Aktionen'])
      await expect(find('[role="option"]*=Ordner öffnen', search())).toBeVisible()
      await keys(Key.Escape)
      await expect(search()).not.toBeAttached()
      await expect(lupe()).toBeFocused()
    })

    test('die Lupe öffnet sie im Ordner; „>“ wechselt zu den Aktionen; Esc gibt den Fokus zurück', async () => {
      await openProject()
      await lupe().click()
      await expect(field()).toBeFocused()
      await expect(field()).toHaveAttribute('placeholder', `In „${projectName}“ suchen`)
      await expect(selectedTab()).toHaveText('Alle', innerText)
      await expect(find('.group-head*=Schnellaktionen', search())).toBeVisible()
      await keys('>teil')
      await expect(selectedTab()).toHaveText('Aktionen', innerText)
      await expect(find('[role="option"][aria-selected="true"] .name', search())).toHaveText('Rechts teilen', innerText)
      await keys(Key.Escape)
      await expect(search()).not.toBeAttached()
      await expect(lupe()).toBeFocused()
    })

    test('Enter führt eine Aktion aus: „Feature Backlog“', async () => {
      await openProject()
      await lupe().click()
      await expect(field()).toBeFocused()
      await keys('feature backlog')
      await expect(field()).toHaveValue('feature backlog')
      await expect(find('[role="option"][aria-selected="true"] .name', search())).toHaveText(
        'Feature Backlog',
        innerText
      )
      await keys(Key.Enter)
      await expect(search()).not.toBeAttached()
      await expect(find('h1#features-title')).toBeVisible()
      // Die Umgebung bleibt für die nächsten Fälle offen: zurück zum Raster.
      await backToGrid()
    })

    test('Mod+K öffnet sie auch mit dem Fokus im Terminal, das die Taste nicht bekommt', async () => {
      const agents = await readFile(agentsFile, 'utf8')
      try {
        await writeFile(
          agentsFile,
          JSON.stringify([
            ...JSON.parse(agents),
            {
              sessionId: '00000000-0000-4000-8000-000000000032',
              id: 'suche0032',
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
          received('suche0032').then(
            () => true,
            () => false
          )
        )
        await find('article.has-live').click()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')

        await press('K', [mod])
        await expect(field()).toBeFocused()
        await expect(selectedTab()).toHaveText('Alle', innerText)
        // Strg+Tab wechselt den Reiter, nicht das Feld.
        await press('Tab', ['control'])
        await expect(selectedTab()).toHaveText('Sessions', innerText)
        await keys(Key.Escape)
        await expect(search()).not.toBeAttached()
        await waitUntil(async () => (await focusedClass()) === 'xterm-helper-textarea')
        // Weder Strg+K noch Esc kamen bei `claude` an.
        await pause(300)
        expect(await received('suche0032')).toBe('')
      } finally {
        await writeFile(agentsFile, agents)
      }
    })

    test('zuletzt verwendet: eine im Explorer geöffnete Datei steht nach dem Neustart oben unter „Dateien“ (suche/05)', async () => {
      const recentFile = join(e2eRoot, 'profile', 'recent-items.json')
      await openProject()
      await sidebarTab('explorer').click()
      // Zugeklappt beginnen: Ein Klick auf „docs“ klappt dann sicher auf.
      await find('#sidebar-panel-explorer button[aria-label="Alle zuklappen"]').click()
      await explorerRow('docs').click()
      await explorerRow('Konzept.md').click()
      await explorerRow('README.md').click()
      await waitUntil(
        async () => {
          const stored = await readFile(recentFile, 'utf8').catch(() => '')
          return stored.indexOf('README.md') >= 0 && stored.indexOf('README.md') < stored.indexOf('Konzept.md')
        },
        { timeoutMsg: 'recent-items.json hat die geöffneten Dateien nicht.' }
      )

      await restartApp()
      await openProject()
      await lupe().click()
      await expect(find('.group-head*=Dateien', search())).toBeVisible()
      const files = findAll('[role="group"][aria-labelledby="app-search-group-files"] [role="option"] .name', search())
      expect((await files.allInnerTexts()).map((name) => name.trim()).slice(0, 2)).toEqual(['README.md', 'Konzept.md'])
      await keys(Key.Escape)
      await expect(search()).not.toBeAttached()
    })
  })
})
