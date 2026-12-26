// Eigenschaft: `minimap token` lässt ein fremdes Programm an einen Kern aus `minimap serve` heran, ohne dass je ein Fenster
// offen war (agenten-zugriff/35): create, Aufruf, Neustart, grant, revoke, mit und ohne Anzeige. Den Auslöser setzt ein
// Terminal, kein Fenster der App; darum hier und in keinem Job. Gerüst und Grenzen wie in `kern-ohne-fenster.e2e.mjs`;
// Gründe, Exitcodes und Wörter prüfen tests/unit/main/app/minimap-token.test.ts und
// tests/unit/main/agent-api/token-desk.test.ts.
import { expect, test } from '@playwright/test'
import { canLackDisplay, canOpenWindows, serveProfile, rootWithoutSandbox } from '../support/serve-terminal.mjs'

const ready = { timeout: 30_000 }
/** Unter Linux läuft die Folge immer auch ohne Anzeige: Dort kann nie ein Fenster aufgehen. */
const displays = [...(canOpenWindows ? [true] : []), ...(canLackDisplay ? [false] : [])]

for (const display of displays)
  test.describe(`Eigenschaft › Tokens ohne Fenster › ${display ? 'mit' : 'ohne'} Anzeige`, () => {
    if (rootWithoutSandbox) return
    /** @type {Awaited<ReturnType<typeof serveProfile>>} */
    let profile
    test.beforeEach(async () => {
      profile = await serveProfile({ display })
    })
    test.afterEach(() => profile.close())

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
  })
