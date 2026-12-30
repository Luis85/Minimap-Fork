/** Steuert den GitHub-CLI-Ersatz für Rückmeldungen im Testprofil. */
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot } from './harness.mjs'

const home = join(e2eRoot, 'feedback-cli')

/**
 * Wählt die Antwort für künftige Aufrufe. `lost` speichert ein Issue und verliert dessen Antwort. `held` hält die
 * gültige Antwort nach dem Anlegen bis zur Freigabe zurück. Aufrufe und Issues bleiben beim Wechsel erhalten.
 * @param {'online' | 'signed-out' | 'lost' | 'held' | 'offline' | 'limited'} mode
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

/** Meldet, ob der Ersatz das Issue im Modus `held` bereits gespeichert hat. */
export async function heldFeedbackIssueCreated() {
  try {
    await access(join(home, 'issue-created'))
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false
    throw error
  }
}

/** Gibt die zurückgehaltene Antwort frei, auch wenn der Prozess noch auf dem Weg zum Signal ist. */
export const releaseFeedbackResponse = () => writeFile(join(home, 'release-response'), '')

/** Entfernt die Konfiguration, das Aufrufprotokoll und alle nachgebildeten Issues. */
export const removeFeedback = () => rm(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
