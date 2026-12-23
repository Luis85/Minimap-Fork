import { ref } from 'vue'
import type { SandboxChangesReply } from '../../../shared/sandbox/changes'
import type { SandboxWorkReply } from '../../../shared/sandbox/removal'
import { api } from '../app/api'
import { sandboxRemoved, type ActionFailure } from '../start/start-page'
import { useSandboxStore } from '../stores/sandbox'

/** Was die Rückfrage zeigt (SandboxRemoveDialog.vue). */
interface RemovalQuestion {
  path: string
  name: string
  /** Fehlt bei einer verwaisten: Ihre Karte kennt die Änderungen schon, und Eigenes läuft dort nicht. */
  seen?: { changes: SandboxChangesReply; work: SandboxWorkReply }
}

/** „Sandbox löschen …“ (sandbox-projekt/06, 08): nachsehen, fragen, löschen. */
export function useSandboxRemoval() {
  const question = ref<RemovalQuestion>()
  /** Diese sieht Minimap gerade an; bis dahin fragt nichts. */
  const checking = ref<string>()

  /** Fragt immer, auch ohne Änderungen. Arbeitet dort Fremdes, kommt statt der Frage der Hinweis. */
  async function ask({ path, name }: { path: string; name: string }): Promise<ActionFailure | undefined> {
    if (checking.value !== undefined || question.value) return undefined
    checking.value = path
    const [changes, work] = await Promise.all([
      api.sandbox.changes(path).catch((): SandboxChangesReply => ({ reason: 'unknown' })),
      api.sandbox.work(path).catch((): SandboxWorkReply => ({ reason: 'unknown' }))
    ])
    checking.value = undefined
    if ('reason' in work && work.reason === 'foreign-writer') return { action: 'removeFailed', reason: work.reason }
    question.value = { path, name, seen: { changes, work } }
    return undefined
  }

  /** Fragt nach einer verwaisten, ohne nachzusehen. */
  function askOrphan({ path, name }: { path: string; name: string }): void {
    question.value = { path, name }
  }

  /** Nach der Zustimmung; der Hinweis, wenn sie blieb. */
  async function remove(): Promise<ActionFailure | undefined> {
    const asked = question.value
    question.value = undefined
    return asked && sandboxRemoved(() => useSandboxStore().remove(asked.path))
  }

  return { question, checking, ask, askOrphan, remove, cancel: (): void => void (question.value = undefined) }
}
