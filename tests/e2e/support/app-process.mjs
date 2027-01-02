// Der Prozess der App: seine Umgebung beim Start und das harte Ende (testarchitektur/82, testarchitektur/96); aus
// harness.mjs herausgezogen. Beendet nur, was das Gerüst selbst gestartet hat, über die PID.
import { join } from 'node:path'
import { execFile } from 'node:child_process'

/** Die Umgebung dieses Prozesses ohne die Namen, die keinen Wert haben (Playwright nimmt nur Texte). */
export function definedEnvironment() {
  /** @type {Record<string, string>} */
  const env = {}
  for (const [name, value] of Object.entries(process.env)) if (value !== undefined) env[name] = value
  return env
}

/** Ob ein Prozess fort ist. @param {import('node:child_process').ChildProcess} child */
export const hasEnded = (child) => child.exitCode !== null || child.signalCode !== null

/**
 * Beendet einen Prozess samt seinen Kindern. Unter Linux und macOS führt der von Playwright gestartete Prozess eine
 * eigene Gruppe an; für einen anderen gilt nur er selbst.
 * @param {number} pid
 */
export async function killTree(pid) {
  if (process.platform === 'win32') {
    await new Promise((done) => execFile('taskkill', ['/PID', String(pid), '/T', '/F'], () => done(undefined)))
    return
  }
  for (const target of [-pid, pid])
    try {
      process.kill(target, 'SIGKILL')
      return
    } catch {
      // Keine Gruppe mit dieser Nummer oder schon fort.
    }
}

/**
 * Beendet die App samt ihren Kindprozessen und wartet, bis der gestartete Prozess fort ist. Ob das Profil frei ist, prüft
 * danach `freeProfile` (scripts/lib/e2e-start.mjs).
 * @param {import('node:child_process').ChildProcess} child
 */
export async function killHard(child) {
  if (hasEnded(child)) return
  const exited = new Promise((done) => child.once('exit', () => done(true)))
  if (child.pid) await killTree(child.pid)
  if (hasEnded(child)) return
  const gone = await Promise.race([exited, new Promise((done) => setTimeout(() => done(false), 10_000))])
  if (!gone) console.warn('[harness] Der Hauptprozess lebt auch 10 s nach dem harten Beenden noch.')
}

/** Startoptionen des Testprozesses, einschließlich der eigenen Electron-Kopie für die Windows-Messung.
 * @param {string} entry
 * @param {string} root
 * @param {Record<string,string>} env
 * @param {string[]} args
 */
export function launchOptions(entry, root, env, args) {
  const profile = join(root, 'profile')
  // MINIMAP_E2E_SCALE: eine andere Skalierung des Bildschirms, etwa 1.5 für die Aufnahmen (design-studio/14).
  return {
    // updates/03 misst den echten Paketnamen in einer eigenen Kopie, ohne weitere Electron-Apps im Ordner.
    ...(args.includes('--measure-update-processes') ? { executablePath: join(root, 'update-bin', 'Minimap.exe') } : {}),
    args: [
      entry,
      `--user-data-dir=${profile}`,
      `--force-device-scale-factor=${process.env.MINIMAP_E2E_SCALE ?? '1'}`,
      ...args
    ],
    env: { ...definedEnvironment(), ...env }
  }
}
