// Eigenschaft: Ein Kern aus `minimap serve` bedient Ordner ohne Fenster (agenten-zugriff/47): die aus `--folder` und den
// eines Client-Tokens, sobald ein Aufruf damit kommt; eine laufende Session darin hält ihn. Den Auslöser setzt ein
// Terminal, kein Fenster der App; darum hier und in keinem Job. Gerüst wie in `tokens-ohne-fenster.e2e.mjs`; Reihenfolge
// und Gründe prüfen tests/unit/main/app/serve-core.folders.test.ts und tests/unit/main/agent-api/gate.test.ts.
import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { canLackDisplay, canOpenWindows, serveProfile, rootWithoutSandbox } from '../support/serve-terminal.mjs'

const ready = { timeout: 30_000 }
/** Unter Linux läuft die Folge immer auch ohne Anzeige: Dort kann nie ein Fenster aufgehen. */
const displays = [...(canOpenWindows ? [true] : []), ...(canLackDisplay ? [false] : [])]

for (const display of displays)
  test.describe(`Eigenschaft › Umgebungen ohne Fenster › ${display ? 'mit' : 'ohne'} Anzeige`, () => {
    if (rootWithoutSandbox) return
    /** @type {Awaited<ReturnType<typeof serveProfile>>} */
    let profile
    test.beforeEach(async () => {
      profile = await serveProfile({ display })
    })
    test.afterEach(() => profile.close())

    /** Legt am Terminal ein Client-Token für den Ordner an. @param {string} folder @param {string} name */
    async function tokenFor(folder, name) {
      const { text } = await profile.runInTerminal('token', 'create', '--folder', folder, '--name', name)
      const [token = ''] = /mmc_[\w-]{43}/.exec(text) ?? []
      return token
    }
    /** @param {string} token @param {...string} args */
    async function ask(token, ...args) {
      profile.callWith(token)
      return JSON.parse((await profile.run(...args, '--json')).stdout)
    }

    test('serve --folder und Client-Tokens öffnen Umgebungen ohne Fenster', async () => {
      const first = join(profile.root, 'projekt')
      const second = join(profile.root, 'zwei')
      const late = join(profile.root, 'später')
      for (const folder of [first, second, late]) await mkdir(folder)
      // Schon vor dem Start: Der Kern fragt den Status, sobald der Ordner offen ist, danach nur in seinem Takt.
      await profile.setSession('busy')
      const terminal = profile.serve({ folders: [first, second] })
      await expect.poll(terminal.text, ready).toContain('Kern bereit')

      await test.step('core.status nennt jedem Token seinen Ordner aus --folder, nie den anderen', async () => {
        for (const folder of [first, second]) {
          const status = await ask(await tokenFor(folder, folder === first ? 'Eins' : 'Zwei'), 'core', 'status')
          expect(status).toMatchObject({ ok: true, result: { window: 'none', environments: [folder] } })
        }
      })

      await test.step('Ein Ordner, den nur das Token nennt, geht mit dem ersten Aufruf auf', async () => {
        const token = await tokenFor(late, 'Später')
        await rm(late, { recursive: true })
        expect(await ask(token, 'view', 'windows')).toMatchObject({ ok: false, reason: 'environment-not-open' })
        expect(await ask(token, 'core', 'status')).toMatchObject({ ok: true, result: { environments: [] } })
        await mkdir(late)
        expect(await ask(token, 'view', 'windows')).toMatchObject({ ok: true, result: { windows: [] } })
        expect(await ask(token, 'core', 'status')).toMatchObject({ ok: true, result: { environments: [late] } })
        expect(await profile.pages()).toBe(0)
      })

      await test.step('Eine laufende Session in einem dieser Ordner hält den Kern, bis sie ruht', async () => {
        const stop = async () => (await profile.runInTerminal('stop')).text
        expect(await stop()).toContain('(session-running)')
        expect(terminal.exitCode()).toBeUndefined()
        await profile.setSession('idle')
        await expect.poll(stop, ready).toContain('Kern beendet')
        await expect.poll(terminal.exitCode, ready).toBe(0)
      })
    })
  })
