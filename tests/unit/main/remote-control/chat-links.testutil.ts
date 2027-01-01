/** Ein laufender Chat mit Zielen im Speicher, für die Tests seiner Verknüpfungen (remote-control/238, 536). */
import { expect, vi } from 'vitest'
import { linkedChats } from '@src/main/device-sessions/chat-links'
import type { LinkTarget } from '@src/main/ports/chat-links'
import type { LinkKind, LinkRef } from '@src/shared/sessions/chat-links'
import { openRequests } from '@src/shared/sessions/native-session'
import { memoryLinks } from '@tests/fakes/chat-links'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

export const target = (kind: LinkKind, id: string, more: Partial<LinkTarget> = {}): LinkTarget => ({
  ...{ kind, id, title: `Titel ${id}`, sessions: [] },
  ...more
})
const usual = [
  target('ticket', 'chat/01'),
  target('ticket', 'chat/02'),
  target('feature', 'chat'),
  target('epic', 'handy'),
  target('pull-request', '372'),
  target('branch', 'feature/x', { title: undefined }),
  target('worktree', '.claude/worktrees/x', { title: undefined }),
  target('work-context', 'k1'),
  target('work-context', 'k2')
]

export async function linkedChat(
  profile: 'read-only' | 'ask-first' | 'allow-all' = 'ask-first',
  targets: LinkTarget[] = usual
) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const links = memoryLinks(targets)
  const { chat, sessions, sources } = await shared({ provider, sources: { links } })
  const project = (await chat.starts.projects()).find(({ name }) => name === 'A')!.id
  const order = { request: crypto.randomUUID(), project, provider: 'fake', model: 'm', effort: null, prompt: 'Baue' }
  await chat.starts.start({ ...order, profile, folder: 'main' }, () => true)
  const all = sessions.relations(root)
  const session = ('value' in all ? all.value : []).at(-1)!.conversation.snapshot.sessionId
  const found = sessions.find(root, session)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  vi.spyOn(sources.clock, 'wait').mockImplementation(() => new Promise(() => {}))
  const { own, disconnect, of, ofEach } = linkedChats(sessions, sources)
  const ask = (input: Omit<Parameters<typeof own>[0], 'environment' | 'session'> = {}) =>
    own({ environment: root, session, ...input })
  const asked = () => (item.snapshot.phase === 'active' ? openRequests(item.snapshot) : [])
  async function decide(decision: 'approve' | 'deny') {
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    const { snapshot } = item
    if (snapshot.phase !== 'active') throw Error(snapshot.phase)
    const { requestId, actionId, subject } = asked()[0]!
    await item.answer({ sessionId: session, runId: snapshot.runId, requestId, actionId, subject, decision })
    return subject
  }
  const at = (ref: LinkRef) => links.state.targets.find(({ kind, id }) => kind === ref.kind && id === ref.id)!.sessions
  const human = async (ref: LinkRef) => links.inFile(ref, session)
  return { ask, own, of, ofEach, item, links, sessions, session, asked, decide, at, human, disconnect }
}
