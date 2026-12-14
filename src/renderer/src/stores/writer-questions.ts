import { api } from '../app/api'
import { useDialogsStore } from './dialogs'
import { useWorktreesStore } from './worktrees'
import { NEW_WORKTREE } from '../sessions/worktree-choice'
import { m } from '../composables/use-i18n'

/** Eine andere Arbeitskopie verlangt einen eigenen Start. Niemals den laufenden Auftrag umleiten. */
export function followWriterQuestions() {
  const dialogs = useDialogsStore()
  const worktrees = useWorktreesStore()
  return api.sessions.onWriterQuestion(({ requestId, message, detail }) => {
    dialogs.close('app-search')
    const text = m().nativeChat.writer
    const alternative =
      worktrees.available && !dialogs.busy()
        ? {
            label: text.separate,
            choose: () =>
              dialogs.show({ kind: 'new-session', preset: { name: '', prompt: '', worktree: NEW_WORKTREE } })
          }
        : undefined
    void dialogs
      .confirm({
        title: message,
        body: detail,
        action: text.continue,
        cancel: dialogs.open?.kind === 'new-session' ? text.choose : undefined,
        destructive: true,
        name: 'writer-question',
        alternative
      })
      .then((confirmed) => api.sessions.answerWriter({ requestId, confirmed }))
  })
}
