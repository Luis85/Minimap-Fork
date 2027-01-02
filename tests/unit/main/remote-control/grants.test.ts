/** Freigeben am Handy (checks/11): was über den lokalen Server geht und welche Fragen ans Tor daraus werden. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { grantClient } from '@src/main/agent-api'
import type { DeviceConnection } from '@src/main/ports/device-gate'
import type { RemoteGrants } from '@src/main/ports/remote-control'
import { remoteGrantList } from '@src/shared/remote/grants'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { grantRequest } from '@tests/support/grant-request'
import { pairedDevice } from '../adapters/remote-control/paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})
const [first, second] = ['72735b70-acda-4680-820c-de02ba3f46b4', '0b0e7c0e-6a35-4c55-9c0a-5f0f8f5b8a11'] as const
const broken = '5d6f0f51-8f0e-4b0e-9a55-1f0c7c0f2a77'
const decision = { project: first, request: 'bitte', seen: 'stand-1', decision: 'grant', confirmed: true } as const

describe('am Tor', () => {
  function client(answers: Record<string, (input: never) => object>) {
    const call = vi.fn(async (operation: string, input: object) => answers[operation]?.(input as never))
    return { call, grants: grantClient({ call } as unknown as DeviceConnection) }
  }

  it('sammelt die Bitten aller offenen Projekte, die älteste zuerst, und übergeht ein unlesbares', async () => {
    const { grants } = client({
      'remote.projects': () => ({
        value: [
          { id: first, name: 'laden' },
          { id: second, name: 'blog' },
          { id: broken, name: 'kaputt' }
        ]
      }),
      'remote.grants': ({ project }: { project: string }) =>
        project === broken
          ? { reason: 'unavailable' }
          : { value: { requests: [grantRequest({ id: project, askedAt: project === first ? 2 : 1 })] } }
    })
    expect((await grants.list()).map(({ project, request }) => [project, request.id])).toEqual([
      ['blog', second],
      ['laden', first]
    ])
  })

  it.each([
    ['not-found', 'gone'],
    ['changed', 'changed'],
    ['incomplete', 'incomplete'],
    ['access-revoked', 'right'],
    ['corrupt', 'failed']
  ])('sagt dem Handy bei „%s“, was es bedeutet', async (reason, expected) => {
    const { grants, call } = client({ 'remote.decide-grant': () => ({ reason }) })
    const current = () => true
    expect(await grants.decide(decision, current)).toEqual({ reason: expected })
    expect(call).toHaveBeenCalledExactlyOnceWith('remote.decide-grant', decision, { deviceCurrent: current })
  })
})

describe('über den Server', () => {
  async function phone(rights?: { control: true }) {
    const list = vi.fn<RemoteGrants['list']>(async () => [
      { projectId: first, project: 'laden', request: grantRequest() }
    ])
    const decide = vi.fn<RemoteGrants['decide']>(async () => ({ value: true }))
    const device = await pairedDevice(fakeRemoteChat({ id: 'profil', grants: { list, decide } }), cleanups, rights)
    return { ...device, list, decide }
  }

  it('zeigt Bitten nur einem Gerät, das freigeben darf', async () => {
    const { call, grant, list } = await phone()
    expect(await call('/grants')).toEqual({ status: 403, data: '' })
    expect(list).not.toHaveBeenCalled()
    await grant({ control: true })
    const answer = await call('/grants')
    expect(v.parse(remoteGrantList, JSON.parse(answer.data))).toMatchObject([{ project: 'laden' }])
  })

  it('nimmt eine Entscheidung nur bestätigt und vollständig an', async () => {
    const { call, decide } = await phone({ control: true })
    for (const wrong of [{ confirmed: false }, { seen: '' }, { project: '/laden' }, { zusatz: 1 }])
      expect((await call('/grants', { ...decision, ...wrong })).status).toBe(400)
    expect(decide).not.toHaveBeenCalled()
    expect((await call('/grants', decision)).status).toBe(204)
    decide.mockResolvedValueOnce({ reason: 'changed' })
    expect(await call('/grants', decision)).toEqual({ status: 409, data: '{"reason":"changed"}' })
  })

  it('das Recht gilt noch im Augenblick der Entscheidung', async () => {
    const { call, grant, decide } = await phone({ control: true })
    decide.mockImplementationOnce(async (_, authorized) => {
      expect(authorized()).toBe(true)
      await grant({ control: false })
      return authorized() ? { value: true } : { reason: 'right' }
    })
    expect((await call('/grants', decision)).status).toBe(403)
  })
})
