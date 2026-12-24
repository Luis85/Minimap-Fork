/** Der Rechner aus Sicht der Handyseite: beantwortet `fetch` wie `src/main/adapters/remote-control`. */
import type {
  RemoteAction,
  RemoteHistory,
  RemoteOffer,
  RemoteProject,
  RemoteRow,
  RemoteStarted,
  RemoteView
} from '@src/shared/remote'

export interface Sent {
  path: string
  body: unknown
}

/** So viele Einträge schickt dieser Rechner auf einmal. */
export const PAGE = 4

export function fakeComputer() {
  const rows: RemoteRow[] = []
  const views = new Map<string, RemoteView>()
  /** Der ganze Verlauf je Session; davon geht wie am Rechner nur ein Ausschnitt hinaus. */
  const histories = new Map<string, RemoteHistory['entries']>()
  const sent: Sent[] = []
  const streams = new Set<ReadableStreamDefaultController<Uint8Array>>()
  const state = { online: true, invitation: 'einmal', token: 'zugang', control: false, start: false, refuse: false }
  const projects: RemoteProject[] = []
  /** Angebot je Projekt; ohne Eintrag ist es nicht (mehr) offen. */
  const offers = new Map<string, RemoteOffer>()
  /** Antworten auf den nächsten Start der Reihe nach; `pending`: Der Rechner arbeitet noch daran. */
  const starts: (RemoteStarted | 'pending' | 'lost')[] = []

  function events(signal: AbortSignal | null | undefined): Response {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        streams.add(controller)
        controller.enqueue(new TextEncoder().encode('data: changed\n\n'))
        signal?.addEventListener('abort', () => {
          if (streams.delete(controller)) controller.error(new Error('abgebrochen'))
        })
      }
    })
    return new Response(body, {
      headers: {
        'X-Minimap-Device': 'a7f31c',
        'X-Minimap-Control': String(state.control),
        'X-Minimap-Start': String(state.start)
      }
    })
  }
  function pair(token: string | undefined): Response {
    if (token !== state.invitation) return new Response('', { status: 401 })
    state.invitation = ''
    return new Response(state.token)
  }
  function receive(path: string, body: unknown): Response {
    sent.push({ path, body })
    if (path === '/start') {
      const answer = state.start ? starts.shift() : undefined
      if (answer === 'lost') throw new TypeError('Failed to fetch')
      if (answer === 'pending') return new Response('', { status: 202 })
      return answer ? Response.json(answer) : new Response('', { status: 403 })
    }
    return new Response(null, { status: state.refuse ? 409 : 204 })
  }
  function page(id: string, before?: number): RemoteHistory | undefined {
    const all = histories.get(id)
    if (!all) return undefined
    const end = before ?? all.length
    const from = Math.max(0, end - PAGE)
    return { from, entries: all.slice(from, end) }
  }
  function read(path: string): Response {
    if (path === '/sessions') return Response.json(rows)
    const [, id = '', before] = path.match(/^\/history\/([^/]+)\/(\d+)$/) ?? []
    if (id) return Response.json(page(id, Number(before)))
    if (path === '/projects') return state.start ? Response.json(projects) : new Response('', { status: 403 })
    if (path.startsWith('/offer/')) {
      const offer = offers.get(path.slice('/offer/'.length))
      return offer ? Response.json(offer) : new Response('', { status: 404 })
    }
    const view = views.get(path.slice('/chat/'.length))
    if (!view) return new Response('', { status: 404 })
    const { requests, runId, continueIn, ...rest } = view
    const history = page(path.slice('/chat/'.length))
    return Response.json({
      ...rest,
      ...(history && { history }),
      control: state.control,
      ...(state.control && requests && { requests }),
      ...((state.control || state.start) && runId && { runId }),
      ...(state.start && continueIn && { continueIn })
    })
  }

  async function fetch(path: string, init: RequestInit = {}): Promise<Response> {
    if (!state.online) throw new TypeError('Failed to fetch')
    const token = new Headers(init.headers).get('Authorization')?.slice('Bearer '.length)
    if (path === '/pair') return pair(token)
    if (token !== state.token) return new Response('', { status: 401 })
    if (path.startsWith('/events/')) return events(init.signal)
    return init.method === 'POST' ? receive(path, JSON.parse(String(init.body))) : read(path)
  }

  return {
    rows,
    views,
    histories,
    sent,
    state,
    projects,
    offers,
    starts,
    fetch,
    add(row: Partial<RemoteRow> & { id: string }, view: Partial<RemoteView> = {}): void {
      const full: RemoteRow = {
        title: row.id,
        project: 'minimap',
        provider: 'claude',
        status: 'free',
        kind: 'native',
        ...row
      }
      rows.push(full)
      views.set(row.id, { sequence: 1, status: full.status, turns: [], writable: false, ...view })
    },
    /** Meldet allen offenen Strömen eine Änderung. */
    changed(): void {
      for (const stream of streams) stream.enqueue(new TextEncoder().encode('data: changed\n\n'))
    },
    actions: (): RemoteAction[] => sent.filter(({ path }) => path === '/action').map(({ body }) => body as RemoteAction)
  }
}
