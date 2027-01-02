import type { RemoteChat } from '@src/main/ports/remote-control'

/** Ein Rechner ohne Sessions, der nichts annimmt und keine Pull Requests anbietet; `part` ersetzt einzelne Teile. */
export function fakeRemoteChat(part: Partial<RemoteChat> = {}): RemoteChat {
  return {
    id: 'chat',
    refused: async () => {},
    withToken() {
      return this
    },
    current: () => true,
    list: async () => [],
    read: async () => undefined,
    earlier: async () => undefined,
    image: async () => undefined,
    find: async () => undefined,
    send: async () => ({ reason: 'gone' }),
    act: async () => ({ reason: 'gone' }),
    show: async () => false,
    markRead: async () => false,
    answer: async () => ({ reason: 'gone' }),
    assign: async () => ({ reason: 'gone' }),
    roadmap: async () => undefined,
    projects: { list: () => [], open: async () => ({ reason: 'missing' }) },
    groups: { list: () => [], order: () => ({ reason: 'gone' }) },
    update: () => ({}),
    starts: { projects: () => [], offer: async () => undefined, start: async () => ({ reason: 'closed' }) },
    ideas: { place: async () => ({ reason: 'gone' }), publish: async () => ({ reason: 'gone' }) },
    works: { look: async () => ({ reason: 'gone' }), publish: async () => ({ reason: 'gone' }) },
    abouts: {
      readAtOnce: async () => undefined,
      read: async () => undefined,
      linked: async () => undefined,
      ofAgent: async () => undefined
    },
    pulls: {
      available: () => false,
      list: async () => ({ rows: [], branches: [], projects: [] }),
      withFeatures: async () => ({ rows: [], branches: [], projects: [] }),
      past: async () => ({ rows: [], branches: [], projects: [] }),
      waiting: async () => ({ pulls: [], others: [] }),
      read: async () => undefined,
      readAtOnce: async () => undefined,
      sessions: async () => undefined,
      ticket: async () => undefined,
      sync: async () => ({}),
      hand: async () => ({ reason: 'missing' }),
      arrange: async () => ({ reason: 'gone' }),
      changeCheck: async () => ({ reason: 'gone' }),
      linkTickets: async () => ({ reason: 'gone' }),
      rank: async () => ({ reason: 'gone' })
    },
    inbox: {
      available: () => false,
      list: async () => ({ rows: [], projects: [] }),
      read: async () => undefined,
      act: async () => ({ reason: 'missing' })
    },
    agents: {
      available: () => false,
      list: async () => [],
      read: async () => undefined,
      order: async () => ({ reason: 'missing' })
    },
    pages: {
      list: async () => ({ rows: [], projects: [] }),
      read: async () => undefined,
      file: async () => undefined,
      ticket: async () => undefined,
      allow: async () => ({ reason: 'missing' })
    },
    grants: { list: async () => [], decide: async () => ({ reason: 'gone' }) },
    checks: {
      list: async () => [],
      content: async () => ({ reason: 'gone' }),
      document: async () => ({ reason: 'gone' }),
      ofPull: async () => ({ reason: 'gone' }),
      access: async () => [],
      order: async () => ({ reason: 'gone' }),
      saveGroup: async () => ({ reason: 'gone' }),
      decideAccess: async () => ({ reason: 'gone' })
    },
    watch: () => ({ dispose: () => {} }),
    ...part
  }
}
