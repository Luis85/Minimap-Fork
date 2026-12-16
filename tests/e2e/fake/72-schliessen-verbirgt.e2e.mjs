// Schließen verbirgt das Fenster (ADR 0025, app-rahmen/79): Mit Tray verbirgt der Knopf zum Schließen das
// Fenster, ohne zu fragen; die Shell darin läuft weiter, „Zeigen“ im Tray holt es mit unverändertem Inhalt
// zurück. Beim ersten Verbergen kommt einmal ein ruhiger Hinweis in der App. „Beenden“ im Tray geht durch
// die Rückfrage von heute. Die Fälle laufen in einer eigenen App mit dem Ersatz des Trays
// (`MINIMAP_E2E_TRAY=1`, `exposedAppTray`); ohne ihn hat die E2E-App keinen Tray, und Schließen schließt
// wie vorher (Ticket 81). Das Dock unter macOS prüft der Unit-Test (`compose-routen.test.ts`).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { host } from '../support/driver.mjs'
import {
  e2eRoot,
  expect,
  find,
  inPage,
  innerText,
  keys,
  restartApp,
  test,
  waitUntil,
  windows
} from '../support/harness.mjs'
import { openProject } from './support/session-tree.mjs'

const settingsFile = join(e2eRoot, 'profile', 'settings.json')
const hint = 'Minimap läuft weiter.'

/** Die letzten Zeilen der Shell im Feld, als Text. */
const screenOf = () =>
  inPage(() => {
    const buffer = document.querySelector('.shell-pane .stage .host')?.minimapTerminal?.buffer.active
    if (!buffer) return ''
    const rows = []
    for (let row = Math.max(0, buffer.length - 60); row < buffer.length; row += 1) {
      rows.push(buffer.getLine(row)?.translateToString(true) ?? '')
    }
    return rows.join('\n')
  })

/** Die Kennung des Terminals der zuletzt geöffneten Shell dieses Fensters (terminal/77). */
const newestShell = async () => (await inPage(() => window.minimap.shell.kept())).at(-1)?.terminalId ?? ''
const writeShell = async (data) =>
  inPage(([id, text]) => window.minimap.terminal.write({ terminalId: id, data: text }), [await newestShell(), data])

/** Vergisst den Hinweis beim ersten Verbergen: Der Fall prüft ihn von vorn. */
async function forgetHint() {
  const stored = JSON.parse(await readFile(settingsFile, 'utf8').catch(() => '{}'))
  delete stored.closeHintShown
  await writeFile(settingsFile, JSON.stringify(stored, null, 2))
}

/** Schließt den Hinweis in jedem Fenster, mit seinem Knopf. */
const closeHints = async () => {
  for (const handle of windows()) {
    await handle.evaluate(() => document.querySelectorAll('.window-notice button').forEach((button) => button.click()))
  }
}

/** Zeigt eines der Fenster den Hinweis? Er kommt im nächsten Fenster mit Fokus, je nach System ein anderes. */
const hintShown = async () => {
  for (const handle of windows()) {
    const text = await handle.evaluate(() => document.body.innerText).catch(() => '')
    if (text.includes(hint)) return true
  }
  return false
}

const question = () => find('dialog.quit-question')

test.describe('Schließen verbirgt das Fenster (app-rahmen/79)', () => {
  test.beforeAll(async () => {
    await forgetHint()
    await restartApp({ env: { MINIMAP_E2E_TRAY: '1' } })
  })

  // Die Fälle danach laufen ohne Tray: Schließen schließt dort wie vorher.
  test.afterAll(() => restartApp())

  test('Schließen verbirgt, „Zeigen“ im Tray zeigt das Fenster mit laufender Shell; Beenden fragt wie heute', async () => {
    await openProject()
    await expect(find('.new-actions button.new-terminal')).toBeVisible()
    await find('.new-actions button.new-terminal').click()
    await waitUntil(async () => (await screenOf()).includes('fake$'), { timeoutMsg: 'Die Shell meldet sich nicht.' })
    // Ein Programm in der Shell: Vor app-rahmen/79 fragte das Schließen deshalb nach.
    await keys('warten', 'Enter')
    await waitUntil(async () => (await screenOf()).includes('WARTEN'), { timeoutMsg: 'Das Programm startet nicht.' })
    // Merkmal an der Seite: Ein neues Fenster oder ein Neuladen verlöre es.
    await inPage(() => (document.body.dataset['beforeHide'] = 'ja'))
    await expect.poll(() => host.tray.state()).toMatchObject({ folders: [{ name: projectName }] })
    const count = await host.window.count()

    const message = await host.mockDialog('message')
    try {
      await message.resolveWith(0)
      await host.window.close(projectName)
      await waitUntil(async () => !(await host.window.visible(projectName)), {
        timeoutMsg: 'Das Fenster bleibt sichtbar.'
      })
      // Verborgen, nicht geschlossen: dasselbe Fenster, keine Frage, weiter im Tray.
      expect(await host.window.count()).toBe(count)
      await expect(question()).not.toBeAttached()
      expect(await message.calls()).toEqual([])
      await expect.poll(() => host.tray.state()).toMatchObject({ folders: [{ name: projectName }] })

      await host.tray.show(projectName)
      await waitUntil(() => host.window.visible(projectName), { timeoutMsg: '„Zeigen“ zeigt das Fenster nicht.' })
      expect(await inPage(() => document.body.dataset['beforeHide'])).toBe('ja')
      expect(await screenOf()).toContain('WARTEN')
      expect(await screenOf()).not.toContain('WARTEN ENDE')
      // Einmal der Hinweis, ruhig in der App, gemerkt in den Einstellungen.
      await waitUntil(hintShown, { timeoutMsg: 'Der Hinweis beim ersten Verbergen fehlt.' })
      await waitUntil(async () => JSON.parse(await readFile(settingsFile, 'utf8')).closeHintShown === true, {
        timeoutMsg: 'Der Hinweis ist nicht gemerkt.'
      })

      // Die Shell läuft noch: ^C erreicht das Programm, die Eingabezeile antwortet.
      await writeShell('\x03')
      await waitUntil(async () => (await screenOf()).includes('WARTEN ENDE'), { timeoutMsg: '^C kommt nicht an.' })
      await writeShell('warten\r')
      await waitUntil(async () => (await screenOf()).match(/WARTEN/g)?.length === 3, {
        timeoutMsg: 'Die Shell nimmt keine Eingabe mehr an.'
      })

      // Beenden aus dem Tray: derselbe Weg wie App-Menü und Cmd+Q, die Frage nach der Shell kommt hier.
      await host.window.close(projectName)
      await waitUntil(async () => !(await host.window.visible(projectName)), { timeoutMsg: 'Nicht verborgen.' })
      await host.tray.quit()
      await waitUntil(() => host.window.visible(projectName), { timeoutMsg: 'Die Rückfrage zeigt das Fenster nicht.' })
      await expect(question()).toBeVisible()
      await expect(question().locator('h1')).toContainText('1 Terminal wird geschlossen.', innerText)
      await question().locator('button.cancel').click()
      await expect(question()).not.toBeAttached()
      expect(await host.window.count()).toBe(count)
    } finally {
      await message.restore()
    }

    await writeShell('\x03')
    await writeShell('exit\r')
    await waitUntil(async () => !(await inPage(() => window.minimap.shell.kept())).length, {
      timeoutMsg: 'Die Shell endet nicht.'
    })
  })

  test('der Hinweis kommt nur beim ersten Verbergen', async () => {
    await closeHints()
    expect(await hintShown()).toBe(false)
    await host.window.close(projectName)
    await waitUntil(async () => !(await host.window.visible(projectName)), { timeoutMsg: 'Nicht verborgen.' })
    await host.tray.showLast()
    await waitUntil(() => host.window.visible(projectName), { timeoutMsg: 'Der Linksklick zeigt das Fenster nicht.' })
    await new Promise((done) => setTimeout(done, 500))
    expect(await hintShown()).toBe(false)
  })
})
