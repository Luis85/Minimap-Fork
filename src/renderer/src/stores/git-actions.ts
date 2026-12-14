import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { api } from '../app/api'
import { needsSessionGuard, type GitAction, type GitActionOutcome } from '../../../shared/git/git-actions'
import type { FolderSession } from '../../../shared/git/main-folder-sessions'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

/** So viel Ausgabe eines sichtbaren Laufs hält der Store; das Terminal zeigt sie beim Aufklappen. */
const KEPT_OUTPUT_CHARS = 200_000

/** Die Aktion, die gerade läuft. */
interface RunningGitAction {
  requestId: number
  action: GitAction
  /** Die Ausgabe von Fetch, Pull und Push bisher, auch solange das Terminal zu ist. */
  output: string
  /** Git hat gefragt: Das Terminal unter der Aktion ist aufgeklappt (I6). */
  open: boolean
}

/**
 * Die schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04): Je
 * Fenster läuft höchstens eine; der Hauptprozess sperrt dazu je Ordner. Die
 * Knöpfe der Leiste (Tickets 05–11) rufen `run`, fragen vorher mit
 * `needsGuard` und `sessionsInFolder` nach laufenden Sessions (I4) und zeigen
 * den Grund eines Scheiterns als Wort (`m().gitActions.reasons`). Das Terminal unter
 * der Aktion zeigt `running.output`, sobald `running.open` ist, und schickt
 * Tasten mit `input`.
 */
export const useGitActionsStore = defineStore('gitActions', () => {
  const running = shallowRef<RunningGitAction>()
  /** Wie die letzte Aktion endete; die Leiste zeigt einen Grund, bis die nächste beginnt. */
  const last = shallowRef<{ action: GitAction; result: GitActionOutcome }>()
  let requests = 0

  /** Ausgabe und Abfrage kommen aus dem Hauptprozess; nur die des laufenden Laufs zählen. */
  const follow = followOnce(() => [
    api.gitActions.onOutput(({ requestId, data }) => {
      const now = running.value
      if (now?.requestId === requestId)
        running.value = { ...now, output: (now.output + data).slice(-KEPT_OUTPUT_CHARS) }
    }),
    api.gitActions.onPrompt(({ requestId }) => {
      const now = running.value
      if (now?.requestId === requestId) running.value = { ...now, open: true }
    })
  ])

  /** Führt die Aktion aus und gibt ihr Ergebnis; läuft schon eine in diesem Fenster: `busy`. */
  async function run(action: GitAction): Promise<GitActionOutcome> {
    if (running.value) return { ok: false, reason: 'busy' }
    const requestId = ++requests
    running.value = { requestId, action, output: '', open: false }
    last.value = undefined
    let result: GitActionOutcome
    try {
      result = await api.gitActions.run({ requestId, action })
    } catch (error) {
      reportError('Git-Aktion', error)
      result = { ok: false, reason: 'failed' }
    }
    if (running.value?.requestId === requestId) running.value = undefined
    last.value = { action, result }
    return result
  }

  /** Tasten aus dem aufgeklappten Terminal; sie gehen nur an das laufende `git`. */
  function input(data: string): void {
    const now = running.value
    if (now) api.gitActions.input({ requestId: now.requestId, data })
  }

  function resize(cols: number, rows: number): void {
    const now = running.value
    if (now) api.gitActions.resize({ requestId: now.requestId, cols, rows })
  }

  /** „Abbrechen“ am sichtbaren Lauf: Er endet mit `cancelled`. */
  function cancel(): void {
    const now = running.value
    if (!now) return
    api.gitActions
      .cancel({ requestId: now.requestId })
      .catch((error: unknown) => reportError('Git-Aktion abbrechen', error))
  }

  /** Die Sessions, die im Hauptordner arbeiten, für die Rückfrage (I4); ohne Antwort keine. */
  async function sessionsInFolder(): Promise<FolderSession[]> {
    try {
      return await api.gitActions.sessionsInFolder()
    } catch (error) {
      reportError('Sessions im Ordner lesen', error)
      return []
    }
  }

  /** Fragt die Aktion vorher nach Sessions im Hauptordner (I4)? Wechseln, Pull, Verwerfen, Stash ja; Vormerken, Commit, Fetch, Push nein. */
  const needsGuard = (action: GitAction): boolean => needsSessionGuard(action.kind)

  return { running, last, follow, run, input, resize, cancel, sessionsInFolder, needsGuard }
})
