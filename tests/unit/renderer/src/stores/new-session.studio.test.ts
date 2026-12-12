import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { useNewSessionStore } from '@src/renderer/src/stores/new-session'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import { sid } from '@tests/fakes/session-id'

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  api.studio.assign.mockResolvedValue({ ok: true })
  setActivePinia(createPinia())
})

const prototype = 'pr-01m9k00000000000aa'
const request = { name: 'Liste', prompt: 'Arbeite am Prototyp' } as never

describe('Neue Session aus dem Studio (design-studio/08, Q8)', () => {
  it('meldet nur einen gelungenen Start, mit Session und Auftrag', async () => {
    const newSessions = useNewSessionStore()
    const launched: unknown[] = []
    newSessions.onSessionLaunched((id, sent) => launched.push([id, sent]))
    api.newSession.start.mockResolvedValueOnce({ ok: false, failure: { kind: 'cli-failed', message: 'nein' } })
    await newSessions.startNewSession(request)
    expect(launched).toEqual([])
    api.newSession.start.mockResolvedValueOnce({ ok: true, sessionId: sid('neu') })
    await newSessions.startNewSession(request)
    expect(launched).toEqual([['neu', request]])
  })

  it('ordnet die Session dem Prototyp zu, dessen Dialog sie startete', async () => {
    const studio = useStudioStore()
    studio.follow()
    studio.expectStart(prototype, request)
    api.newSession.start.mockResolvedValue({ ok: true, sessionId: sid('neu') })
    await useNewSessionStore().startNewSession(request)
    await flushPromises()
    expect(api.studio.assign).toHaveBeenCalledWith({ id: prototype, session: 'neu' })
  })

  it('fängt nach einem gescheiterten Start keinen anderen Start', async () => {
    const studio = useStudioStore()
    const newSessions = useNewSessionStore()
    studio.follow()
    studio.expectStart(prototype, request)
    api.newSession.start.mockResolvedValueOnce({ ok: false, failure: { kind: 'cli-failed', message: 'nein' } })
    await newSessions.startNewSession(request)
    api.newSession.start.mockResolvedValueOnce({ ok: true, sessionId: sid('andere') })
    await newSessions.startNewSession({ name: 'Ticket', prompt: '/implement' } as never)
    await flushPromises()
    expect(api.studio.assign).not.toHaveBeenCalled()
  })
})
