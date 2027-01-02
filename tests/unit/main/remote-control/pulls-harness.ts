/** Pull Requests des Handys mit nachgestelltem Anbieter (remote-control/12), für die Tests des Hauptprozesses. */
import { vi } from 'vitest'
import { jsonPullOrder } from '@src/main/adapters/app-data/pull-order'
import { phoneNames } from '@src/main/device-sessions/phone-ids'
import { remotePulls } from '@src/main/device-sessions/pulls'
import { absolutePath } from '@src/shared/brands'
import type { ImplOf } from '@src/shared/capabilities'
import type { PrGlance, PrView } from '@src/shared/pull-request-view'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeClock } from '@tests/fakes/clock'
import { noPast, unreadHere } from '@tests/fakes/pull-views'

type Views = ImplOf<'pull-request-view', 'main'>
type Parts = Parameters<typeof remotePulls>[0]
type Handover = ImplOf<'pull-request-handover', 'main'>

export const glance = (id: string, part: Partial<PrGlance> = {}): PrGlance => ({
  id,
  title: id,
  stage: 'design',
  draft: true,
  review: false,
  blocked: false,
  blockers: [],
  updatedAt: 940_000,
  ...part
})
export const view: PrView = {
  description: 'Export',
  author: 'kim',
  assignees: [],
  branch: 'csv',
  base: 'main',
  tickets: { items: [], total: 0 },
  comments: { items: [{ author: 'kim', body: 'Hallo', at: 990_000 }], total: 1 }
}

/** `/shop` und seine Arbeitskopie `/shop-kopie` gehören zum selben Projekt, `/blog` steht für sich. */
export function computer() {
  const open = ['/shop', '/shop-kopie', '/blog'].map((path) => ({ name: path.slice(1), path: absolutePath(path) }))
  const state = { on: true, current: true }
  const clock = fakeClock(1_000_000)
  const list = vi.fn<Views['list']>(async ({ root }) => {
    const project = root === '/blog' ? 'blog' : 'shop'
    return { value: { project, items: [glance('github-org-' + project)], syncedAt: 400_000 } }
  })
  const read = vi.fn<Views['read']>(async ({ id }) => ({ value: { glance: glance(id), view } }))
  const content = vi.fn<Views['content']>(unreadHere.content)
  const refresh = vi.fn<Views['refresh']>(async () => ({ value: {} }))
  const hand = vi.fn<Handover['hand']>(async () => ({ value: true }))
  const asked = vi.fn<Handover['asked']>(async () => ({ reason: 'github' }))
  const renewed = vi.fn<Parts['renewed']>(async () => undefined)
  const handToAutopilot = vi.fn<Parts['handToAutopilot']>(async (_target, work) => work())
  const chatsOn = vi.fn<Parts['chatsOn']>(async () => new Map())
  const own = jsonPullOrder(memoryAppData().appData)
  const pulls = remotePulls({
    source: () => (state.on ? { list, past: noPast, ...unreadHere, content, read, refresh } : undefined),
    handover: () => (state.on ? { hand, asked } : undefined),
    renewed,
    handToAutopilot,
    chatsOn,
    own,
    current: () => state.current,
    now: clock.now,
    nameOf: phoneNames('schluessel'),
    remote: { openProjects: () => [...open], isOpen: (path) => open.some((project) => project.path === path) }
  })
  return { pulls, open, state, clock, list, read, content, refresh, hand, renewed, handToAutopilot, chatsOn }
}
