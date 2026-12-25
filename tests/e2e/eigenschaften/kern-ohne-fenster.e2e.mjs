// Eigenschaft: `minimap serve` startet den Kern ohne Fenster, die CLI erreicht ihn über die lokale Tür, und mit Strg+C
// `minimap stop` oder dem Ende der CLI endet er geordnet, solange ihn nichts hält (agenten-zugriff/31 bis 33); App und
// Kern teilen einen Prozess; `core.status` antwortet über CLI, HTTP und stdio
// gleich, mit und ohne Fenster (agenten-zugriff/34); `minimap token` lässt ein fremdes Programm zu, ohne dass je ein
// Fenster offen war (agenten-zugriff/35). Den Auslöser setzt ein Terminal, kein Fenster
// der App; darum hier und in keinem Job. Echt sind die CLI als Prozess, ein Terminal, das Programm der App mit seinem
// ganzen Zusammenbau, die Pipes dazwischen, Pipe oder Socket der Tür und ihre Datei. Die App des Gerüsts läuft nicht
// mit: Der Kern hat ein eigenes Profil. Reihenfolge, Gründe und Wörter prüfen tests/unit/main/app/serve-core.test.ts
// und minimap-serve.test.ts.
import { expect, test as base } from '@playwright/test'
import { canLackDisplay, canOpenWindows, coreSignals, serveProfile } from '../support/serve-terminal.mjs'

/**
 * `tray`: Schließen legt ein Fenster in den Tray, wie ab Werk. `display: false`: Der Kern sieht keine Anzeige.
 * @type {import('@playwright/test').Fixtures<{ tray: boolean, display: boolean }, {},
 *   import('@playwright/test').PlaywrightTestArgs, import('@playwright/test').PlaywrightWorkerArgs>}
 */
const profileOptions = { tray: [false, { option: true }], display: [canOpenWindows, { option: true }] }
const test = base.extend(profileOptions)

/** So kurz nach dem ersten beendet ein zweites Strg+C oder Signal den Kern (`serve-core.ts`). */
const FORCE_WITHIN_MS = 5_000

/** Lebt der Prozess noch? @param {number} pid */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/**
 * Fragt die Tür immer wieder, bis `stop`; ergibt jeden Exitcode.
 * @param {() => Promise<{ exitCode: unknown }>} ask
 */
function watchDoor(ask) {
  let watching = true
  /** @type {unknown[]} */
  const codes = []
  const done = (async () => {
    while (watching) codes.push((await ask()).exitCode)
  })()
  return {
    async stop() {
      watching = false
      await done
      return codes
    }
  }
}

test.describe('Eigenschaft › Kern ohne Fenster', () => {
  /** @type {Awaited<ReturnType<typeof serveProfile>>} */
  let profile
  test.beforeEach(async ({ tray, display }) => {
    profile = await serveProfile({ tray, display })
  })
  test.afterEach(() => profile.close())

  const ready = { timeout: 30_000 }

  test('Kern bereit ohne Fenster, antwortet der CLI und endet mit Strg+C', async () => {
    await test.step('Ohne Kern antwortet ein Befehl app-not-running und startet nichts', async () => {
      const answer = await profile.run('view', 'windows')
      expect(answer).toMatchObject({ stdout: '', exitCode: 5 })
      expect(answer.stderr).toContain('minimap serve')
      expect(profile.doorOpen()).toBe(false)
    })

    const started = performance.now()
    const terminal = profile.serve()
    await test.step('serve meldet „Kern bereit“ und öffnet kein Fenster', async () => {
      await expect.poll(terminal.text, { ...ready, intervals: [20] }).toContain('Kern bereit')
      // Der Messwert zu A26 (höchstens 5 s); ein langsamer Runner lässt den Fall nicht scheitern.
      console.log(`minimap serve bereit nach ${Math.round(performance.now() - started)} ms`)
      expect(profile.doorOpen()).toBe(true)
      expect(await profile.pages()).toBe(0)
      expect(terminal.exitCode()).toBeUndefined()
    })

    await test.step('Ein Befehl aus einem zweiten Terminal bekommt die Hülle des Kerns', async () => {
      const answer = await profile.run('view', 'windows', '--json')
      expect(answer.exitCode).toBe(3)
      expect(JSON.parse(answer.stdout)).toEqual({ apiVersion: expect.any(String), ok: false, reason: 'no-caller' })
    })

    await test.step('Ein zweites serve startet nichts und meldet den laufenden Kern', async () => {
      expect(await profile.run('serve')).toEqual({ stdout: 'Kern läuft schon\n', stderr: '', exitCode: 0 })
      expect(await profile.pages()).toBe(0)
    })

    await test.step('Strg+C: Exitcode 0, die Datei der Tür ist weg, der nächste Befehl findet keinen Kern', async () => {
      terminal.interrupt()
      await expect.poll(terminal.exitCode, ready).toBe(0)
      expect(profile.doorOpen()).toBe(false)
      expect(await profile.run('view', 'windows', '--json')).toMatchObject({
        stdout: expect.stringContaining('"reason":"app-not-running"'),
        exitCode: 5
      })
    })
  })

  test('core.status nennt einem fremden Programm auf allen drei Wegen dasselbe, erst kein Fenster, dann eins', async () => {
    const client = await profile.grant('see')
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    const status = async () => {
      const said = await profile.run('core', 'status', '--json')
      return { exitCode: said.exitCode, reply: JSON.parse(said.stdout) }
    }

    await test.step('Ohne Fenster: dieselbe Hülle über CLI, HTTP-MCP und stdio-MCP', async () => {
      const { exitCode, reply } = await status()
      expect(exitCode).toBe(0)
      expect(reply).toEqual({
        apiVersion: expect.any(String),
        ok: true,
        result: { appVersion: expect.any(String), apiVersion: reply.apiVersion, window: 'none', access: 'see' }
      })
      expect(await client.http('core_status')).toEqual(reply)
      expect(await client.stdio('core_status')).toEqual(reply)
      expect(await profile.run('core', 'status')).toMatchObject({ stdout: expect.stringContaining('kein Fenster') })
      expect(await profile.pages()).toBe(0)
    })

    await test.step('Der Blick antwortet no-window', async () => {
      const said = await profile.run('view', 'capture', '--out', '-', '--json')
      // Mit `--out -` gehört stdout dem Bild, die Hülle steht auf stderr.
      expect(said).toMatchObject({ exitCode: 4, stdout: '' })
      expect(JSON.parse(said.stderr)).toMatchObject({ ok: false, reason: 'no-window' })
    })

    if (!canOpenWindows) return
    await test.step('Ein zweiter Start der App öffnet das Fenster; dieselbe Abfrage nennt es', async () => {
      void profile.openApp()
      await expect.poll(async () => (await status()).reply.result.window, ready).toBe('open')
      expect(await client.http('core_status')).toEqual((await status()).reply)
    })
  })

  /** serve, token create, core status, ohne Fenster; dann Neustart, grant und revoke. */
  function tokenJourney() {
    test('minimap token: Ein fremdes Programm bekommt ok: true, ohne dass je ein Fenster offen war', async () => {
      const status = async () => JSON.parse((await profile.run('core', 'status', '--json')).stdout)
      const first = profile.serve()
      await expect.poll(first.text, ready).toContain('Kern bereit')

      await test.step('Ohne Terminal legt create nichts an', async () => {
        const said = await profile.run('token', 'create', '--folder', profile.root, '--name', 'Skript')
        expect(said).toMatchObject({ stdout: '', exitCode: 3, stderr: expect.stringContaining('(no-terminal)') })
      })

      await test.step('create am Terminal; mit dem Token antwortet core.status ok: true', async () => {
        const said = await profile.runInTerminal('token', 'create', '--folder', profile.root, '--name', 'Skript')
        expect(said).toEqual({ text: expect.stringContaining('Client-Token angelegt: Skript'), exitCode: 0 })
        const [token = ''] = /mmc_[\w-]{43}/.exec(said.text) ?? []
        profile.callWith(token)
        expect(await status()).toMatchObject({ ok: true, result: { window: 'none', access: 'see' } })
        expect((await profile.runInTerminal('token', 'list')).text).not.toContain(token)
      })

      await test.step('Nach einem Neustart gilt das Token, die Stufe erst nach grant', async () => {
        first.interrupt()
        await expect.poll(first.exitCode, ready).toBe(0)
        const second = profile.serve()
        await expect.poll(second.text, ready).toContain('Kern bereit')
        expect(await status()).toMatchObject({ ok: false, reason: 'access-pending' })
        expect((await profile.runInTerminal('token', 'grant', '--name', 'Skript')).exitCode).toBe(0)
        expect(await status()).toMatchObject({ ok: true })
      })

      await test.step('revoke: Der Aufruf mit dem Token wird abgewiesen', async () => {
        expect((await profile.runInTerminal('token', 'revoke', '--name', 'Skript')).exitCode).toBe(0)
        expect(await status()).toMatchObject({ ok: false, reason: 'no-caller' })
        expect(await profile.pages()).toBe(0)
      })
    })
  }
  tokenJourney()

  test('Stirbt die CLI, bleibt kein Kern zurück', async () => {
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    terminal.kill()
    await expect.poll(profile.doorOpen, ready).toBe(false)
    await expect.poll(() => profile.pages().catch(() => 'fort'), ready).toBe('fort')
  })

  test('Eine nicht abgefangene Ausnahme öffnet ohne Fenster keinen Dialog: Der Kern antwortet weiter', async () => {
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    // Ein Dialog von Electron hielte den Kern an oder beendete ihn (Linux ohne Anzeige); darum erst danach fragen.
    await profile.inCore(`setTimeout(() => { throw new Error('Probe') }, 0)`)
    await new Promise((done) => setTimeout(done, 1_000))
    expect((await profile.run('view', 'windows')).exitCode).toBe(3)
    terminal.interrupt()
    await expect.poll(terminal.exitCode, ready).toBe(0)
  })

  for (const signal of coreSignals.filter((name) => name !== 'SIGINT'))
    test(`${signal} an den Kern ohne laufende Arbeit: Er endet geordnet`, async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await terminal.signalCore(signal)
      await expect.poll(terminal.exitCode, ready).toBe(0)
      expect(profile.doorOpen()).toBe(false)
    })

  // Der Fall nimmt sich die Anzeige selbst weg und läuft so auch unter xvfb-run.
  if (canLackDisplay)
    test.describe('ohne Anzeige', () => {
      test.use({ display: false })

      test('Ein Start der App öffnet kein Fenster: Der Kern läuft weiter, der Start nennt den Grund', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        const core = await profile.inCore('return process.pid')
        const { exitCode, stderr } = await profile.openApp()
        await new Promise((done) => setTimeout(done, 2_000))
        expect(terminal.exitCode()).toBeUndefined()
        expect(await profile.inCore('return process.pid')).toBe(core)
        expect(await profile.pages()).toBe(0)
        expect((await profile.run('view', 'windows')).exitCode).toBe(3)
        expect(stderr).toContain('Der laufende Kern hat keine Anzeige')
        expect(exitCode).toBe(1)
      })

      test('Der Start nennt den Grund auch ohne Schalter für Electron, bevor es die Anzeige öffnet', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        for (const DISPLAY of [undefined, '', ':7777'])
          await test.step(`DISPLAY ${DISPLAY === undefined ? 'fehlt' : `„${DISPLAY}“`}`, async () => {
            const { exitCode, stderr } = await profile.openApp({ ownDisplay: { DISPLAY } })
            expect(stderr).toContain('Der laufende Kern hat keine Anzeige')
            expect(stderr).not.toContain('Missing X server')
            expect(exitCode).toBe(1)
          })
        expect(terminal.exitCode()).toBeUndefined()
        expect((await profile.run('view', 'windows')).exitCode).toBe(3)
      })

      tokenJourney()
    })

  // Arbeit beginnt nur in einem Fenster; wo keines aufgehen kann, prüft serve-core.test.ts denselben Weg.
  if (canOpenWindows)
    test.describe('mit laufender Arbeit hinter einem Fenster im Tray', () => {
      test.use({ tray: true })

      /** Die Arbeit läuft auch nach zwei Sekunden noch, und die Tür ist offen. */
      async function goesOn() {
        await new Promise((done) => setTimeout(done, 2_000))
        expect(await profile.workRuns()).toBe(true)
        expect(profile.doorOpen()).toBe(true)
      }
      const endWork = () => profile.inCore('setTimeout(() => windows()[0].destroy(), 0)')

      for (const [gone, way] of /** @type {const} */ ([
        ['Stirbt die CLI', 'kill'],
        ['Schließt das Terminal', 'close']
      ]))
        test(`${gone}, läuft sie weiter, und erst danach endet der Kern`, async () => {
          const terminal = profile.serve()
          await expect.poll(terminal.text, ready).toContain('Kern bereit')
          await profile.hiddenWork()
          terminal[way]()
          await expect.poll(terminal.exitCode, ready).toBeDefined()
          await goesOn()
          await endWork()
          await expect.poll(profile.doorOpen, ready).toBe(false)
          await expect.poll(() => profile.pages().catch(() => 'fort'), ready).toBe('fort')
        })

      for (const signal of coreSignals.filter((name) => name !== 'SIGHUP'))
        test(`Ein zweites ${signal} binnen fünf Sekunden beendet den Kern geordnet`, async () => {
          const terminal = profile.serve()
          await expect.poll(terminal.text, ready).toContain('Kern bereit')
          await profile.hiddenWork()
          const core = await profile.inCore('return process.pid')
          process.kill(core, signal)
          await expect.poll(terminal.text, ready).toContain('Kern läuft weiter: in einem Terminal läuft ein Programm')
          expect(alive(core)).toBe(true)
          process.kill(core, signal)
          await expect.poll(terminal.exitCode, ready).toBe(0)
          expect(profile.doorOpen()).toBe(false)
          await expect.poll(() => alive(core), ready).toBe(false)
        })

      test('Kein einzelnes Signal und kein Beenden von anderer Seite beendet sie', async () => {
        const terminal = profile.serve()
        /** Wie oft die CLI schon sagte, was den Kern hält. */
        const refusals = () =>
          terminal.text().split('Kern läuft weiter: in einem Terminal läuft ein Programm').length - 1
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.hiddenWork()

        await test.step('Strg+C und app.quit() von anderer Seite: Die CLI sagt es jedes Mal, niemand fragt', async () => {
          terminal.interrupt()
          await expect.poll(refusals, ready).toBe(1)
          await profile.inCore('setTimeout(() => electron.app.quit(), 0)')
          await expect.poll(refusals, ready).toBe(2)
          expect(await profile.windowsShown()).toBe(0)
        })

        await test.step('Signale an den Kern: ebenso; SIGHUP zählt wie das Ende der CLI und bleibt still', async () => {
          let said = refusals()
          for (const signal of coreSignals) {
            // Zwei binnen fünf Sekunden beendeten ihn (A25).
            await new Promise((done) => setTimeout(done, FORCE_WITHIN_MS + 500))
            await terminal.signalCore(signal)
            if (signal !== 'SIGHUP') await expect.poll(refusals, ready).toBe(++said)
          }
          await goesOn()
          expect(refusals()).toBe(said)
          expect(terminal.exitCode()).toBeUndefined()
        })

        await test.step('Ist die Arbeit zu Ende, endet auch der Kern, und seine Tür ist zu', async () => {
          await endWork()
          await expect.poll(terminal.exitCode, ready).toBe(0)
          expect(profile.doorOpen()).toBe(false)
        })
      })

      test('minimap stop beendet sie nicht; ein zweites Strg+C binnen fünf Sekunden beendet den Kern geordnet', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.hiddenWork()
        const core = await profile.inCore('return process.pid')

        await test.step('stop nennt den Grund, zweimal, und setzt nichts durch', async () => {
          for (const _time of [1, 2])
            expect(await profile.runInTerminal('stop')).toEqual({
              text: expect.stringContaining('in einem Terminal läuft ein Programm (program-running)'),
              exitCode: 1
            })
          await goesOn()
        })

        await test.step('Strg+C nennt denselben Grund, das zweite beendet: Exitcode 0, Tür und Prozess weg', async () => {
          terminal.interrupt()
          await expect.poll(terminal.text, ready).toContain('Noch einmal Strg+C beendet ihn trotzdem')
          expect(terminal.exitCode()).toBeUndefined()
          terminal.interrupt()
          await expect.poll(terminal.exitCode, ready).toBe(0)
          expect(profile.doorOpen()).toBe(false)
          await expect.poll(() => alive(core), ready).toBe(false)
        })
      })

      test('Eine laufende Session hält den Kern, eine ruhende nicht', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.setSession('busy')
        await profile.openProject()
        await profile.closeWindow()
        await expect.poll(profile.windowsShown).toBe(0)
        // Der Kern kennt die Session, sobald er die Liste der CLI von Claude gelesen hat.
        await expect
          .poll(
            () => profile.inPage(`window.minimap.sessions.list().then(({ sessions }) => sessions[0]?.status)`),
            ready
          )
          .toBe('running')
        const refused = await profile.runInTerminal('stop')
        expect(refused).toEqual({ text: expect.stringContaining('(session-running)'), exitCode: 1 })
        terminal.interrupt()
        await expect.poll(terminal.text, ready).toContain('Kern läuft weiter: eine Session läuft')
        terminal.close()
        await expect.poll(terminal.exitCode, ready).toBeDefined()
        await new Promise((done) => setTimeout(done, 2_000))
        expect(profile.doorOpen()).toBe(true)
        await profile.setSession('idle')
        await expect.poll(profile.doorOpen, ready).toBe(false)
      })

      test('Ungespeicherte Änderungen im Tray halten den Kern, bis es keine mehr sind', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.openProject()
        await profile.openFile()
        await profile.typeInFile('Notiz!')
        await profile.closeWindow()
        await expect.poll(profile.windowsShown).toBe(0)
        expect(await profile.runInTerminal('stop')).toEqual({
          text: expect.stringContaining('ungespeicherte Änderungen (unsaved-changes)'),
          exitCode: 1
        })
        terminal.close()
        await expect.poll(terminal.exitCode, ready).toBeDefined()
        await new Promise((done) => setTimeout(done, 2_000))
        expect(profile.doorOpen()).toBe(true)
        await profile.typeInFile('Notiz')
        await expect.poll(profile.doorOpen, ready).toBe(false)
      })

      test('Auch neben einem Rahmen, der nie fertig lädt, gehen ungespeicherte Änderungen nicht verloren', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.openProject()
        await profile.openFile()
        await profile.typeInFile('Notiz!')
        await profile.hangFrame()
        await profile.closeWindow()
        await expect.poll(profile.windowsShown).toBe(0)
        expect(await profile.runInTerminal('stop')).toEqual({
          text: expect.stringContaining('ungespeicherte Änderungen (unsaved-changes)'),
          exitCode: 1
        })
        expect(await profile.fileText()).toBe('Notiz!')
        expect(terminal.exitCode()).toBeUndefined()
      })

      test('Ein Fenster im Tray ohne Arbeit hält nichts: stop beendet den Kern (E261)', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.openProject()
        expect(await profile.runInTerminal('stop')).toEqual({
          text: expect.stringContaining('ein Fenster ist offen (window-open)'),
          exitCode: 1
        })
        expect(await profile.windowsShown()).toBe(1)
        await profile.closeWindow()
        await expect.poll(profile.windowsShown).toBe(0)
        expect(await profile.runInTerminal('stop')).toEqual({
          text: expect.stringContaining('Kern beendet'),
          exitCode: 0
        })
        await expect.poll(terminal.exitCode, ready).toBe(0)
      })
    })

  if (canOpenWindows)
    test.describe('ein Prozess für Kern und Fenster', () => {
      test('serve, dann die App: Derselbe Prozess öffnet das Fenster, und ohne es läuft er weiter', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        const core = await profile.inCore('return process.pid')
        const door = await profile.door()
        // Die Tür antwortet die ganze Zeit, nicht nur vorher und nachher.
        const answers = watchDoor(() => profile.run('view', 'windows'))
        await profile.openProject()
        expect(await profile.windowsShown()).toBe(1)
        expect(await profile.inCore('return process.pid')).toBe(core)
        await profile.closeWindow()
        await expect.poll(profile.pages, ready).toBe(0)
        await new Promise((done) => setTimeout(done, 1_000))
        expect(new Set(await answers.stop())).toEqual(new Set([3]))
        expect(await profile.inCore('return process.pid')).toBe(core)
        expect(await profile.door()).toBe(door)
        expect(terminal.exitCode()).toBeUndefined()
        terminal.interrupt()
        await expect.poll(terminal.exitCode, ready).toBe(0)
      })

      test('die App, dann serve: kein zweiter Prozess, und stop beendet sie nicht', async () => {
        void profile.openApp()
        await expect.poll(profile.doorOpen, ready).toBe(true)
        const door = await profile.door()
        expect(await profile.run('serve')).toEqual({ stdout: 'Kern läuft schon\n', stderr: '', exitCode: 0 })
        expect((await profile.run('view', 'windows')).exitCode).toBe(3)
        expect(await profile.runInTerminal('stop')).toEqual({
          text: expect.stringContaining('(not-served)'),
          exitCode: 1
        })
        expect(await profile.door()).toBe(door)
        await profile.expectOneCore()
      })

      test('Schließt das Terminal bei offenem Fenster, läuft der Kern weiter und endet mit dem Fenster', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.openProject()
        terminal.close()
        await expect.poll(terminal.exitCode, ready).toBeDefined()
        await new Promise((done) => setTimeout(done, 2_000))
        expect(profile.doorOpen()).toBe(true)
        expect(await profile.windowsShown()).toBe(1)
        await profile.closeWindow()
        await expect.poll(profile.doorOpen, ready).toBe(false)
        await expect.poll(() => profile.pages().catch(() => 'fort'), ready).toBe('fort')
      })
    })

  test('minimap stop aus einem zweiten Terminal beendet den Kern; ohne Terminal nie', async () => {
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    expect(await profile.run('stop')).toEqual({
      stdout: '',
      stderr: 'nur an einem Terminal möglich (no-terminal)\n',
      exitCode: 3
    })
    expect(await profile.runInTerminal('stop')).toEqual({ text: expect.stringContaining('Kern beendet'), exitCode: 0 })
    expect(profile.doorOpen()).toBe(false)
    await expect.poll(terminal.exitCode, ready).toBe(0)
    expect(await profile.runInTerminal('stop')).toEqual({
      text: expect.stringContaining('(app-not-running)'),
      exitCode: 5
    })
  })

  test('Direkt nach stop startet serve wieder, auch wenn der alte Kern noch endet', async () => {
    const first = profile.serve()
    await expect.poll(first.text, ready).toContain('Kern bereit')
    expect(await profile.runInTerminal('stop')).toMatchObject({ exitCode: 0 })
    const second = profile.serve()
    await expect.poll(second.text, ready).toContain('Kern bereit')
    second.interrupt()
    await expect.poll(second.exitCode, ready).toBe(0)
  })

  test('Schließt das Terminal ohne laufende Arbeit, endet der Kern', async () => {
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    const core = await profile.inCore('return process.pid')
    terminal.close()
    await expect.poll(profile.doorOpen, ready).toBe(false)
    await expect.poll(() => alive(core), ready).toBe(false)
  })

  test('Zwei gleichzeitige Starts von serve ergeben einen Kern, und keiner öffnet ein Fenster', async () => {
    await profile.grant('see')
    for (const _round of [1, 2, 3, 4, 5]) {
      const terminals = [profile.serve({ watched: false }), profile.serve({ watched: false })]
      const texts = () => terminals.map((terminal) => terminal.text().trim()).toSorted()
      await expect.poll(texts, ready).toEqual(['Kern bereit', 'Kern läuft schon'])
      await profile.expectOneCore()
      const { stdout } = await profile.run('core', 'status', '--json')
      expect(JSON.parse(stdout)).toMatchObject({ ok: true, result: { window: 'none' } })
      expect(await profile.runInTerminal('stop')).toMatchObject({ exitCode: 0 })
      await expect.poll(() => terminals.map((terminal) => terminal.exitCode()), ready).toEqual([0, 0])
    }
  })

  if (canOpenWindows && canLackDisplay)
    test('Eine liegen gebliebene Datei der Tür sagt nichts über die Anzeige: Zwei schnelle Starts öffnen ein Fenster', async () => {
      await profile.leaveDoor({ address: '/tmp/minimap-door-fort/door.sock', windows: 'none' })
      /** @type {Awaited<ReturnType<typeof profile.openApp>>[]} */
      const ended = []
      for (const _start of [1, 2]) void profile.openApp().then((end) => ended.push(end))
      await expect.poll(() => ended.length, ready).toBe(1)
      expect(ended[0]).toEqual({ exitCode: 0, stderr: expect.not.stringContaining('keine Anzeige') })
      await profile.expectOneCore()
    })

  if (canOpenWindows)
    test('serve und App zugleich ergeben einen Kern mit einer Tür und immer ein Fenster', async () => {
      for (const round of [1, 2, 3, 4, 5]) {
        // Je Runde ein eigenes Profil: Welcher der beiden Starts der Kern wurde, entscheidet, wie er endet.
        const own = await serveProfile({ display: true })
        try {
          await own.grant('see')
          // Abwechselnd zuerst die App oder serve.
          if (round % 2) void own.openApp()
          const terminal = own.serve()
          if (!(round % 2)) void own.openApp()
          await expect.poll(terminal.text, ready).toMatch(/Kern (bereit|läuft schon)/)
          const shown = async () => {
            const { stdout } = await own.run('core', 'status', '--json')
            return JSON.parse(stdout).result?.window
          }
          await expect.poll(shown, ready).toBe('open')
          // Mit dem Token von `grant` antwortet die Tür, statt nach dem Aufrufer zu fragen.
          expect((await own.run('view', 'windows')).exitCode).toBe(0)
          await own.expectOneCore()
        } finally {
          await own.close()
        }
      }
    })
})
