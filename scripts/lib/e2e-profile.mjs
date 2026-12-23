// Das Testprofil nach einem gescheiterten Fall (testarchitektur/96): Alle Fälle einer Stufe teilen sich ein Profil, und was
// ein Fall über die App aufräumt (etwa Sandbox-Projekte), bleibt liegen, wenn die App dabei schon tot ist. run.mjs
// hält darum das Profil fest, wie es die Stufe anlegt; nach einem gescheiterten Fall startet Playwright einen neuen
// Worker, und das Gerüst stellt es her, bevor die App startet (tests/e2e/support/harness.mjs). Jede Datei stellt ihre
// Ausgangslage selbst her (docs/e2e-teststrategie.md), also fehlt keiner etwas.
import { existsSync } from 'node:fs'
import { cp, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** @param {string} root das Verzeichnis des Laufs */
const profileOf = (root) => join(root, 'profile')
/** @param {string} root */
const templateOf = (root) => join(root, 'profile-vorlage')

/**
 * Hält das angelegte Profil als Vorlage fest, vor dem ersten Start der App.
 * @param {string} root
 */
export async function keepSeededProfile(root) {
  await cp(profileOf(root), templateOf(root), { recursive: true })
}

/**
 * Stellt das Profil aus der Vorlage her; die App muss beendet sein. Unter Windows hält ein eben beendeter Prozess seine
 * Dateien noch kurz. Ohne Vorlage bleibt das Profil, wie es ist. Lässt sich ein Rest nicht löschen, kommt die Vorlage
 * trotzdem darüber, und der Fehler geht weiter.
 * @param {string} root
 */
export async function restoreSeededProfile(root) {
  if (!existsSync(templateOf(root))) return
  try {
    await rm(profileOf(root), { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  } finally {
    await cp(templateOf(root), profileOf(root), { recursive: true })
  }
}
