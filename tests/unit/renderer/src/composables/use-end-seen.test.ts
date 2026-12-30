/** Wann ein Chat als gelesen gilt (remote-control/294): nur, was am Ende im Bild und im Vordergrund stand. */
import { reactive } from 'vue'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { isInFront, useEndSeen } from '@src/renderer/src/composables/use-end-seen'

enableAutoUnmount(afterEach)
const hidden = vi.fn(() => false)
beforeEach(() => {
  vi.useFakeTimers()
  hidden.mockReturnValue(false)
  vi.spyOn(document, 'hidden', 'get').mockImplementation(hidden)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function shown(
  fields: Partial<{ sequence: number | undefined; atEnd: boolean; writes: boolean }> = {},
  inFront = () => true
) {
  const state = reactive({ sequence: 5 as number | undefined, atEnd: true, writes: false, ...fields })
  const tell = vi.fn<(sequence: number) => void>()
  const page = mount({
    render: () => null,
    setup: () =>
      useEndSeen(
        { sequence: () => state.sequence, atEnd: () => state.atEnd, writes: () => state.writes, inFront },
        tell
      )
  })
  const told = () => tell.mock.calls.map(([sequence]) => sequence)
  return { state, page, told, pass: (ms = 400) => vi.advanceTimersByTimeAsync(ms) }
}
function lock(on: boolean): void {
  hidden.mockReturnValue(on)
  document.dispatchEvent(new Event('visibilitychange'))
}

it('meldet das Ende, sobald es kurz zu sehen war, und dasselbe nur einmal', async () => {
  const { state, told, pass } = shown()
  await pass(399)
  expect(told()).toEqual([])
  await pass(1)
  expect(told()).toEqual([5])
  state.atEnd = false
  await pass()
  state.atEnd = true
  await pass()
  expect(told()).toEqual([5])
  state.sequence = 8
  await pass()
  expect(told()).toEqual([5, 8])
})

it('meldet nichts, solange jemand weiter oben liest', async () => {
  const { state, page, told, pass } = shown({ atEnd: false })
  await pass()
  state.sequence = 9
  await pass()
  page.unmount()
  expect(told()).toEqual([])
})

it('zählt nicht, was nach dem Sperren des Handys kam', async () => {
  const { state, told, pass } = shown()
  await pass()
  lock(true)
  state.sequence = 9
  await pass(5000)
  expect(told()).toEqual([5])
  lock(false)
  await pass()
  expect(told()).toEqual([5, 9])
})

it('zählt nicht, solange der Stand nur von vorhin ist', async () => {
  const { state, told, pass } = shown({ sequence: undefined })
  await pass()
  expect(told()).toEqual([])
  state.sequence = 5
  await pass()
  expect(told()).toEqual([5])
})

it('wartet, solange der Agent schreibt; wer vorher geht, hat bis dahin gelesen', async () => {
  const { state, page, told, pass } = shown({ writes: true })
  for (const sequence of [6, 7, 8]) {
    state.sequence = sequence
    await pass(200)
  }
  expect(told()).toEqual([])
  page.unmount()
  expect(told()).toEqual([7])
})

it('zählt nicht, was verdeckt oder ohne Fokus ankam, und holt es nach, sobald der Verlauf wieder vorn ist', async () => {
  let front = false
  const { told, pass } = shown({}, () => front)
  await pass(5000)
  expect(told()).toEqual([])
  front = true
  await pass(1000)
  expect(told()).toEqual([5])
  await pass(5000)
  expect([told(), vi.getTimerCount()]).toEqual([[5], 0])
})

it('hält ein Feld nur für vorn, wenn das Fenster den Fokus hat und nichts darüber liegt', () => {
  const [box, over] = [document.createElement('div'), document.createElement('div')]
  Object.defineProperty(box, 'clientHeight', { value: 100 })
  const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  let top: Element = box
  document.elementFromPoint = () => top
  expect(isInFront(box)).toBe(true)
  top = over
  expect(isInFront(box)).toBe(false)
  top = box
  focus.mockReturnValue(false)
  expect(isInFront(box)).toBe(false)
  expect(isInFront(undefined)).toBe(false)
})
