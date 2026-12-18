// Die Ausgangslage, die viele Jobs teilen: `agents.json`, wie `seedFixtures` sie anlegt, Sessions im
// Hintergrund mit dem nachgebauten `claude attach` (tests/e2e/fixtures/terminal-fixture.cjs, schreibt jede
// Eingabe in `eingabe-<attachId>`) und Einstellungen über die App.
import { createHash } from 'node:crypto'
import { readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { seededAgents } from '../fixtures/fixtures.mjs'
import { e2eRoot, inPage, waitUntil } from './harness.mjs'
import { project } from './shared.mjs'

export const agentsFile = join(e2eRoot, 'agents.json')
const settingsFile = join(e2eRoot, 'profile', 'settings.json')
/** Die beendete Session „Startseite entwerfen“ aus Nordlicht; sie läuft, wo nichts anderes steht, im Hintergrund. */
export const finishedSessionId = '00000000-0000-4000-8000-000000000003'

/**
 * `agents.json` der Vorlage, aus der Quelle (`seedFixtures`) statt von der Platte: Was eine Journey davor
 * liegen ließ, wird so nie zur Ausgangslage der nächsten.
 */
export const seededAgentsText = () => JSON.stringify(seededAgents(e2eRoot))
/** Schreibt `agents.json` der Vorlage zurück. */
export const restoreAgents = () => writeFile(agentsFile, seededAgentsText())

/** Diese Sessions laufen zusätzlich, wie `claude agents` sie meldet; ein Eintrag der Vorlage mit derselben ID weicht. */
export function runAgents(...entries) {
  const ids = new Set(entries.map(({ sessionId }) => sessionId))
  const seeded = seededAgents(e2eRoot).filter(({ sessionId }) => !ids.has(sessionId))
  return writeFile(agentsFile, JSON.stringify([...seeded, ...entries]))
}

/**
 * @typedef {object} Running
 * @property {string} attachId Die Kennung für `claude attach`; ihr Anfang wählt das Verhalten der Fixture.
 * @property {string} [sessionId] Ohne: „Startseite entwerfen“.
 * @property {string} [name] Der Name, solange es kein Transkript gibt.
 * @property {string} [status] Ohne: `idle`.
 * @property {string} [cwd] Ohne: Nordlicht.
 */

/**
 * Sessions laufen für diese Journey im Hintergrund; vor `openProject()` aufrufen. Je Session eine
 * attachId oder ein `Running`.
 * @param {...(string | Running)} running
 */
export function runInBackground(...running) {
  return runAgents(
    ...running.map((one) => {
      const {
        attachId,
        sessionId = finishedSessionId,
        name,
        status = 'idle',
        cwd = project
      } = typeof one === 'string' ? { attachId: one } : one
      return { sessionId, id: attachId, name, kind: 'background', status, cwd, startedAt: Date.now() }
    })
  )
}

const inputFile = (attachId) => join(e2eRoot, `eingabe-${attachId}`)
/** Was in der PTY der Session ankam, wie es das nachgebaute `claude attach` las. */
export const received = (attachId) => readFile(inputFile(attachId), 'utf8')
/** Ob das nachgebaute `attach` gerade läuft: Es legt die Mitschrift bei jedem Start neu an. */
export const attachRunning = (attachId) =>
  received(attachId).then(
    () => true,
    () => false
  )
/** Löscht die Mitschrift; so zeigt der nächste Start von `attach` sich. */
export const forgetReceived = (attachId) => rm(inputFile(attachId), { force: true })
/** Sobald es die Mitschrift gibt, läuft das nachgebaute `attach`. */
export const attachStarted = (attachId) =>
  waitUntil(() => attachRunning(attachId), { timeoutMsg: `Das nachgebaute attach für ${attachId} startete nicht.` })

/** Text als Eingefügtes (Bracketed Paste), wie das Terminal es schickt. */
export const pasted = (text) => `\x1b[200~${text}\x1b[201~`

/** Über die App wie ein Klick: Der Hauptprozess liest `settings.json` nur einmal (app-rahmen/50). */
export function setSettings(values) {
  return inPage(
    (changes) =>
      Promise.all(Object.entries(changes).map(([key, value]) => window.minimap.settings.set({ key, value }))),
    values
  )
}

/**
 * Setzt Schlüssel in `settings.json` auf der Platte. Die laufende App merkt das nicht; ein neuer Start
 * (auch der eines neuen Workers nach einem Fehler) liest sie. Mit `setSettings` zusammen gilt die Wahl
 * in beiden.
 */
export async function writeSettingsFile(values) {
  const stored = JSON.parse(await readFile(settingsFile, 'utf8').catch(() => '{}'))
  await writeFile(settingsFile, JSON.stringify({ ...stored, ...values }))
}

/**
 * Vergisst, was die Inbox über Nordlicht im Profil weiß (src/main/adapters/app-data/inbox-host.ts): die Bindung
 * (`inbox-roots/`), die an ihrer Kennung hängenden Journale (`inbox-checkpoint/`, `inbox-publication/`,
 * `inbox-claims/`) und deren Marken (`inbox-identities/`). Die Bindung legt die App beim ersten Zugriff an, etwa
 * für den Prüfchat der rechten Seitenleiste, und hält darin fest, ob der Ordner ein Repo ist und welchen
 * `.git`-Ordner er hat. Eine Journey, die Nordlicht zum Repo macht und `.git` danach löscht, ruft das danach auf:
 * Sonst passt die Bindung nicht mehr zum Ordner, die Inbox meldet für Nordlicht bis zum Ende des Laufs einen
 * Konflikt, und mit neuer Bindung wären die Journale der alten Kennung beschädigt (testarchitektur/80). Alle
 * Dateien heißen nach dem SHA-256 des echten Pfads; das Journal der Zustellungen bleibt, Job 13 stellt nichts zu.
 * Die Bindung geht zuletzt, damit die App bis dahin keine neue Kennung in ein altes Journal schreibt.
 */
export async function forgetInbox() {
  const name = createHash('sha256')
    .update(await realpath(project))
    .digest('hex')
  const profile = join(e2eRoot, 'profile')
  const files = [
    ...['checkpoint', 'publication', 'claims'].map((kind) =>
      join(profile, `inbox-${kind}`, 'agent-inbox', `${name}.jsonl`)
    ),
    ...['publication', 'claims'].map((kind) => join(profile, 'inbox-identities', `${kind}-${name}`)),
    join(profile, 'inbox-roots', name)
  ]
  for (const file of files) await rm(file, { force: true })
}
