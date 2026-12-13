import { afterEach, it, expect, vi } from 'vitest'
import { observeInboxMessages } from '@src/renderer/src/composables/use-inbox-visibility'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('liest nur wirklich sichtbare Nachrichten nach einer ununterbrochenen Sekunde im Vordergrund', () => {
  vi.useFakeTimers()
  const box = document.createElement('section')
  const item = document.createElement('article')
  item.dataset['inboxMessage'] = 'frage'
  box.append(item)
  document.body.append(box)
  Object.defineProperty(box, 'clientHeight', { value: 120 })
  const rect = new DOMRect(0, 0, 180, 120)
  vi.spyOn(box, 'getBoundingClientRect').mockReturnValue(rect)
  vi.spyOn(item, 'getBoundingClientRect').mockReturnValue(rect)
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(item)
  const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  let notify: (visible: boolean) => void = () => {}
  class Observer {
    constructor(callback: (rows: { target: HTMLElement; isIntersecting: boolean }[]) => void) {
      notify = (visible) => callback([{ target: item, isIntersecting: visible }])
    }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  const mark = vi.fn()
  const stop = observeInboxMessages(box, [item], mark)
  try {
    notify(true)
    vi.advanceTimersByTime(900)
    notify(false)
    vi.advanceTimersByTime(1200)
    expect(mark).not.toHaveBeenCalled()
    notify(true)
    vi.advanceTimersByTime(500)
    focus.mockReturnValue(false)
    window.dispatchEvent(new Event('blur'))
    vi.advanceTimersByTime(1000)
    expect(mark).not.toHaveBeenCalled()
    focus.mockReturnValue(true)
    window.dispatchEvent(new Event('focus'))
    vi.advanceTimersByTime(999)
    expect(mark).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(mark).toHaveBeenCalledExactlyOnceWith('frage')
  } finally {
    stop()
    box.remove()
  }
})
