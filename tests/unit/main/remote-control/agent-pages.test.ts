/** Ein Agent bittet darum, Berichte anlegen zu dürfen (remote-control/143): Frage, Ja, Nein und der Schalter des Projekts. */
import { describe, expect, it, vi } from 'vitest'
import { askForPages } from '@src/main/device-sessions/agent-pages'
import type { PageAccess } from '@src/shared/capabilities/agent-pages'
import type { SessionId } from '@src/shared/brands'
import { openRequests } from '@src/shared/sessions/native-session'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

async function setup(profile: 'ask-first' | 'allow-all' = 'ask-first', before: PageAccess = 'ask') {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const { chat, sessions, sources } = await shared({ provider })
  const state = { access: before }
  const allow = vi.fn(async ({ on }: { on: boolean }) => {
    state.access = on ? 'on' : 'off'
    return { value: { access: state.access } }
  })
  sources.agentPages = () => ({
    list: async () => ({ value: { access: state.access, pages: [], gone: [] } }),
    read: async () => ({ reason: 'missing' }),
    file: async () => ({ reason: 'missing' }),
    allow
  })
  let giveUp = () => {}
  vi.spyOn(sources.clock, 'wait').mockImplementation(() => new Promise((done) => (giveUp = done)))
  const ask = askForPages(sessions, sources)
  const project = (await chat.starts.projects()).find(({ name }) => name === 'A')!.id
  const order = { request: crypto.randomUUID(), project, provider: 'fake', model: 'm', effort: null, prompt: 'Plane' }
  await chat.starts.start({ ...order, profile, folder: 'main' }, () => true)
  const all = sessions.relations(root)
  const session = ('value' in all ? all.value : []).at(-1)!.conversation.snapshot.sessionId
  const item = () => {
    const found = sessions.find(root, session)
    if ('reason' in found) throw Error(found.reason)
    return found.value
  }
  const asked = () => {
    const { snapshot } = item()
    return snapshot.phase === 'active' ? openRequests(snapshot) : []
  }
  async function decide(decision: 'approve' | 'deny') {
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    const { snapshot } = item()
    if (snapshot.phase !== 'active') throw Error(snapshot.phase)
    const [{ requestId, actionId, subject }] = asked() as [ReturnType<typeof asked>[number]]
    return item().answer({ sessionId: session, runId: snapshot.runId, requestId, actionId, subject, decision })
  }
  return { ask: () => ask({ environment: root, session }), other: ask, asked, decide, allow, giveUp: () => giveUp() }
}

describe('chat.request-pages', () => {
  it('fragt den Menschen, nennt die Reichweite und schaltet nach dem Ja ein', async () => {
    const { ask, asked, decide, allow } = await setup()
    const outcome = ask()
    await vi.waitFor(() => expect(asked()).toMatchObject([{ kind: 'pages' }]))
    expect(asked()[0]!.subject).toMatch(/Alle Chats in „root“.*\n.*Zurücknehmen/)
    expect(allow).not.toHaveBeenCalled()
    await decide('approve')
    expect(await outcome).toEqual({ value: { allowed: true } })
    expect(allow).toHaveBeenCalledExactlyOnceWith({ root, on: true })
    expect(await ask()).toEqual({ value: { allowed: true } })
  })

  it('schaltet nach dem Nein nichts ein und fragt im selben Auftrag nicht wieder', async () => {
    const { ask, asked, decide, allow } = await setup()
    const [outcome] = await Promise.all([ask(), decide('deny')])
    expect(outcome).toEqual({ reason: 'declined' })
    expect(await ask()).toEqual({ reason: 'declined' })
    expect(asked()).toEqual([])
    expect(allow).not.toHaveBeenCalled()
  })

  it('fragt auch unter „Alles erlauben“', async () => {
    const { ask, asked, decide } = await setup('allow-all')
    const outcome = ask()
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    await decide('approve')
    expect(await outcome).toEqual({ value: { allowed: true } })
  })

  it('fragt nicht, wenn ein Mensch es ausgeschaltet hat', async () => {
    const { ask, asked, allow } = await setup('ask-first', 'off')
    expect(await ask()).toEqual({ reason: 'not-allowed' })
    expect(asked()).toEqual([])
    expect(allow).not.toHaveBeenCalled()
  })

  it('wartet nicht ewig, und die Bitte bleibt stehen', async () => {
    const { ask, asked, giveUp } = await setup()
    const outcome = ask()
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    giveUp()
    expect(await outcome).toEqual({ reason: 'pending' })
    expect(asked()).toHaveLength(1)
  })

  it('kennt nur eigene Chats des Projekts', async () => {
    const { other } = await setup()
    expect(await other({ environment: root, session: crypto.randomUUID() as SessionId })).toEqual({
      reason: 'no-own-chat'
    })
  })
})
