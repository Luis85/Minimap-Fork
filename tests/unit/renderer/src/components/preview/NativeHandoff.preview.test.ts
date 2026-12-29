import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { expect, it, vi } from 'vitest'
import { prompt, sessionId, setupWithContext } from './native-handoff-world'

it.each([false, true])(
  'wartet auf die während der Markdown-Prüfung neu gelesene unveränderte Vorschau (Datei geändert %s, 122)',
  async (changed) => {
    const { api, prepare, chat, contextId, attached, contexts, sections, draft } = await setupWithContext()
    await prepare()
    const { view, send } = await chat()
    const reading = deferred<void>()
    api.preview.reviewCurrent.mockImplementationOnce(async () => {
      api.workContexts.access.mockImplementationOnce(async () => {
        await reading.promise
        return { value: { sections, grants: [] } }
      })
      void contexts.preview(contextId)
      return true
    })
    await send()
    expect(api.native.start).not.toHaveBeenCalled()
    api.preview.reviewCurrent.mockResolvedValueOnce(!changed)
    reading.resolve()
    await flushPromises()
    if (changed) {
      expect(api.native.start).not.toHaveBeenCalled()
      expect(draft.review?.state).toBe('outdated')
      expect(draft.text).toBe(prompt)
    } else
      expect(api.native.start).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          sessionId,
          workContext: { id: contextId, ...attached }
        })
      )
    view.unmount()
  }
)

async function heldPreviews() {
  const { api, prepare, chat, contextId, contexts, sections, draft } = await setupWithContext()
  await prepare()
  const { view, send } = await chat()
  function hold() {
    const reading = deferred<void>()
    api.workContexts.access.mockImplementationOnce(async () => {
      await reading.promise
      return { value: { sections, grants: [] } }
    })
    void contexts.preview(contextId)
    return async () => {
      reading.resolve()
      await flushPromises()
    }
  }
  return { view, send, hold, api, draft }
}

it('gibt eine nach der Vorschaufrist nachgelesene Markdown-Datei nicht mehr zum Start frei (122)', async () => {
  const { api, send, hold, view, draft } = await heldPreviews()
  const file = deferred<boolean>()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  try {
    let release: () => Promise<void>
    api.preview.reviewCurrent
      .mockImplementationOnce(async () => {
        release = hold()
        return true
      })
      .mockReturnValueOnce(file.promise)
    await send()
    await vi.advanceTimersByTimeAsync(10_000)
    await release!()
    file.resolve(true)
    await flushPromises()
    expect(api.native.start).not.toHaveBeenCalled()
    expect(draft.review?.state).toBe('ready')
    expect(view.get('[role="alert"].notice').text()).toContain('Prüfe den Kontext und sende erneut.')
  } finally {
    vi.useRealTimers()
    view.unmount()
  }
})

it('gibt einem Klick bei zwei Vorschauen insgesamt zehn Sekunden (122)', async () => {
  const { api, send, hold, view, draft } = await heldPreviews()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  try {
    const first = hold()
    let second: () => Promise<void>
    api.preview.reviewCurrent.mockImplementationOnce(async () => {
      second = hold()
      return true
    })
    await send()
    await vi.advanceTimersByTimeAsync(9_000)
    await first()
    await vi.advanceTimersByTimeAsync(1_000)
    await second!()
    expect(api.native.start).not.toHaveBeenCalled()
    expect(draft.review?.state).toBe('ready')
    expect(view.get('[role="alert"].notice').text()).toContain('Prüfe den Kontext und sende erneut.')
  } finally {
    vi.useRealTimers()
    view.unmount()
  }
})

it('prüft bei einer weiteren Vorschau während des zweiten Dateiabgleichs erneut und sendet einmal (122)', async () => {
  const { api, send, hold, view } = await heldPreviews()
  const resume: (() => Promise<void>)[] = []
  const reload = async () => {
    resume.push(hold())
    return true
  }
  api.preview.reviewCurrent.mockImplementationOnce(reload).mockImplementationOnce(reload)
  await send()
  await resume[0]!()
  expect(api.native.start).not.toHaveBeenCalled()
  await resume[1]!()
  expect(api.native.start).toHaveBeenCalledOnce()
  view.unmount()
})

it('meldet den entfernten Arbeitsstand nach der Markdown-Prüfung (122)', async () => {
  const { api, prepare, chat, draft, contextId, attached, contexts, detach } = await setupWithContext()
  await prepare()
  const { view, send } = await chat()
  await view.get('textarea').setValue('Eigene Prüfanfrage')
  draft.options!.profile = 'approval'
  expect(contexts.attachedFor(sessionId)).toEqual({ id: contextId, ...attached })
  api.preview.reviewCurrent.mockImplementationOnce(async () => {
    await detach()
    return true
  })

  await send()
  expect(contexts.attachedFor(sessionId)).toBeUndefined()
  expect(api.native.start).not.toHaveBeenCalled()
  expect(draft).toMatchObject({
    text: 'Eigene Prüfanfrage',
    options: { profile: 'approval' },
    review: { state: 'ready' }
  })
  const notice = view.get('[role="alert"].notice').text()
  expect(notice).toContain('Der Arbeitsstand hat sich geändert. Prüfe den Kontext und sende erneut.')
  expect(notice).not.toContain('Session ist gerade belegt')
  view.unmount()
})

it('verlangt nach abgewiesenem Entfernen während der Prüfung einen neuen Klick (122)', async () => {
  const { api, prepare, chat, draft, contextId, attached, contexts } = await setupWithContext()
  await prepare()
  const { view, send } = await chat()
  api.workContexts.detachSession.mockRejectedValueOnce(new Error('unterbrochen'))
  api.preview.reviewCurrent.mockImplementationOnce(async () => {
    await contexts.detach(sessionId)
    return true
  })

  await send()
  expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: sessionId })
  expect(contexts.attachedFor(sessionId)).toEqual({ id: contextId, ...attached })
  expect(api.native.start).not.toHaveBeenCalled()
  expect(draft).toMatchObject({ text: prompt, review: { state: 'ready' } })
  expect(draft.review?.commandId).toBeUndefined()
  expect(view.get('[role="alert"].notice').text()).toContain('Prüfe den Kontext und sende erneut.')

  await send()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ prompt, workContext: { id: contextId, ...attached } })
  )
  view.unmount()
})
