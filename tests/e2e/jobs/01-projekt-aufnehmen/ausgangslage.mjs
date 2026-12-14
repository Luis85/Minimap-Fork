// Ausgangslage für Job 01 „Projekt aufnehmen“ (job.md): Nordlicht und dazu leere Ordner neben
// Nordlicht, die eine Journey öffnet. Sie kommen in „Zuletzt geöffnet“ und gehen danach wieder heraus,
// damit die Startseite der Journeys danach nur Nordlicht zeigt.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, ensureClaude, inPage, test } from '../../support/harness.mjs'

/** Der Pfad eines Ordners neben Nordlicht im Testprofil. */
export const folder = (name) => join(e2eRoot, name)

/** Liegt diese Datei im Testprofil, fehlt `claude` (tests/fakes/platform.ts). */
const claudeMissingFlag = join(e2eRoot, 'claude-fehlt')

/**
 * Schaltet das Angebot „Projekt einrichten“ beim Öffnen eines neuen Ordners ein oder aus, wie das
 * Häkchen im Menü: Der Hauptprozess liest `settings.json` nur einmal (app-rahmen/50).
 */
const offerSetup = (on) => inPage((value) => window.minimap.settings.set({ key: 'setupAutoOffer', value }), on)

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe`: Jede Journey beginnt mit leeren Ordnern
 * `folders`; nach dem Use Case sind sie fort und nicht mehr in „Zuletzt geöffnet“. Mit `setupOffer`
 * bietet Minimap beim Öffnen eines neuen Ordners „Projekt einrichten“ an (im Testprofil sonst aus).
 * @param {{ folders?: string[], setupOffer?: boolean }} [options]
 */
export function ausgangslage({ folders = [], setupOffer = false } = {}) {
  if (setupOffer) {
    test.beforeAll(() => offerSetup(true))
    test.afterAll(() => offerSetup(false))
  }
  test.beforeEach(async () => {
    for (const name of folders) {
      await rm(folder(name), { recursive: true, force: true })
      await mkdir(folder(name), { recursive: true })
    }
  })
  test.afterAll(async () => {
    for (const name of folders) {
      await inPage((path) => window.minimap.environments.forget(path), folder(name))
      await rm(folder(name), { recursive: true, force: true })
    }
  })
}

/**
 * Für die Journey ohne `claude`: `withoutClaude()` lässt es fehlen, `installClaude()` legt es wieder
 * hin. Nach jeder Journey ist es da und geprüft, auch wenn sie mittendrin scheiterte; sonst fehlte es
 * allen Journeys danach.
 */
export function claudeAusgangslage() {
  const installClaude = () => rm(claudeMissingFlag, { force: true })
  test.afterEach(async () => {
    await installClaude()
    // Scheiterte die Journey bei offener Fehlerbehebung, verdeckt deren Dialog die Warnung.
    const retry = byRole('button', 'Erneut prüfen', byRole('dialog', 'Claude Code ist nicht bereit'))
    if (await retry.isVisible()) await retry.click()
    await ensureClaude()
  })
  return { withoutClaude: () => writeFile(claudeMissingFlag, ''), installClaude }
}
