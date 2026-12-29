import { flushPromises } from '@vue/test-utils'
import * as v from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'
import { conversation } from '@src/shared/contract/native'
import type { SectionRight } from '@src/shared/work-contexts/access'
import { baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import type { SessionLink, SessionLinks } from '@src/shared/work-contexts/session-links'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'

// Der erste Auftrag mit Grundkontext (M15, Ticket 58; Clickdummy Weg 03, D22, D54).

const sessionId = '0b2bcfa8-161a-4896-ae95-df56a14b722f'
const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const other = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12'
const base = {
  sessionId,
  providerId: 'fake',
  accountId: 'local',
  threadId: 'thread',
  sequence: 0,
  lastRun: null,
  phase: 'free'
}
const config = { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' }
const initial = v.parse(conversation, { snapshot: base, history: [] })
const running = v.parse(conversation, {
  snapshot: { ...base, phase: 'active', runId: 'run', config, pending: [], sequence: 1 },
  history: [{ commandId: '1', prompt: 'Start', events: [] }]
})
const goal = { id: '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', section: 'goal', text: 'Git-Leiste bauen' }
const layouts = [{ section: 'goal', kind: 'goal' as const, name: 'Ziel', hidden: false, base: true }]
const rights: SectionRight[] = [{ section: 'goal', role: 'read', confirm: false, export: true }]
const attached = { revision: 3, digest: baseDigest(baseContext([goal], layouts, rights)) }
const summary = { id, projectId: 'p', title: 'Git-Leiste', revision: 3, created: 1, updated: 1 }
const link: SessionLink = {
  session: sessionId,
  contextId: id,
  origin: true,
  role: 'target',
  attached,
  instance: 'fake',
  account: 'local',
  created: 1,
  updated: 1
}

const mounts: { unmount(): void }[] = []
afterEach(() => {
  for (const mount of mounts.splice(0)) mount.unmount()
})
async function open(links: SessionLink[]) {
  const start = vi.fn().mockResolvedValue({ value: running })
  const result = mountWithApp(NativeChat, {
    attach: true,
    props: { sessionId: initial.snapshot.sessionId, title: 'Test' },
    api: {
      native: {
        snapshot: vi.fn().mockResolvedValue({ value: initial }),
        start,
        capabilities: vi.fn().mockResolvedValue({
          value: {
            models: [{ id: 'm', efforts: [], defaultEffort: null }],
            profiles: ['read-only'],
            features: { stream: 'confirmed', attachments: 'confirmed' },
            version: '1'
          }
        })
      },
      workContexts: {
        sessions: vi.fn().mockResolvedValue({ value: { links, uses: [] } }),
        read: () => Promise.resolve({ value: { ...summary, entries: [goal], conflicts: [] } }),
        structure: () => Promise.resolve({ value: layouts }),
        access: () => Promise.resolve({ value: { sections: rights, grants: [] } })
      }
    }
  })
  mounts.push(result.wrapper)
  const store = useWorkContextSessionsStore(result.pinia)
  await store.load()
  await flushPromises()
  return { ...result, start, store }
}

function delayedFile() {
  const file = new File(['Text'], 'log.txt', { type: 'text/plain' })
  const bytes = new TextEncoder().encode('Text').buffer
  const reading = deferred<ArrayBuffer>()
  const readFile = vi
    .spyOn(file, 'arrayBuffer')
    .mockResolvedValue(bytes)
    .mockImplementationOnce(() => reading.promise)
  return {
    file,
    readFile,
    drop: { dataTransfer: { files: [file], types: ['Files'], getData: () => '' } },
    release: () => reading.resolve(bytes)
  }
}

it('„Mit Kontext senden“ übergibt die bestätigte Fassung genau mit dem ersten Auftrag', async () => {
  const { wrapper, start } = await open([link])
  const field = wrapper.get('textarea')
  await field.setValue('Los')
  await flushPromises()
  expect(wrapper.get('.send').attributes('aria-label')).toBe('Mit Kontext senden')
  expect(start).not.toHaveBeenCalled()
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()
  expect(start.mock.calls[0]?.[0]).toMatchObject({ prompt: 'Los', workContext: { id, ...attached } })
})

it('ohne Anhang heißt es „Senden“ und der Auftrag geht ohne Kontext', async () => {
  const { wrapper, start } = await open([])
  const field = wrapper.get('textarea')
  await field.setValue('Los')
  await flushPromises()
  expect(wrapper.get('.send').attributes('aria-label')).not.toBe('Mit Kontext senden')
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start.mock.calls[0]?.[0].workContext).toBeUndefined()
})

it('eine offene Wahl hält den Versand an, bis gewählt oder ohne Kontext weitergemacht wird', async () => {
  const { wrapper, start, store } = await open([])
  await store.begin(sessionId, { kind: 'tie', ids: [id, other], reason: 'recent' })
  const field = wrapper.get('textarea')
  await field.setValue('Los')
  await flushPromises()
  expect(wrapper.get('.send').attributes('disabled')).toBeDefined()
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
})

async function openWithPausedTarget() {
  const result = await open([{ ...link, attached: undefined }])
  const { api, pinia } = result
  const previous = { ...summary, state: 'paused' as const }
  const target = { ...summary, id: other, title: 'Release', revision: 4 }
  const releaseGoal = { ...goal, text: 'Release vorbereiten' }
  const confirmation = { revision: target.revision, digest: baseDigest(baseContext([releaseGoal], layouts, rights)) }
  const latest = deferred<{ value: SessionLinks }>()
  const confirmedList = {
    value: {
      links: [
        { ...link, role: 'none' as const, attached: undefined },
        { ...link, contextId: other, origin: false, updated: 2, attached: confirmation }
      ],
      uses: []
    }
  }
  api.workContexts.list.mockResolvedValue({ value: [previous, target] })
  await useWorkContextsStore(pinia).load()
  await flushPromises()
  api.workContexts.read.mockResolvedValue({ value: { ...target, entries: [releaseGoal], conflicts: [] } })
  api.workContexts.attachSession.mockResolvedValue({ value: true })
  api.workContexts.sessions.mockResolvedValue(confirmedList).mockImplementationOnce(() => latest.promise)
  return { ...result, target, releaseGoal, confirmation, latest, confirmedList }
}

it('ein Klick auf „Senden“ übernimmt keinen Kontext, der erst beim Dateilesen erscheint', async () => {
  const { wrapper, api, start, target, releaseGoal, confirmation, latest, confirmedList } = await openWithPausedTarget()
  const { file, readFile, drop, release } = delayedFile()
  const field = wrapper.get('textarea')
  const send = wrapper.get<HTMLButtonElement>('.send')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    expect(wrapper.get('.write-paused').text()).toBe('Schreibzugriff ruht')
    await wrapper.get('.retarget > button').trigger('click')
    const choice = wrapper.get('.retarget .choice button')
    expect(choice.text()).toBe(target.title)
    await choice.trigger('click')
    await flushPromises()
    expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith({
      session: sessionId,
      contextId: other,
      origin: false,
      attached: confirmation
    })
    expect(api.workContexts.sessions).toHaveBeenCalledTimes(2)

    await field.setValue('Los')
    await field.trigger('drop', drop)
    expect(send.element.disabled).toBe(true)
    await vi.advanceTimersByTimeAsync(10_001)
    expect(send.attributes('aria-label')).toBe('Senden')
    expect(send.element.disabled).toBe(false)
    expect(readFile).not.toHaveBeenCalled()
    send.element.click()
    await flushPromises()
    expect(readFile).toHaveBeenCalledOnce()
    expect(start).not.toHaveBeenCalled()

    latest.resolve(confirmedList)
    await flushPromises()
    expect(wrapper.get('.native-work-context .preview').text()).toContain(releaseGoal.text)
    expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
    release()
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    expect(field.element.value).toBe('Los')
    expect(wrapper.get('.references .attachment').text()).toBe(file.name)
    expect(send.element.disabled).toBe(false)
    expect(wrapper.get('[role="alert"].notice').text()).toContain(
      'Der Arbeitsstand hat sich geändert. Prüfe den Kontext und sende erneut.'
    )

    send.element.click()
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        prompt: 'Los',
        attachments: [{ name: file.name, text: 'Text' }],
        workContext: { id: other, ...confirmation }
      })
    )
  } finally {
    latest.resolve(confirmedList)
    release()
    vi.useRealTimers()
    await flushPromises()
  }
})

it('ein Klick auf „Senden“ verfällt beim Schreibzielwechsel während des Dateilesens trotz abgelaufener Listenfrist', async () => {
  const { wrapper, api, start, target, releaseGoal, confirmation, latest, confirmedList } = await openWithPausedTarget()
  const { file, readFile, drop, release } = delayedFile()
  const field = wrapper.get('textarea')
  const send = wrapper.get<HTMLButtonElement>('.send')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    expect(wrapper.get('.write-paused').text()).toBe('Schreibzugriff ruht')
    await field.setValue('Los')
    await field.trigger('drop', drop)
    expect(send.attributes('aria-label')).toBe('Senden')
    expect(send.element.disabled).toBe(false)
    send.element.click()
    await flushPromises()
    expect(readFile).toHaveBeenCalledOnce()
    expect(start).not.toHaveBeenCalled()

    await wrapper.get('.retarget > button').trigger('click')
    const choice = wrapper.get('.retarget .choice button')
    expect(choice.text()).toBe(target.title)
    await choice.trigger('click')
    await flushPromises()
    expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith({
      session: sessionId,
      contextId: other,
      origin: false,
      attached: confirmation
    })
    expect(api.workContexts.sessions).toHaveBeenCalledTimes(2)
    expect(wrapper.find('.write-paused').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(10_001)

    release()
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    expect(field.element.value).toBe('Los')
    expect(wrapper.get('.references .attachment').text()).toBe(file.name)
    expect(wrapper.get('[role="alert"].notice').text()).toContain(
      'Der Arbeitsstand hat sich geändert. Prüfe den Kontext und sende erneut.'
    )

    latest.resolve(confirmedList)
    await flushPromises()
    expect(wrapper.get('.native-work-context .preview').text()).toContain(releaseGoal.text)
    expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
  } finally {
    latest.resolve(confirmedList)
    release()
    vi.useRealTimers()
    await flushPromises()
  }
})

it('ein Wechsel mit fehlgeschlagener Vorschau entwertet den Klick vor dem Dateilesen', async () => {
  const { wrapper, api, start, target, latest, confirmedList } = await openWithPausedTarget()
  const { file, readFile, drop, release } = delayedFile()
  const field = wrapper.get('textarea')
  const send = wrapper.get<HTMLButtonElement>('.send')
  try {
    await field.setValue('Los')
    await field.trigger('drop', drop)
    expect(send.attributes('aria-label')).toBe('Senden')
    send.element.click()
    await flushPromises()
    expect(readFile).toHaveBeenCalledOnce()

    await wrapper.get('.retarget > button').trigger('click')
    api.workContexts.read.mockResolvedValueOnce({ reason: 'storage' })
    await wrapper.get('.retarget .choice button').trigger('click')
    await flushPromises()
    expect(api.workContexts.read).toHaveBeenLastCalledWith({ id: target.id })
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
    release()
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    expect(field.element.value).toBe('Los')
    expect(wrapper.get('.references .attachment').text()).toBe(file.name)
    expect(wrapper.get('[role="alert"].notice').text()).toContain('Prüfe den Kontext und sende erneut.')
  } finally {
    latest.resolve(confirmedList)
    release()
    await flushPromises()
  }
})

it('eine ausstehende Bestätigung im zweiten Chat sperrt den bestätigten Anhang im ersten Chat nicht', async () => {
  const secondId = '0b2bcfa8-161a-4896-ae95-df56a14b7230'
  const previous = { ...link, session: secondId, attached: undefined }
  const { wrapper, api, pinia, start } = await open([link, previous])
  const second = v.parse(conversation, { snapshot: { ...base, sessionId: secondId, threadId: 'second' }, history: [] })
  api.native.snapshot.mockResolvedValueOnce({ value: second })
  const secondChat = mountWithApp(NativeChat, {
    attach: true,
    props: { sessionId: second.snapshot.sessionId, title: 'Zweiter Chat' },
    api,
    pinia
  }).wrapper
  mounts.push(secondChat)
  const target = { ...summary, id: other, title: 'Release' }
  api.workContexts.list.mockResolvedValue({ value: [summary, target] })
  api.workContexts.read.mockImplementation(async ({ id: contextId }) => ({
    value: { ...(contextId === other ? target : summary), entries: [goal], conflicts: [] }
  }))
  api.workContexts.attachSession.mockResolvedValue({ value: true })
  await useWorkContextsStore(pinia).load()
  await flushPromises()

  const confirmation = deferred<{ value: SessionLinks }>()
  const afterStart = deferred<{ value: SessionLinks }>()
  const confirmed: { value: SessionLinks } = {
    value: {
      links: [link, { ...previous, role: 'none' }, { ...previous, contextId: other, origin: false, attached }],
      uses: []
    }
  }
  api.workContexts.sessions
    .mockImplementationOnce(() => confirmation.promise)
    .mockImplementationOnce(() => afterStart.promise)

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    const secondSend = secondChat.get<HTMLButtonElement>('.send')
    await secondChat.get('textarea').setValue('Zweiter Entwurf')
    await secondChat.get('.retarget > button').trigger('click')
    const choice = secondChat.get('.retarget .choice button')
    expect(choice.text()).toBe(target.title)
    await choice.trigger('click')
    await flushPromises()
    expect(api.workContexts.attachSession).toHaveBeenCalledExactlyOnceWith({
      session: secondId,
      contextId: other,
      origin: false,
      attached
    })
    expect(api.workContexts.sessions).toHaveBeenCalledTimes(2)
    expect(secondSend.element.disabled).toBe(true)
    await vi.advanceTimersByTimeAsync(10_001)
    expect(secondSend.attributes('aria-label')).toBe('Senden')
    expect(secondSend.element.disabled).toBe(false)

    await wrapper.get('textarea').setValue('Erster Auftrag')
    const send = wrapper.get<HTMLButtonElement>('.send')
    expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
    expect(send.element.disabled).toBe(false)
    send.element.click()
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ sessionId, prompt: 'Erster Auftrag', workContext: { id, ...attached } })
    )
    expect(api.workContexts.sessions).toHaveBeenCalledTimes(3)
    afterStart.resolve(confirmed)
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('')
  } finally {
    confirmation.resolve(confirmed)
    afterStart.resolve(confirmed)
    vi.useRealTimers()
    await flushPromises()
  }
})

it.each([
  { order: 'Liste vor Dateifreigabe', beforeFile: 'list' },
  { order: 'Liste nach Dateifreigabe', beforeFile: 'write' },
  { order: 'Entfernungsschreibantwort nach Dateifreigabe', beforeFile: 'none' }
])(
  'ein Klick auf „Mit Kontext senden“ sendet nach dem Entfernen beim Dateilesen nichts ($order)',
  async ({ beforeFile }) => {
    const { wrapper, api, start } = await open([link])
    const write = deferred<{ value: true }>()
    const list = deferred<{ value: SessionLinks }>()
    const detached: { value: SessionLinks } = {
      value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
    }
    api.workContexts.detachSession.mockReturnValue(write.promise)
    api.workContexts.sessions.mockReturnValue(list.promise)
    const { file, readFile, drop, release } = delayedFile()
    const field = wrapper.get('textarea')
    const send = wrapper.get<HTMLButtonElement>('.send')
    try {
      await field.setValue('Los')
      await field.trigger('drop', drop)
      expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
      expect(wrapper.get('.native-work-context .preview').text()).toContain(goal.text)
      send.element.click()
      await flushPromises()
      expect(readFile).toHaveBeenCalledOnce()
      expect(start).not.toHaveBeenCalled()

      await wrapper.get('.native-work-context button[aria-label="Kontext entfernen"]').trigger('click')
      await flushPromises()
      expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: sessionId })
      expect(api.workContexts.sessions).toHaveBeenCalledTimes(1)
      if (beforeFile !== 'none') {
        write.resolve({ value: true })
        await flushPromises()
        expect(api.workContexts.sessions).toHaveBeenCalledTimes(2)
      }
      if (beforeFile === 'list') {
        list.resolve(detached)
        await flushPromises()
        expect(send.attributes('aria-label')).toBe('Senden')
      }
      release()
      await flushPromises()
      expect(start).not.toHaveBeenCalled()
      expect(field.element.value).toBe('Los')
      expect(wrapper.get('.references .attachment').text()).toBe(file.name)
      expect(wrapper.get('[role="alert"].notice').text()).toContain(
        'Der Arbeitsstand hat sich geändert. Prüfe den Kontext und sende erneut.'
      )
    } finally {
      release()
      write.resolve({ value: true })
      list.resolve(detached)
      await flushPromises()
    }
  }
)
