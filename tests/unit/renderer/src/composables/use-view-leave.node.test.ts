import { describe, expect, it, vi } from 'vitest'
import { useViewLeave } from '@src/renderer/src/composables/use-view-leave'

const escape = (fields: Partial<KeyboardEvent> = {}) =>
  ({ key: 'Escape', defaultPrevented: false, preventDefault: vi.fn(), ...fields }) as unknown as KeyboardEvent

function setup(options: { active?: boolean; split?: boolean; focus?: boolean; maximized?: boolean } = {}) {
  const services = {
    back: vi.fn(),
    close: vi.fn(),
    exitFocus: vi.fn(() => options.focus ?? false),
    restore: vi.fn(() => options.maximized ?? false)
  }
  const view = useViewLeave({ active: () => options.active ?? true, split: () => options.split ?? false }, services)
  return { view, services }
}

describe('useViewLeave (eine Datei verlassen)', () => {
  it('ohne Angabe: zurück, in der geteilten Ansicht dieses Feld schließen', () => {
    const single = setup()
    single.view.leave()
    expect(single.services.back).toHaveBeenCalled()
    const split = setup({ split: true })
    split.view.leave()
    expect(split.services.close).toHaveBeenCalled()
  })

  it('Esc führt zurück zum Raster, auch in der geteilten Ansicht', () => {
    const { view, services } = setup({ split: true })
    const event = escape()
    view.keydown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(services.back).toHaveBeenCalled()
    expect(services.close).not.toHaveBeenCalled()
  })

  it('Esc stellt zuerst Fokusansicht oder vergrößertes Feld wieder her', () => {
    for (const options of [{ focus: true }, { maximized: true }]) {
      const { view, services } = setup(options)
      const event = escape()
      view.keydown(event)
      expect(event.preventDefault).toHaveBeenCalled()
      expect(services.back).not.toHaveBeenCalled()
    }
  })

  it('im inaktiven Feld oder schon genommen gehört Esc jemand anderem', () => {
    for (const [options, event] of [
      [{ active: false }, escape()],
      [{}, escape({ defaultPrevented: true })],
      [{}, escape({ key: 'Enter' })]
    ] as const) {
      const { view, services } = setup(options)
      view.keydown(event)
      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(services.exitFocus).not.toHaveBeenCalled()
    }
  })
})
