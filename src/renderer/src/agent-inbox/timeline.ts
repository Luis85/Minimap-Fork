import type { InboxMessage } from '../../../shared/agent-inbox/model'

const special = new Set<InboxMessage['kind']>(['question', 'decision_request', 'decision', 'handoff'])

export function sameByline(previous: InboxMessage | undefined, current: InboxMessage) {
  if (!previous || special.has(current.kind)) return false
  const age = Date.parse(current.createdAt) - Date.parse(previous.createdAt)
  return (
    age >= 0 &&
    age <= 300000 &&
    previous.from === current.from &&
    previous.kind === current.kind &&
    previous.to.join() === current.to.join()
  )
}

type Segment = { messages: InboxMessage[]; folded: boolean; key: string }
function foldable(m: InboxMessage, exceptions: ReadonlySet<string>) {
  return (
    !exceptions.has(m.id) &&
    !special.has(m.kind) &&
    m.from.startsWith('agent:') &&
    m.to.every((id) => id.startsWith('agent:'))
  )
}

export function timelineGroups(messages: InboxMessage[], exceptions: ReadonlySet<string>): Segment[] {
  const sections: Segment[] = []
  let chain: InboxMessage[] = []
  function flush() {
    if (chain.length >= 3) sections.push({ messages: chain, folded: true, key: 'fold:' + chain[0]!.id })
    else for (const message of chain) sections.push({ messages: [message], folded: false, key: message.id })
    chain = []
  }
  for (const message of messages) {
    if (foldable(message, exceptions)) chain.push(message)
    else {
      flush()
      sections.push({ messages: [message], folded: false, key: message.id })
    }
  }
  flush()
  return sections
}
