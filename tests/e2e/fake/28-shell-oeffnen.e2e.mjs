// Shell unter Last (terminal/42): Ausgabe ohne Ende, 5 MB und Neuladen mitten in einer angehaltenen Flut.
// Was hier bleibt, sind Eigenschaften ohne Auslöser durch den Nutzer: übergeben von technik/216 an technik/218.
// Das Öffnen einer Shell prüft Job 11 „Eine Shell nutzen“ (tests/e2e/jobs/11-eine-shell-nutzen/).
// Die Shell ist in der E2E `tests/e2e/fixtures/fake-shell.cjs` (`tests/fakes/platform.ts`).
import { expect, find, findAll, inPage, pause, test, waitUntil } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { projectName } from '../fixtures/fixtures.mjs'
import { backToGrid } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

/** Die letzten Zeilen in den Puffern der Shells in den Feldern, als Text. */
const screenOf = () =>
  inPage(() =>
    [...document.querySelectorAll('.shell-pane .stage .host')]
      .map((host) => {
        const buffer = host.minimapTerminal?.buffer.active
        if (!buffer) return ''
        const rows = []
        for (let row = Math.max(0, buffer.length - 60); row < buffer.length; row += 1) {
          rows.push(buffer.getLine(row)?.translateToString(true) ?? '')
        }
        return rows.join('\n')
      })
      .join('\n')
  )

/**
 * Die Nummern der Shells des Fensters, in der Reihenfolge ihrer Erstellung. Eine neu geladene
 * Seite setzt ihren Vorsatz davor (terminal/48), darum nie „1“ und „2“ fest.
 */
const shellIds = async () => (await inPage(() => window.minimap.shell.kept())).map(({ shellId }) => shellId)

nordlicht(({ openProject }) => {
  test('misst die Ausgabe einer Shell unter Last: Fenster und andere Shell bleiben bedienbar', async () => {
    await openProject()
    // Zwei Shells nebeneinander: In der ersten läuft die Flut, die zweite misst das Echo.
    await find('.new-actions button.new-terminal').click()
    await waitUntil(async () => (await screenOf()).includes('fake$'))
    await backToGrid()
    await find('.new-actions button.new-terminal').click()
    await expect(findAll('.shell-pane')).toHaveCount(2)
    await waitUntil(() => inPage(() => document.querySelectorAll('.shell-pane .stage .host').length === 2))
    await waitUntil(async () => (await shellIds()).length === 2)
    const [first, second] = await shellIds()
    await inPage((id) => {
      window.m42 = { tasks: [], echoes: [] }
      new PerformanceObserver((list) => window.m42.tasks.push(...list.getEntries().map((e) => e.duration))).observe(
        /** @type {*} */ ({ type: 'longtask' })
      )
      window.m42.echo = async () => {
        for (let i = 0; i < 20; i++) {
          const mark = String.fromCharCode(97 + (i % 26))
          const start = performance.now()
          await new Promise((done) => {
            const stop = window.minimap.shell.onData(id, ({ data }) => {
              if (!data.includes(mark)) return
              stop()
              done(undefined)
            })
            window.minimap.shell.write({ shellId: id, data: mark })
          })
          window.m42.echoes.push(performance.now() - start)
          await new Promise((done) => setTimeout(done, 20))
        }
      }
    }, second)
    await host.measure.terminalTraffic.start(projectName)
    const started = Date.now()
    await inPage((id) => {
      window.minimap.shell.write({ shellId: id, data: 'flut\r' })
      window.m42.echoRun = window.m42.echo()
    }, first)
    // Aus dem Puffer gelesen: Zeilen im DOM gibt es nur unter Windows, unter macOS zeichnet WebGL.
    await waitUntil(
      () =>
        inPage(() =>
          [...document.querySelectorAll('.shell-pane .stage .host')].some((host) => {
            const buffer = host.minimapTerminal?.buffer.active
            if (!buffer) return false
            for (let row = Math.max(0, buffer.length - 200); row < buffer.length; row += 1) {
              if (/ENDE \d+/.test(buffer.getLine(row)?.translateToString(true) ?? '')) return true
            }
            return false
          })
        ),
      { timeout: 120_000, interval: 250, timeoutMsg: 'Die Flut kam nicht bis zum Ende.' }
    )
    const seconds = (Date.now() - started) / 1000
    await inPage(() => window.m42.echoRun)
    const ui = await inPage(() => ({
      longestTaskMs: Math.round(Math.max(0, ...window.m42.tasks)),
      tasksOver50: window.m42.tasks.filter((d) => d > 50).length,
      echoMs: window.m42.echoes.map(Math.round),
      longtask: /** @type {*} */ (PerformanceObserver).supportedEntryTypes.includes('longtask')
    }))
    const mainStats = await host.measure.terminalTraffic.stop()
    const echo = [...ui.echoMs].sort((a, b) => a - b)
    console.log(
      'MESSUNG42',
      JSON.stringify({
        floodMegabytes: 5,
        floodSeconds: seconds,
        longtaskSupported: ui.longtask,
        uiLongestTaskMs: ui.longestTaskMs,
        uiTasksOver50: ui.tasksOver50,
        mainMaxDelayMs: mainStats.mainMaxDelayMs,
        mainP99Ms: mainStats.mainP99Ms,
        ipcDataPerSecond: Math.round(mainStats.dataMessages / mainStats.seconds),
        ipcDataTotal: mainStats.dataMessages,
        echoMedianMs: echo[Math.floor(echo.length / 2)],
        echoMaxMs: echo.at(-1)
      })
    )
    // Bedienbar heißt: Jedes Echo kommt, und das Fenster antwortet noch während der Flut.
    expect(ui.echoMs).toHaveLength(20)
    await expect(find('.shell-pane')).toBeVisible()
  })

  test('neu laden mitten in einer angehaltenen Flut: Die Shell bleibt, der Helfer hängt nicht, eine neue Shell meldet sich', async () => {
    // Unter Windows der Weg über den Helfer und echtes ConPTY: Mit voller Leitung kann das Schließen
    // hängen und mit ihm jedes Terminal (terminal/42). Der Helfer liest darum vor dem kill weiter.
    const projectWindow = await openProject()
    await find('.new-actions button.new-terminal').click()
    await waitUntil(async () => (await screenOf()).includes('fake$'))
    const [flooding] = await shellIds()
    await inPage((id) => window.minimap.shell.write({ shellId: id, data: 'endlos\r' }), flooding)
    await waitUntil(async () => (await screenOf()).includes('y'))
    // 2 s ohne Zeichnen und ohne Bestätigung: Der Hauptprozess hält die PTY an, die Leitung läuft voll.
    // Gleich danach, ohne dass das Fenster noch etwas bestätigt, das Neuladen. Seit terminal/48 endet die
    // Shell dabei nicht mehr: Sie liest ohne Fenster weiter (Flusskontrolle `reset`). Das Beenden einer
    // angehaltenen PTY prüfen `host.test.ts` und die Konformitätsfälle.
    await inPage(() =>
      setTimeout(() => {
        const end = performance.now() + 2_000
        while (performance.now() < end) {
          // Das Fenster ist beschäftigt.
        }
        location.reload()
      })
    )
    await pause(2_500)
    await projectWindow.waitForLoadState('domcontentloaded')
    const reloaded = Date.now()
    // Neu geladen: Die Shell mit der Flut ist noch da (terminal/48).
    await waitUntil(async () => (await shellIds()).includes(flooding ?? ''), {
      timeout: 15_000,
      timeoutMsg: 'Die Shell hat das Neuladen nicht überstanden.'
    })
    const button = find('.new-actions button.new-terminal')
    await expect(button).toBeEnabled({ timeout: 15_000 })
    await button.click()
    await waitUntil(async () => (await screenOf()).includes('fake$'), {
      timeout: 10_000,
      timeoutMsg: 'Nach dem Neuladen meldet sich keine Shell: Der Helfer hängt.'
    })
    console.log('MESSUNG42-NEULADEN', JSON.stringify({ shellAfterReloadMs: Date.now() - reloaded }))
  })

  test('hält eine Shell ohne Ende aus (wie yes): Echo, Ereignisschleifen und Speicher bleiben in Grenzen', async () => {
    await openProject()
    await find('.new-actions button.new-terminal').click()
    await waitUntil(async () => (await screenOf()).includes('fake$'))
    await backToGrid()
    await find('.new-actions button.new-terminal').click()
    await waitUntil(() => inPage(() => document.querySelectorAll('.shell-pane .stage .host').length === 2))
    await waitUntil(async () => (await screenOf()).split('fake$').length > 2)
    const [busy, echoing] = await shellIds()
    // Länger messen: MINIMAP_E2E_SHELL_SECONDS, etwa 60.
    const seconds = Number(process.env['MINIMAP_E2E_SHELL_SECONDS'] ?? 15)
    test.setTimeout((seconds + 90) * 1000)
    await inPage((id) => {
      window.m42y = { tasks: [], echoes: [], heap: [] }
      new PerformanceObserver((list) => window.m42y.tasks.push(...list.getEntries().map((e) => e.duration))).observe(
        /** @type {*} */ ({ type: 'longtask' })
      )
      /** Ein Zeichen an die zweite Shell und die Zeit bis zum Echo; ohne Echo binnen 5 s zählt es als 5 s. */
      window.m42y.echoOnce = (mark) =>
        new Promise((done) => {
          const start = performance.now()
          const timer = setTimeout(() => finish(5_000), 5_000)
          const finish = (ms) => {
            clearTimeout(timer)
            stop()
            done(ms)
          }
          const stop = window.minimap.shell.onData(id, ({ data }) => {
            if (data.includes(mark)) finish(performance.now() - start)
          })
          window.minimap.shell.write({ shellId: id, data: mark })
        })
    }, echoing)
    const before = await host.measure.memory()
    await host.measure.terminalTraffic.start(projectName)
    await inPage((id) => window.minimap.shell.write({ shellId: id, data: 'endlos\r' }), busy)
    const samples = []
    const started = Date.now()
    let index = 0
    while (Date.now() - started < seconds * 1000) {
      const mark = String.fromCharCode(97 + (index++ % 26))
      await inPage(async (mark) => {
        window.m42y.echoes.push(await window.m42y.echoOnce(mark))
        const memory = /** @type {*} */ (performance).memory
        if (memory) window.m42y.heap.push(memory.usedJSHeapSize)
      }, mark)
      if (index % 10 === 0) samples.push(await host.measure.memory())
      await new Promise((done) => setTimeout(done, 200))
    }
    const traffic = await host.measure.terminalTraffic.stop()
    const during = await host.measure.memory()
    // ^C mitten in der Flut: Wie lange, bis die Shell es zeigt (alles, was noch unterwegs war, kommt davor).
    const stopped = Date.now()
    await inPage((id) => window.minimap.shell.write({ shellId: id, data: '\x03' }), busy)
    await waitUntil(async () => (await screenOf()).includes('ENDLOS ENDE'), {
      timeout: 60_000,
      interval: 100,
      timeoutMsg: 'Die Shell ohne Ende hörte auf ^C nicht auf.'
    })
    const stopMs = Date.now() - stopped
    const ui = await inPage(() => ({
      tasks: window.m42y.tasks,
      echoes: window.m42y.echoes.map(Math.round),
      heapMb: window.m42y.heap.map((bytes) => Math.round(bytes / 1024 / 1024))
    }))
    const echo = [...ui.echoes].sort((a, b) => a - b)
    const p95 = echo[Math.floor(echo.length * 0.95)] ?? 0
    const result = {
      seconds,
      longestTaskMs: Math.round(Math.max(0, ...ui.tasks)),
      tasksOver50: ui.tasks.filter((d) => d > 50).length,
      mainMaxDelayMs: traffic.mainMaxDelayMs,
      mainP99Ms: traffic.mainP99Ms,
      ipcDataPerSecond: Math.round(traffic.dataMessages / traffic.seconds),
      echoCount: echo.length,
      echoMedianMs: echo[Math.floor(echo.length / 2)],
      echoP95Ms: p95,
      echoMaxMs: echo.at(-1),
      stopAfterCtrlCMs: stopMs,
      rendererHeapMb: ui.heapMb.filter((_, i, all) => i === 0 || i === all.length - 1),
      memoryBefore: before,
      memorySamples: samples,
      memoryDuring: during
    }
    console.log('MESSUNG42-ENDLOS', JSON.stringify(result))
    const tab = (memory) => memory.byType['Tab'] ?? 0
    // Lose Grenzen: bedienbar und ohne Speicher, der mit der Zeit immer weiter wächst.
    expect(p95).toBeLessThan(1_000)
    expect(result.longestTaskMs).toBeLessThan(1_000)
    expect(result.mainMaxDelayMs).toBeLessThan(500)
    expect(during.mainRssMb - before.mainRssMb).toBeLessThan(300)
    expect(tab(during) - tab(before)).toBeLessThan(300)
    // Mit Flusskontrolle liegt kaum Ausgabe unterwegs: ^C zeigt sich nach Millisekunden, ohne nach 4–5 s
    // (gemessen 2026-12-10 unter Windows: 60 s Flut, ohne 4,3 s, mit 0,14 s).
    expect(stopMs).toBeLessThan(2_000)
  })
})
