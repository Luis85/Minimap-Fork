import { ref } from 'vue'
import type { SandboxChangesReply } from '../../../shared/sandbox/changes'
import type { SandboxRemoveReply, SandboxWorkReply } from '../../../shared/sandbox/removal'
import { sandboxRemoved, type ActionFailure } from '../start/start-page'

/** Wer nachsieht und löscht; Startseite und Ordnerumschalter reichen API und Store herein. */
interface RemovalServices {
  changes: (path: string) => Promise<SandboxChangesReply>
  work: (path: string) => Promise<SandboxWorkReply>
  remove: (path: string) => Promise<SandboxRemoveReply>
}

/** Was die Rückfrage zeigt (SandboxRemoveDialog.vue). */
interface RemovalQuestion {
  path: string
  name: string
  changes: SandboxChangesReply
  work: SandboxWorkReply
}

/** „Sandbox löschen …“ (sandbox-projekt/08): nachsehen, fragen, löschen. */
export function useSandboxRemoval(services: RemovalServices) {
  const question = ref<RemovalQuestion>()
  /** Diese sieht Minimap gerade an; bis dahin fragt nichts. */
  const checking = ref<string>()

  /** Fragt immer, auch ohne Änderungen. Arbeitet dort Fremdes, kommt statt der Frage der Hinweis. */
  async function ask({ path, name }: { path: string; name: string }): Promise<ActionFailure | undefined> {
    if (checking.value !== undefined || question.value) return undefined
    checking.value = path
    const [changes, work] = await Promise.all([
      services.changes(path).catch((): SandboxChangesReply => ({ reason: 'unknown' })),
      services.work(path).catch((): SandboxWorkReply => ({ reason: 'unknown' }))
    ])
    checking.value = undefined
    if ('reason' in work && work.reason === 'foreign-writer') return { action: 'removeFailed', reason: work.reason }
    question.value = { path, name, changes, work }
    return undefined
  }

  /** Nach der Zustimmung; der Hinweis, wenn sie blieb. */
  async function remove(): Promise<ActionFailure | undefined> {
    const asked = question.value
    question.value = undefined
    return asked && sandboxRemoved(() => services.remove(asked.path))
  }

  return { question, checking, ask, remove, cancel: (): void => void (question.value = undefined) }
}
