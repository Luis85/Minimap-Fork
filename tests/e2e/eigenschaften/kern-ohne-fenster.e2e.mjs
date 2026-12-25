// Eigenschaft: `minimap serve` startet den Kern ohne Fenster, die CLI erreicht ihn über die lokale Tür, und mit Strg+C
// oder dem Ende der CLI endet er geordnet (agenten-zugriff/31, 32). Den Auslöser setzt ein Terminal, kein Fenster
// der App; darum hier und in keinem Job. Echt sind die CLI als Prozess, ein Terminal, das Programm der App mit seinem
// ganzen Zusammenbau, die Pipes dazwischen, Pipe oder Socket der Tür und ihre Datei. Die App des Gerüsts läuft nicht
// mit: Der Kern hat ein eigenes Profil. Reihenfolge, Gründe und Wörter prüfen tests/unit/main/app/serve-core.test.ts
// und minimap-serve.test.ts.
import { expect, test } from '@playwright/test'
import { serveProfile } from '../support/serve-terminal.mjs'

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

  test('Stirbt die CLI, bleibt kein Kern zurück', async () => {
    const terminal = profile.serve()
    await expect.poll(terminal.text, ready).toContain('Kern bereit')
    terminal.kill()
    await expect.poll(profile.doorOpen, ready).toBe(false)
    await expect.poll(() => profile.pages().catch(() => 'fort'), ready).toBe('fort')
  })
})
