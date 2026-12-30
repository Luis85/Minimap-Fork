// Eigenschaft: `minimap serve` fragt im Terminal, wenn ein fremdes Programm eine Stufe braucht, und nur eine
// ausdrückliche Antwort dort erteilt sie, ohne dass je ein Fenster offen war (agenten-zugriff/46), mit und ohne Anzeige.
// Den Auslöser setzt ein Terminal, kein Fenster der App; darum hier und in keinem Job. Gerüst und Grenzen wie in
// `kern-ohne-fenster.e2e.mjs`; Wettlauf mit der Karte, Rahmen an der Tür und Wörter prüfen
// tests/unit/main/app/serve-core.requests.test.ts und serve-questions.test.ts.
import { cp, mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { canLackDisplay, canOpenWindows, serveProfile, rootWithoutSandbox } from '../support/serve-terminal.mjs'

const ready = { timeout: 30_000 }
const displays = [...(canOpenWindows ? [true] : []), ...(canLackDisplay ? [false] : [])]
const tracker = resolve(import.meta.dirname, '../../../fixtures/workflow-tracker/tracker')

for (const display of displays)
  test.describe(`Eigenschaft › Rückfrage ohne Fenster › ${display ? 'mit' : 'ohne'} Anzeige`, () => {
    if (rootWithoutSandbox) return
    /** @type {Awaited<ReturnType<typeof serveProfile>>} */
    let profile
    /** @type {string} */
    let folder
    test.beforeEach(async () => {
      profile = await serveProfile({ display })
      folder = join(profile.root, 'arbeit')
      await mkdir(folder)
      await cp(tracker, join(folder, '.scratch'), { recursive: true })
    })
    test.afterEach(() => profile.close())

    /** Legt ein Client-Token an; jeder weitere Aufruf nimmt es. @param {string} name */
    async function client(name) {
      const said = await profile.runInTerminal('token', 'create', '--folder', folder, '--name', name)
      const [token = ''] = /mmc_[\w-]{43}/.exec(said.text) ?? []
      profile.callWith(token)
      return token
    }
    const ticket = ['--feature', 'terminal', '--title', 'Neu', '--type', 'task', '--description', 'Etwas.']
    /** Legt ein Ticket an, was „Steuern“ verlangt. */
    const write = async () => JSON.parse((await profile.run('board', 'create-ticket', ...ticket, '--json')).stdout)

    test('Zustimmen im Terminal: Der nächste Aufruf legt das Ticket an; leer, vorher Getipptes und das Ende der Eingabe erteilen nie', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      const token = await client('Skript')

      await test.step('Was vor der Frage getippt ist, erteilt nichts, auch nicht der Rest der Zeile', async () => {
        // Kein Warten auf das Echo: Unter Windows erscheint Getipptes erst, wenn jemand liest. Dass es vor der Frage da
        // war, sagt unten die Antwort auf den Rest der Zeile; käme es erst danach an, erteilte `15m`.
        terminal.type('kern\r15')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
        await expect.poll(terminal.text).toMatch(/Client: Skript\s+Kennung: \S+\s+Ordner: .+arbeit\s+Stufe: Steuern/)
        terminal.type('m\r')
        await expect.poll(terminal.text).toContain('Zeile begann vor der Frage')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
      })

      await test.step('Enter allein und ein anderes Wort erteilen nichts', async () => {
        terminal.type('\r')
        await expect.poll(terminal.text).toContain('Nichts erteilt.')
        terminal.type('ja\r')
        await expect.poll(() => terminal.text().split('Nichts erteilt.').length).toBe(3)
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
      })

      await test.step('15m erteilt: Der nächste Aufruf gelingt', async () => {
        terminal.type('15m\r')
        await expect.poll(terminal.text).toContain('Zugriff erteilt\r\n')
        const made = await write()
        expect(made).toMatchObject({ ok: true })
        expect(await readFile(join(folder, made.result.ticket), 'utf8')).toContain('Neu')
        expect(await profile.pages()).toBe(0)
      })

      await test.step('Gehen zwei Fragen zu, während jemand tippt, erteilt der Rest der Zeile die dritte nicht; danach geht es', async () => {
        /** Ein neuer Client fragt an, und seine Frage steht da. @param {string} name */
        const asks = async (name) => {
          await client(name)
          expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
          await expect.poll(terminal.text).toContain(`Client: ${name}`)
        }
        await asks('Drittes')
        terminal.type('xy')
        await expect.poll(terminal.text).toContain('xy')
        for (const { closed, following } of [
          { closed: 'Drittes', following: 'Viertes' },
          { closed: 'Viertes', following: 'Fünftes' }
        ]) {
          const before = terminal.text().split('Anfrage nicht mehr offen').length
          await profile.runInTerminal('token', 'revoke', '--name', closed)
          await expect.poll(() => terminal.text().split('Anfrage nicht mehr offen').length).toBe(before + 1)
          await asks(following)
        }
        terminal.type('15m\r')
        await expect.poll(() => terminal.text().split('Zeile begann vor der Frage').length).toBe(3)
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
        terminal.type('15m\r')
        await expect.poll(() => terminal.text().split('Zugriff erteilt\r\n').length).toBe(3)
        expect(await write()).toMatchObject({ ok: true })
      })

      await test.step('Das Ende der Eingabe an der Frage eines anderen lässt sie offen; Strg+C beendet den Kern wie immer', async () => {
        await client('Zweites')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
        await expect.poll(terminal.text).toContain('Client: Zweites')
        terminal.endInput()
        await expect.poll(terminal.text).toContain('Anfragen bleiben offen')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
        expect(terminal.text()).not.toContain(token)
        terminal.interrupt()
        await expect.poll(terminal.exitCode, ready).toBe(0)
        expect(profile.doorOpen()).toBe(false)
      })
    })

    test('Ablehnen im Terminal: Der nächste Aufruf bekommt no-access; Strg+C an einer offenen Frage beendet den Kern', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await client('Skript')
      expect(await write()).toMatchObject({ reason: 'access-pending' })
      await expect.poll(terminal.text).toContain('Zugriff erteilen?')
      terminal.type('nein\r')
      await expect.poll(terminal.text).toContain('Zugriff abgelehnt')
      expect(await write()).toMatchObject({ ok: false, reason: 'no-access' })
      await client('Zweites')
      expect(await write()).toMatchObject({ reason: 'access-pending' })
      await expect.poll(terminal.text).toContain('Client: Zweites')
      terminal.interrupt()
      await expect.poll(terminal.exitCode, ready).toBe(0)
      expect(terminal.text()).not.toContain('Zugriff erteilt')
    })

    test('Schließt das Terminal an einer offenen Frage, endet der Kern wie ohne sie', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await client('Skript')
      expect(await write()).toMatchObject({ reason: 'access-pending' })
      await expect.poll(terminal.text).toContain('Zugriff erteilen?')
      terminal.close()
      await expect.poll(profile.doorOpen, ready).toBe(false)
    })

    test('Mit Menü: Tasten darin erteilen nichts, die Frage geht vor, danach ist es wieder da, und Strg+C beendet den Kern', async () => {
      const terminal = profile.serve({ menu: true })
      await expect.poll(terminal.text, ready).toContain('1  Protokoll live ansehen')
      const token = await client('Skript')

      await test.step('Enter öffnet das Protokoll; was davor und darin getippt ist, erteilt nichts', async () => {
        terminal.type('kern\r15')
        await expect.poll(terminal.text).toContain('app.start')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
        await expect.poll(terminal.text).toMatch(/Client: Skript\s+Kennung: \S+\s+Ordner: .+arbeit\s+Stufe: Steuern/)
        terminal.type('m\r')
        await expect.poll(terminal.text).toContain('Nichts erteilt.')
        expect(await write()).toMatchObject({ ok: false, reason: 'access-pending' })
      })

      await test.step('15m erteilt; danach nimmt das Menü wieder Tasten, und Strg+C beendet den Kern', async () => {
        terminal.type('15m\r')
        await expect.poll(terminal.text).toContain('Zugriff erteilt')
        expect(await write()).toMatchObject({ ok: true })
        const before = terminal.text().split('Server beenden').length
        terminal.type('\u001B')
        await expect.poll(() => terminal.text().split('Server beenden').length).toBeGreaterThan(before)
        expect(terminal.text()).not.toContain(token)
        terminal.interrupt()
        await expect.poll(terminal.exitCode, ready).toBe(0)
        expect(profile.doorOpen()).toBe(false)
      })
    })

    test('Schließt das Terminal am Menü, endet der Kern', async () => {
      const terminal = profile.serve({ menu: true })
      await expect.poll(terminal.text, ready).toContain('1  Protokoll live ansehen')
      terminal.close()
      await expect.poll(profile.doorOpen, ready).toBe(false)
    })

    test('Ohne Terminal keine Rückfrage: Die Anfrage bleibt offen, gleich was in der Eingabe steht', async () => {
      const piped = profile.servePiped()
      await expect.poll(piped.text, ready).toContain('Kern bereit')
      await client('Skript')
      expect(await write()).toMatchObject({ reason: 'access-pending' })
      piped.type('kern\n15m\n')
      expect(await write()).toMatchObject({ reason: 'access-pending' })
      expect(piped.text()).toBe('Kern bereit\n')
    })
  })
