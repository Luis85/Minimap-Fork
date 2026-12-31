/** Fenster A bleibt nach dem Abbruch des App-Endes in Fenster B offen (native-agent-sessions/127). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { native } from '@src/shared/contract/native'
import { workContexts } from '@src/shared/contract/work-contexts'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { unmountLeftovers } from '@tests/unit/mount'
import { link } from './native-chat-context-world'
import { paused, props, started } from './native-chat-late-start-world'
import {
  expectWaitingItems,
  files,
  first,
  input,
  type PendingChat,
  pendingStart,
  refuseWithPause,
  replyQuote,
  second,
  warning
} from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

function expectPausedDraft(chat: PendingChat, pausedId: string) {
  const { api, wrapper, server, start } = chat
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(server.saved.text).toBe('')
  expect(api.native.saveDraft.mock.calls.slice(1).map(([{ draft }]) => draft.text)).not.toContain(input)
  expect(expectWaitingItems(chat).id).toBe(pausedId)
  expect(start).toHaveBeenCalledOnce()
}

async function sendWithoutBase(chat: PendingChat, pausedId: string) {
  const { api, wrapper, server, start } = chat
  api.answer(workContexts.detachSession, () => {
    api.workContexts.sessions.mockResolvedValue({
      value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
    })
    return { value: true }
  })
  await wrapper.get('.native-work-context .attachment .remove').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: props.sessionId })
  expect(wrapper.find('.native-work-context .attachment').exists()).toBe(false)
  expectPausedDraft(chat, pausedId)

  const references = [...files, replyQuote]
  api.answer(native.start, ({ commandId, prompt }) => ({ value: started(commandId, prompt, references) }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  expect.soft(start).toHaveBeenLastCalledWith({
    sessionId: props.sessionId,
    commandId: pausedId,
    prompt: first.text,
    options: first.options,
    references
  })
  expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual([second.text])
  expect(server.saved.items).toEqual([second])
}

it.each(['vor', 'nach'])(
  'zeigt in A bei Abbruch in B die Ablehnung weiter (Antwort %s der Zustimmung in A)',
  async (when) => {
    const chat = await pendingStart()
    const { api, pinia, wrapper } = chat
    const { saveDraft } = api.native
    const editing = useEditingStore(pinia)
    editing.follow()
    await wrapper.get('form textarea').setValue(input)
    saveDraft.mockResolvedValueOnce({ reason: 'storage' })
    api.emit('app.leaveRequested', 1)
    await flushPromises()
    expect(saveDraft).toHaveBeenCalledOnce()
    expect(saveDraft.mock.calls[0]![0].draft.text).toBe(input)
    expect(editing.asking?.message).toBe('Chatentwurf nicht gespeichert')

    const earlyPause = when === 'vor' ? await refuseWithPause(chat) : undefined
    expect(api.app.answerLeave).not.toHaveBeenCalled()
    editing.asking!.resolve('discard')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })

    // Der Hauptprozess fragt nun B. Bricht B ab, bleibt A ohne weitere Nachricht geöffnet.
    const pause = earlyPause ?? (await refuseWithPause(chat))
    await vi.advanceTimersByTimeAsync(180)
    paused(wrapper, [first.text, second.text])
    const row = wrapper.get('section.queue li')
    expect.soft(row.findAll('[role="status"]').map((notice) => notice.text())).toEqual([warning])
    expect(manualStart(pause.id)).toBe(true)
    expectPausedDraft(chat, pause.id)

    await sendWithoutBase(chat, pause.id)
  }
)
