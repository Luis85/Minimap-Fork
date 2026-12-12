import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createInboxNotices } from '@src/main/agent-inbox/notices'
import { inboxAttention } from '@src/shared/agent-inbox/questions'
import { initialMemory } from '@src/shared/agent-inbox/view-memory'
import { message, snapshot } from './delivery-fixture'

const root = absolutePath('/test')
const item = (id: number, kind: 'question' | 'message' = 'question') =>
  message(id, { kind, from: 'agent:tester', to: ['human:owner'], body: 'VERTRAULICH' })
describe('Desktop-Hinweise für die Inbox', () => {
  const show = vi.fn()
  let memory = initialMemory(),
    focused = false
  beforeEach(() => {
    vi.useFakeTimers()
    show.mockClear()
    memory = initialMemory()
    focused = false
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  function setup() {
    const notices = createInboxNotices({ show, focused: () => (focused ? root : undefined), read: () => memory })
    const observer = notices.attach(root, root)
    const observe = (...items: ReturnType<typeof item>[]) => {
      const scan = snapshot(items)
      observer.receive(scan, undefined, inboxAttention(scan))
    }
    observe()
    return { observe, observer, notices }
  }
  it('ist anfangs aus und sendet weder rückwirkend noch für die aktive Umgebung', () => {
    const { observe } = setup()
    observe(item(1))
    vi.advanceTimersByTime(2000)
    expect(show).not.toHaveBeenCalled()
    memory.notices = { enabled: true, kinds: ['question'] }
    observe(item(1))
    focused = true
    observe(item(1), item(2))
    focused = false
    vi.advanceTimersByTime(2000)
    expect(show).not.toHaveBeenCalled()
  })
  it('bündelt gleiche Ereignisse aus zwei Fenstern und übergibt nur die Anzahl', () => {
    const { observe, notices } = setup()
    memory.notices = { enabled: true, kinds: ['question', 'message'] }
    const second = notices.attach(root, absolutePath('/zweites'))
    observe(item(1))
    const scan = snapshot([item(1), item(2, 'message')])
    second.receive(scan, undefined, inboxAttention(scan))
    observe(item(1), item(2, 'message'))
    vi.advanceTimersByTime(2000)
    expect(show.mock.calls).toEqual([[2]])
    expect(JSON.stringify(show.mock.calls)).not.toContain('VERTRAULICH')
  })
  it('beachtet Stummschaltung, Ereignisklassen und einen Widerruf vor Anzeige', () => {
    const { observe, observer } = setup()
    memory.preferences.muted = [item(1).threadId]
    memory.notices = { enabled: true, kinds: ['question', 'message'] }
    observe(item(1), item(2, 'message'))
    vi.advanceTimersByTime(2000)
    expect(show.mock.calls).toEqual([[1]])
    observe(item(1), item(2, 'message'), item(3))
    memory.notices = { enabled: false, kinds: ['question'] }
    vi.advanceTimersByTime(2000)
    expect(show).toHaveBeenCalledTimes(1)
    observer.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })
})
