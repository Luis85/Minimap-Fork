// Eigenschaft: `minimap serve` startet den Kern ohne Fenster, die CLI erreicht ihn über die lokale Tür, und mit Strg+C
// oder dem Ende der CLI endet er geordnet (agenten-zugriff/31, 32); `core.status` antwortet über CLI, HTTP und stdio
// gleich, mit und ohne Fenster (agenten-zugriff/34). Den Auslöser setzt ein Terminal, kein Fenster
// der App; darum hier und in keinem Job. Echt sind die CLI als Prozess, ein Terminal, das Programm der App mit seinem
// ganzen Zusammenbau, die Pipes dazwischen, Pipe oder Socket der Tür und ihre Datei. Die App des Gerüsts läuft nicht
// mit: Der Kern hat ein eigenes Profil. Reihenfolge, Gründe und Wörter prüfen tests/unit/main/app/serve-core.test.ts
// und minimap-serve.test.ts.
import { expect, test } from '@playwright/test'
import { canOpenWindows, coreSignals, serveProfile } from '../support/serve-terminal.mjs'

test.describe('Eigenschaft › Kern ohne Fenster', () => {
  /** @type {Awaited<ReturnType<typeof serveProfile>>} */
  let profile
  test.beforeEach(async () => {
    profile = await serveProfile()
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

  if (!canOpenWindows)
    test('Ohne Anzeige öffnet ein Start der App kein Fenster: Der Kern läuft weiter, der Start nennt den Grund', async () => {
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

  // Arbeit beginnt nur in einem Fenster; wo keines aufgehen kann, prüft serve-core.test.ts denselben Weg.
  if (canOpenWindows)
    test.describe('mit laufender Arbeit hinter einem verborgenen Fenster', () => {
      /** Die Arbeit läuft auch nach zwei Sekunden noch, und die Tür ist offen. */
      async function goesOn() {
        await new Promise((done) => setTimeout(done, 2_000))
        expect(await profile.workRuns()).toBe(true)
        expect(profile.doorOpen()).toBe(true)
      }
      const endWork = () => profile.inCore('setTimeout(() => windows()[0].destroy(), 0)')

      test('Stirbt die CLI, läuft sie weiter, und erst danach endet der Kern', async () => {
        const terminal = profile.serve()
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.hiddenWork()
        terminal.kill()
        await expect.poll(terminal.exitCode, ready).toBeDefined()
        await goesOn()
        await endWork()
        await expect.poll(profile.doorOpen, ready).toBe(false)
        await expect.poll(() => profile.pages().catch(() => 'fort'), ready).toBe('fort')
      })

      test('Kein Signal und kein Beenden von anderer Seite beendet sie', async () => {
        const terminal = profile.serve()
        /** Wie oft die CLI schon sagte, dass noch etwas läuft. */
        const refusals = () => terminal.text().split('Es läuft noch etwas').length - 1
        await expect.poll(terminal.text, ready).toContain('Kern bereit')
        await profile.hiddenWork()

        await test.step('Strg+C und app.quit() von anderer Seite: Die CLI sagt es jedes Mal, niemand fragt', async () => {
          terminal.interrupt()
          await expect.poll(refusals).toBe(1)
          await profile.inCore('setTimeout(() => electron.app.quit(), 0)')
          await expect.poll(refusals).toBe(2)
          expect(await profile.inCore('return windows()[0].isVisible()')).toBe(false)
        })

        await test.step('Signale an den Kern: ebenso; SIGHUP zählt wie das Ende der CLI und bleibt still', async () => {
          let said = refusals()
          for (const signal of coreSignals) {
            await terminal.signalCore(signal)
            if (signal !== 'SIGHUP') await expect.poll(refusals).toBe(++said)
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
    })
})
