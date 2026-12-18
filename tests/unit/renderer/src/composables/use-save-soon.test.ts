import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { SAVE_DELAY_MS, useSaveSoon, type SaveSoon } from '@src/renderer/src/composables/use-save-soon'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** Ein Abschnitt, der nur speichert. */
function section(write: () => void) {
  let saver: SaveSoon | undefined
  const Probe = defineComponent({
    setup() {
      saver = useSaveSoon(write)
      return () => h('div')
    }
  })
  const wrapper = mount(Probe)
  return { wrapper, saver: saver! }
}

describe('useSaveSoon: sofort speichern mit einer Frist (app-rahmen/84, Entscheidung 4)', () => {
  it('schreibt einmal nach der Frist seit der letzten Eingabe', () => {
    const write = vi.fn()
    const { saver } = section(write)
    saver.soon()
    vi.advanceTimersByTime(SAVE_DELAY_MS - 1)
    saver.soon()
    vi.advanceTimersByTime(SAVE_DELAY_MS - 1)
    expect(write).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(write).toHaveBeenCalledOnce()
  })

  it('eine Frist für alle Abschnitte: 300 ms', () => {
    expect(SAVE_DELAY_MS).toBe(300)
  })

  it('beim Aushängen schreibt eine wartende Änderung sofort, ohne sie später ein zweites Mal zu schreiben', () => {
    const write = vi.fn()
    const { wrapper, saver } = section(write)
    saver.soon()
    wrapper.unmount()
    expect(write).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(SAVE_DELAY_MS)
    expect(write).toHaveBeenCalledOnce()
  })

  it('ohne wartende Änderung schreibt das Aushängen nichts', () => {
    const write = vi.fn()
    section(write).wrapper.unmount()
    expect(write).not.toHaveBeenCalled()
  })

  it('flush schreibt sofort, cancel verwirft', () => {
    const write = vi.fn()
    const { wrapper, saver } = section(write)
    saver.soon()
    saver.flush()
    expect(write).toHaveBeenCalledOnce()
    saver.soon()
    saver.cancel()
    wrapper.unmount()
    vi.advanceTimersByTime(SAVE_DELAY_MS)
    expect(write).toHaveBeenCalledOnce()
  })
})
