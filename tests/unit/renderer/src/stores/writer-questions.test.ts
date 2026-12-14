import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { expect, it } from 'vitest'
import { fakeApi } from '@tests/unit/api-module'
import { followWriterQuestions } from '@src/renderer/src/stores/writer-questions'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import { NEW_WORKTREE } from '@src/renderer/src/sessions/worktree-choice'

it('verweigert paralleles Schreiben bei der Wahl eines eigenen Worktrees und startet nichts', async () => {
  setActivePinia(createPinia())
  const api = fakeApi()
  const dialogs = useDialogsStore()
  useWorktreesStore().support = 'git'
  const stop = followWriterQuestions()
  api.emit('sessions.writerQuestion', { requestId: 7, message: 'Belegt', detail: 'Workflow · 42' })
  expect(dialogs.question).toMatchObject({ name: 'writer-question', destructive: true, body: 'Workflow · 42' })
  const action = dialogs.question?.alternative
  dialogs.answer(false)
  action?.choose()
  await flushPromises()
  expect(api.sessions.answerWriter).toHaveBeenCalledExactlyOnceWith({ requestId: 7, confirmed: false })
  expect(dialogs.open).toMatchObject({ kind: 'new-session', preset: { worktree: NEW_WORKTREE } })
  expect(api.newSession.start).not.toHaveBeenCalled()
  stop()
})
