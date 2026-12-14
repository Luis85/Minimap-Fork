import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../fixtures/fixtures.mjs'
import {
  Key,
  expect,
  find,
  findAll,
  inPage,
  innerText,
  keys,
  pause,
  screenshot,
  test,
  waitUntil,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, backToGrid, isWindows, isMac, withDialogs } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

const rasterSessions = (count, attachPrefix) =>
  Array.from({ length: count }, (_, index) => ({
    sessionId: `00000000-0000-4000-8000-0000000003${String(index).padStart(2, '0')}`,
    id: `${attachPrefix}${index}`,
    kind: 'background',
    status: 'idle',
    cwd: project,
    startedAt: Date.now()
  }))

nordlicht(({ openProject }) => {
  test('behält bei zwanzig Kacheln, darunter Shells, in jeder Kachel Bild und Spaltenzahl', async () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    const running = Array.from({ length: 16 }, (_, index) => ({
      sessionId: `00000000-0000-4000-8000-0000000002${String(index).padStart(2, '0')}`,
      id: `zwanzig${index}`,
      kind: 'background',
      status: 'idle',
      cwd: project,
      startedAt: Date.now()
    }))
    /** Je Kachel: Spalten, Zeilen, Breite einer Zelle und ob WebGL zeichnet. */
    const tiles = () =>
      inPage(() =>
        [...document.querySelectorAll('article.has-live .host')].map((host) => {
          const terminal = host.minimapTerminal
          const cell = terminal?._core?._renderService?.dimensions?.css?.cell
          return {
            cols: terminal?.cols,
            rows: terminal?.rows,
            cell: cell && Math.round(cell.width * 1000) / 1000,
            webgl: !!host.querySelector('canvas'),
            shown: !host.classList.contains('waiting')
          }
        })
      )
    try {
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...running]))
      await openProject()
      await waitUntil(async () => (await tiles()).length === 16)
      for (let shell = 0; shell < 4; shell += 1) {
        await backToGrid()
        await find('.new-actions button.new-terminal').click()
        await expect(findAll('.shell-pane .stage .xterm')).toHaveCount(shell + 1)
      }
      await backToGrid()
      await waitUntil(async () => (await tiles()).length === 20)
      await expect(findAll('.raster > article.shell')).toHaveCount(4)
      await waitUntil(async () => (await tiles()).every((tile) => tile.shown), {
        timeout: 60_000,
        timeoutMsg: 'Nicht jede Kachel zeigt ihr Terminal.'
      })
      // Verlorene Kontexte melden sich erst nach einem Bild.
      await pause(1_000)
      const measured = await tiles()
      console.log('ZWANZIG', JSON.stringify(measured))
      expect(new Set(measured.map(({ cols, rows }) => `${cols}x${rows}`)).size).toBe(1)
      expect(new Set(measured.map(({ cell }) => cell)).size).toBe(1)
      // Unter macOS zeichnet jede Kachel mit WebGL, auch die der Shells: Kein Kontext ging verloren (ADR 0003).
      if (isMac) expect(measured.every((tile) => tile.webgl)).toBe(true)
    } finally {
      await writeFile(agentsFile, agents)
    }
  })

  test('misst das Raster mit zwanzig Sessions bei 1920 × 1080 und 1244 × 800', async () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    /** Spalten, sichtbare Kacheln und die schmalste Kachel bei dieser Fenstergröße. */
    const measure = async (width, height) => {
      await host.viewport.set(width, height)
      try {
        await pause(400)
        return await inPage(() => {
          const raster = document.querySelector('.overview .raster')
          const tiles = [...raster.querySelectorAll('article')]
          const inView = tiles.filter((tile) => {
            const box = tile.getBoundingClientRect()
            return box.top >= 0 && box.bottom <= innerHeight && box.width > 0
          })
          return {
            columns: getComputedStyle(raster).gridTemplateColumns.split(' ').length,
            tiles: tiles.length,
            visible: inView.length,
            narrowest: Math.round(Math.min(...tiles.map((tile) => tile.getBoundingClientRect().width))),
            // So viele Spalten des Terminals zeigt die schmalste Kachel mit Terminal.
            shownColumns: Math.min(
              ...tiles
                .filter((tile) => tile.querySelector('.live .host'))
                .map((tile) => {
                  const host = tile.querySelector('.live .host')
                  const cell = host.minimapTerminal._core._renderService.dimensions.css.cell.width
                  const scale = host.getBoundingClientRect().width / host.offsetWidth
                  return Math.floor((tile.querySelector('.live').clientWidth - host.offsetLeft) / (cell * scale))
                })
            ),
            // So viele Zeilen zeigt die Vorschau: Höhe des Ausschnitts durch die Höhe einer Zeile.
            shownRows: Math.min(
              ...tiles
                .filter((tile) => tile.querySelector('.live .host'))
                .map((tile) => {
                  const host = tile.querySelector('.live .host')
                  const cell = host.minimapTerminal._core._renderService.dimensions.css.cell.height
                  const scale = host.getBoundingClientRect().width / host.offsetWidth
                  return Math.round(((tile.querySelector('.live').clientHeight - 4) / (cell * scale)) * 10) / 10
                })
            ),
            liveHeight: Math.min(...tiles.map((tile) => tile.querySelector('.live')?.clientHeight ?? Infinity)),
            cellHeight:
              document.querySelector('.live .host').minimapTerminal._core._renderService.dimensions.css.cell.height
          }
        })
      } finally {
        await host.viewport.clear()
      }
    }
    const shoot = async (name) => {
      const directory = process.env.MINIMAP_E2E_ASSETS
      if (!directory) return
      await mkdir(directory, { recursive: true })
      await host.viewport.set(1920, 1080)
      try {
        await pause(400)
        await screenshot(join(directory, `${name}.png`))
      } finally {
        await host.viewport.clear()
      }
    }
    try {
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...rasterSessions(3, 'raster')]))
      await openProject()
      await waitUntil(async () => (await findAll('article.has-live .host:not(.waiting)').count()) === 3, {
        timeout: 30_000,
        timeoutMsg: 'Nicht jede Kachel zeigt ihr Terminal.'
      })
      await shoot('raster-fuenf')
      await host.measure.eventLoopDelay.start()
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...rasterSessions(20, 'raster')]))
      await waitUntil(async () => (await findAll('article.has-live').count()) === 20, { timeout: 30_000 })
      await waitUntil(async () => (await findAll('article.has-live .host:not(.waiting)').count()) === 20, {
        timeout: 90_000,
        timeoutMsg: 'Nicht jede Kachel zeigt ihr Terminal.'
      })
      // `main` heißt hier im Original eine Messung; umbenannt, weil `main` früher der Hauptprozess-Helfer war.
      const mainDelay = await host.measure.eventLoopDelay.stop()
      const large = await measure(1920, 1080)
      // Das Ribbon (app-rahmen/65) ist 44 px breit; bei 1200 × 800 fehlen dem Raster damit 44 px für die zweite
      // Spalte (80 Spalten des Terminals je Kachel, sessions/33). 1244 × 800 gibt ihm die Breite von früher 1200 × 800.
      const small = await measure(1244, 800)
      console.log('MESSUNG12', JSON.stringify({ large, small, main: mainDelay }))
      await shoot('raster-zwanzig')
      expect(mainDelay.mainMaxDelayMs).toBeLessThan(500)
      expect(small.columns).toBe(2)
      expect(small.shownColumns).toBeGreaterThanOrEqual(80)
      expect(large.columns).toBeGreaterThan(2)
    } finally {
      await writeFile(agentsFile, agents)
    }
  })

  test('gibt unter Linux zwanzig PTYs auch nach einer Fenstergrößenänderung dieselbe Spaltenzahl', async () => {
    test.skip(process.platform !== 'linux', 'Die Linux-Entscheidung steht in ADR 0003.')
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    const projectWindow = { containing: 'Nordlicht' }
    const count = 20
    const tiles = () =>
      inPage(() => ({
        contextLost: document.documentElement.hasAttribute('data-context-lost'),
        screens: [...document.querySelectorAll('article.has-live .host:not(.waiting)')].map((host) => {
          const terminal = host.minimapTerminal
          return {
            cols: terminal?.cols,
            size: `${terminal?.cols}x${terminal?.rows}`,
            ptyLine: terminal?.buffer.active.getLine(1)?.translateToString(true),
            webgl: !!host.querySelector('canvas')
          }
        })
      }))

    async function waitForPtySize(previousCols) {
      const { contextLost, screens } = await waitUntil(
        async () => {
          const report = await tiles()
          const ready =
            report.screens.length === count &&
            report.screens.every(
              (tile) => !tile.webgl && tile.cols !== previousCols && tile.ptyLine === `Größe ${tile.size}`
            )
          return (report.contextLost || ready) && report
        },
        { timeout: 20_000, timeoutMsg: 'Nicht jede PTY zeichnet mit der aktuellen Größe ihrer Kachel im DOM.' }
      )
      expect(contextLost, 'Eine Kachel hat ihren WebGL-Kontext verloren.').toBe(false)
      expect([...new Set(screens.map((tile) => tile.ptyLine))]).toEqual([screens[0].ptyLine])
      return screens[0].cols
    }

    await openProject()
    const size = await host.window.size(projectWindow)
    if (!size) throw new Error('Das Fenster Nordlicht hat keine Größe.')
    const [width, height] = size
    // Beim alten Zeichner beendet der Kontextverlust das Warten sofort. Im DOM meldet jede PTY ihre Größe im Bild.
    await inPage(() => {
      document.addEventListener(
        'webglcontextlost',
        () => document.documentElement.setAttribute('data-context-lost', ''),
        {
          capture: true,
          once: true
        }
      )
    })
    try {
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...rasterSessions(count, 'echt-raster')]))
      const firstCols = await waitForPtySize()
      await host.window.resize(projectWindow, width + 240, height)
      await waitForPtySize(firstCols)
    } finally {
      await writeFile(agentsFile, agents)
      await host.window.resize(projectWindow, width, height)
    }
  })

  test('filtert das Raster über die Zähler, mit der Tastatur, ohne Terminals zu verlieren', async () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    const live = {
      sessionId: '00000000-0000-4000-8000-000000000003',
      id: 'filter12',
      kind: 'background',
      status: 'idle',
      cwd: project,
      startedAt: Date.now()
    }
    const shown = () =>
      inPage(() =>
        [...document.querySelectorAll('.overview .raster article')]
          .filter((tile) => getComputedStyle(tile).display !== 'none')
          .map((tile) => tile.querySelector('h2')?.textContent.trim())
      )
    const filter = (word) => find(`//ul[@aria-label="Sessions je Status"]//button[contains(., "${word}")]`)
    try {
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), live]))
      await openProject()
      await expect(find('article.has-live .host:not(.waiting) .xterm-screen')).toBeAttached()
      await inPage(() => {
        document.querySelector('article.has-live .xterm-screen').minimapSeen = true
      })
      // Erst wenn jede Kachel ihren Status hat; ohne Status bleibt eine Kachel immer sichtbar.
      await expect(filter('frei')).toContainText('1 frei', innerText)
      const all = await shown()
      expect(all).toHaveLength(3)

      // Mit der Tastatur: Fokus auf den Zähler, Eingabe filtert, Leertaste hebt auf.
      await inPage(() => document.querySelector('.count-filter')?.focus())
      await expect(filter('braucht dich')).toBeFocused()
      await keys(Key.Enter)
      await expect(filter('braucht dich')).toHaveAttribute('aria-pressed', 'true')
      expect(await shown()).toEqual([sessionTitles.review])
      await expect(find('.new-session')).toBeVisible()
      await keys(Key.Space)
      await expect(filter('braucht dich')).toHaveAttribute('aria-pressed', 'false')
      expect(await shown()).toEqual(all)
      // „Alle zeigen“ erscheint nur mit Filter; Esc im Raster hebt ihn auf (app-rahmen/21, F14).
      await expect(find('.counts .show-all')).not.toBeAttached()
      await keys(Key.Enter)
      await expect(find('.counts .show-all')).toBeVisible()
      await keys(Key.Escape)
      await expect(filter('braucht dich')).toHaveAttribute('aria-pressed', 'false')
      await expect(filter('braucht dich')).toBeFocused()
      expect(await shown()).toEqual(all)
      await keys(Key.Enter)
      await find('.counts .show-all button').click()
      await expect(filter('braucht dich')).toHaveAttribute('aria-pressed', 'false')
      expect(await shown()).toEqual(all)
      // Das Terminal der ausgeblendeten Kachel blieb dasselbe.
      expect(await inPage(() => !!document.querySelector('article.has-live .xterm-screen')?.minimapSeen)).toBe(true)

      // Sortieren nach Status: Die Kacheln behalten ihre Größe (U6).
      const sizes = () =>
        inPage(() =>
          [...document.querySelectorAll('.overview .raster > article')]
            .map((tile) => `${Math.round(tile.offsetWidth)}x${Math.round(tile.offsetHeight)}`)
            .sort()
        )
      const before = await sizes()
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), { ...live, status: 'busy' }]))
      await waitUntil(async () => (await shown()).indexOf(sessionTitles.finished) === 1, {
        timeoutMsg: 'Die Kachel ist nicht nach vorn gerückt.'
      })
      expect(await sizes()).toEqual(before)
    } finally {
      await writeFile(agentsFile, agents)
    }
  })

  test('beendet eine Session über das Quadrat auf der Kachel', async () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const agents = await readFile(agentsFile, 'utf8')
    const running = {
      sessionId: '00000000-0000-4000-8000-000000000003',
      id: 'kachel-stop',
      kind: 'background',
      status: 'idle',
      cwd: project,
      startedAt: Date.now()
    }
    try {
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), running]))
      await withDialogs(async ({ message }) => {
        await openProject()
        const stopOnTile = find('article.has-live button[aria-label="Session beenden"]')
        await expect(stopOnTile).toBeVisible()
        // Unter Windows fragt die App nur, wenn die Kachel ihr Terminal schon
        // angehängt hat. Vorher wartet sie womöglich noch auf ihre Reihe.
        if (isWindows) {
          await waitUntil(
            () =>
              inPage(
                () => !!document.querySelector('article.has-live')?.querySelector('.host:not(.waiting) .xterm-screen')
              ),
            { timeout: 30_000, timeoutMsg: 'Die Kachel zeigt ihr Terminal nicht.' }
          )
        }
        await stopOnTile.click()
        // Auf der Kachel öffnet der Klick nicht die Session.
        await expect(find('.terminal-frame')).not.toBeVisible()
        // Unter Windows hat die Kachel ein Terminal, darum fragt die App nach.
        if (isWindows) await find('button.confirm', find('dialog.stop-question')).click()
        await expect(find('.operation-stack')).toContainText('Session beendet', innerText)
        // Nach dem Stopp verwirft der Hauptprozess den bisherigen Ort. Die Meldung
        // allein belegt noch nicht, dass die nächste Abfrage das Ende bestätigt.
        await waitUntil(
          () =>
            inPage(async (id) => {
              const { sessions } = await window.minimap.sessions.list()
              return sessions.find((item) => item.id === id)?.location === 'nowhere'
            }, running.sessionId),
          { timeoutMsg: 'Der Ort der beendeten Kachel ist noch ungeklärt.' }
        )
        expect(await message.calls()).toEqual([])
      })
    } finally {
      await writeFile(agentsFile, agents)
    }
  })
})
