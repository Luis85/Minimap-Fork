import { expect, it, vi } from 'vitest'
import { computed } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { jpegAvatar } from '@tests/fakes/avatar'
import { editableProfile } from '@src/shared/agent-inbox/profile-fields'
import { readAgent } from '@src/renderer/src/phone/api/agents'
import { forgetAvatars } from '@src/renderer/src/phone/api/avatars'
import { listInboxWithPhotos, listAgentsWithPhotos } from '@src/renderer/src/phone/composables/use-contact-avatars'

const avatar = jpegAvatar
const hash = 'a'.repeat(64)
const contact = { address: 'agent:reviewer', name: 'Reviewer', avatar: hash }
const project = { id: 'p', name: 'P' }
const answer = (value: unknown) => ({ status: 200, text: JSON.stringify(value) })
const list = answer({ projects: [{ ...project, contacts: [contact], resting: [contact] }], rows: [] })
const fields = { ...editableProfile(), name: 'Reviewer', avatar: hash }
const agent = { ...fields, provider: 'codex', id: 'reviewer' }

it('holt dasselbe Bild nur einmal für parallele Listen, spätere Abfragen und das Formular', async () => {
  const pictures = vi.fn(() => answer({ [hash]: avatar }))
  const send = async (path: string) => {
    if (path === '/inbox') return list
    if (path === '/agents') return answer([{ ...project, team: { agents: [agent], templates: [], broken: [] } }])
    if (path.startsWith('/agent/')) return answer({ version: 'v1', fields })
    return pictures()
  }
  const [inbox, agents] = await Promise.all([listInboxWithPhotos(send), listAgentsWithPhotos(send)])
  await flushPromises()
  expect(inbox).toMatchObject({ projects: [{ contacts: [{ avatar }], resting: [{ avatar }] }] })
  expect(agents).toMatchObject([{ team: { agents: [{ avatar }] } }])
  expect(await listInboxWithPhotos(send)).toEqual(inbox)
  expect(await readAgent(send, 'p', 'reviewer', new AbortController().signal)).toMatchObject({ fields: { avatar } })
  expect(pictures).toHaveBeenCalledOnce()
})

it('lässt fehlende Bilder in Listen aus, versucht es erneut und öffnet keinen unvollständigen Entwurf', async () => {
  const pictures = vi
    .fn<() => Promise<ReturnType<typeof answer>>>()
    .mockResolvedValueOnce(answer({}))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(answer({ [hash]: avatar }))
  const send = async (path: string) => {
    if (path === '/inbox') return list
    if (path.startsWith('/agent/')) return answer({ version: 'v1', fields })
    return pictures()
  }
  expect(await listInboxWithPhotos(send)).toMatchObject({ projects: [{ contacts: [{ name: 'Reviewer' }] }] })
  await flushPromises()
  expect(await readAgent(send, 'p', 'reviewer', new AbortController().signal)).toEqual({ reason: 'failed' })
  expect(pictures).toHaveBeenCalledTimes(2)
  const next = await listInboxWithPhotos(send)
  await flushPromises()
  expect(next).toMatchObject({ projects: [{ contacts: [{ avatar }] }] })
})

it('bündelt 50 Fotos und fragt nach einem Wechsel nur das neue nach', async () => {
  const contacts = Array.from({ length: 50 }, (_, index) => ({
    ...contact,
    avatar: index.toString(16).padStart(64, '0')
  }))
  const asked: string[][] = []
  const send = async (path: string) => {
    if (path === '/inbox') return answer({ projects: [{ ...project, contacts }], rows: [] })
    const keys = path.slice('/avatars/inbox/'.length).split(',')
    asked.push(keys)
    return answer(Object.fromEntries(keys.map((key) => [key, avatar])))
  }
  const first = contacts.map((person) => person.avatar)
  await listInboxWithPhotos(send)
  await listInboxWithPhotos(send)
  contacts[0]!.avatar = hash
  await listInboxWithPhotos(send)
  expect(asked).toEqual([first, [hash]])
})

it('zeigt Listen vor dem Foto, reicht es reaktiv nach und wartet im Formular', async () => {
  const delayed = deferred<ReturnType<typeof answer>>()
  const send = async (path: string) => {
    if (path === '/inbox') return list
    if (path === '/agents') return answer([{ ...project, team: { agents: [agent], templates: [], broken: [] } }])
    if (path.startsWith('/agent/')) return answer({ version: 'v1', fields })
    return delayed.promise
  }
  const both = vi.fn()
  const form = vi.fn()
  const lists = Promise.all([listInboxWithPhotos(send), listAgentsWithPhotos(send)]).then(([inbox, agents]) => {
    if ('reason' in inbox || !Array.isArray(agents)) throw new Error('Listen fehlen')
    both()
    return computed(() => [inbox.projects[0]?.contacts?.[0]?.avatar, agents[0]?.team?.agents[0]?.avatar])
  })
  const opened = readAgent(send, 'p', 'reviewer', new AbortController().signal).then(form)
  await flushPromises()
  expect(both).toHaveBeenCalledOnce()
  const pictures = await lists
  expect(pictures.value).toEqual([undefined, undefined])
  expect(form).not.toHaveBeenCalled()
  delayed.resolve(answer({ [hash]: avatar }))
  await opened
  expect(form).toHaveBeenCalledWith({ version: 'v1', fields: { ...fields, avatar } })
  expect(pictures.value).toEqual([avatar, avatar])
})

it('verwirft späte Antworten des alten Zugangs nach erneutem Koppeln', async () => {
  const delayed = deferred<ReturnType<typeof answer>>()
  const photos = vi
    .fn<() => Promise<ReturnType<typeof answer>>>()
    .mockReturnValueOnce(delayed.promise)
    .mockResolvedValue(answer({ [hash]: avatar }))
  const send = async (path: string) => (path === '/inbox' ? list : photos())
  const first = await listInboxWithPhotos(send)
  forgetAvatars(send)
  const second = await listInboxWithPhotos(send)
  delayed.resolve(answer({ [hash]: avatar }))
  await flushPromises()
  expect(photos).toHaveBeenCalledTimes(2)
  expect(first).not.toHaveProperty('projects.0.contacts.0.avatar')
  expect(second).toMatchObject({ projects: [{ contacts: [{ avatar }] }] })
})

it('lässt bei einer verspäteten Liste nach der Abmeldung auch die Bildverweise weg', async () => {
  const delayed = deferred<ReturnType<typeof answer>>()
  const send = vi.fn(() => delayed.promise)
  const pending = listInboxWithPhotos(send)
  forgetAvatars(send)
  delayed.resolve(list)
  const stale = await pending
  expect(send).toHaveBeenCalledOnce()
  expect(stale).not.toHaveProperty('projects.0.contacts.0.avatar')
  expect(stale).not.toHaveProperty('projects.0.resting.0.avatar')
})
