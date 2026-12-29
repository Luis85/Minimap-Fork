/** Steuert den GitHub-CLI-Ersatz für Rückmeldungen im Testprofil. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot } from './harness.mjs'

const home = join(e2eRoot, 'feedback-cli')

/**
 * Wählt die Antwort für künftige Aufrufe. `lost` speichert ein Issue und verliert dessen Antwort. Aufrufe und Issues
 * aus früheren Aufrufen bleiben beim Wechsel erhalten.
 * @param {'online' | 'signed-out' | 'lost' | 'offline' | 'limited'} mode
 */
export async function configureFeedback(mode = 'online') {
  await mkdir(home, { recursive: true })
  await writeFile(join(home, 'mode'), mode)
}

/**
 * Gibt erlaubte Aufrufe in ihrer Reihenfolge zurück. Nur ein POST hat Eingabedaten.
 * @returns {Promise<{ args: string[], input: null | { title: string, body: string } }[]>}
 */
export async function feedbackCalls() {
  const lines = await readFile(join(home, 'calls.jsonl'), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
  return lines
    ? lines
        .trimEnd()
        .split('\n')
        .map((line) => JSON.parse(line))
    : []
}

/** Entfernt die Konfiguration, das Aufrufprotokoll und alle nachgebildeten Issues. */
export const removeFeedback = () => rm(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
