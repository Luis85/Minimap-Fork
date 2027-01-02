import { expect, it, vi } from 'vitest'
import { jpegAvatar } from '@tests/fakes/avatar'
import { editableProfile } from '@src/shared/agent-inbox/profile-fields'
import { listAgents, readAgent } from '@src/renderer/src/phone/api/agents'
import { listInbox } from '@src/renderer/src/phone/api/inbox'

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
  const [inbox, agents] = await Promise.all([listInbox(send), listAgents(send)])
  expect(inbox).toMatchObject({ projects: [{ contacts: [{ avatar }], resting: [{ avatar }] }] })
  expect(agents).toMatchObject([{ team: { agents: [{ avatar }] } }])
  expect(await listInbox(send)).toEqual(inbox)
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
  expect(await listInbox(send)).toMatchObject({ projects: [{ contacts: [{ name: 'Reviewer' }] }] })
  expect(await readAgent(send, 'p', 'reviewer', new AbortController().signal)).toEqual({ reason: 'failed' })
  expect(await listInbox(send)).toMatchObject({ projects: [{ contacts: [{ avatar }] }] })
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
  await listInbox(send)
  await listInbox(send)
  contacts[0]!.avatar = hash
  await listInbox(send)
  expect(asked).toEqual([first, [hash]])
})
