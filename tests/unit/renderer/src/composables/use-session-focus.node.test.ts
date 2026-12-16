import type { Terminal } from '@xterm/xterm'
import type { SessionId } from '@src/shared/brands'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive, ref } from 'vue'
import { useSessionFocus, type FocusServices } from '@src/renderer/src/composables/use-session-focus'

// Der Wunsch nach der Tastatur merkt sich, was den Fokus hatte (`useTerminalIntent`).
vi.stubGlobal('document', { activeElement: null })

function setup(options: { sidebarActive?: boolean; dialog?: string; mainKeys?: boolean } = {}) {
  const fullscreen = ref(false)
  const terminal = { element: {}, focus: vi.fn(), blur: vi.fn() }
  const services = reactive({
    dialogs: { open: options.dialog ? { kind: options.dialog } : undefined },
    drag: { pickerOpen: false },
    overlays: { top: undefined, covered: false },
    mainView: { activePane: 'a', hasKeys: () => options.mainKeys ?? true }
  })
  const fit = vi.fn()
  const focus = effectScope().run(() =>
    useSessionFocus(
      {
        sessionId: () => 's1' as SessionId,
        fullscreen: () => fullscreen.value,
        target: () => undefined,
        sidebarActive: () => options.sidebarActive,
        current: () => true,
        ended: () => false,
        terminal: terminal as unknown as Terminal,
        fit
      },
      services as unknown as FocusServices
    )
  )!
  const toFullscreen = async () => {
    fullscreen.value = true
    await nextTick()
    await nextTick()
  }
  return { focus, terminal, fit, toFullscreen }
}

describe('useSessionFocus (wann das Terminal einer Session die Tastatur hat)', () => {
  it('im Vollbild nimmt es die Tastatur und passt sich an', async () => {
    const { terminal, fit, toFullscreen } = setup()
    await toFullscreen()
    expect(fit).toHaveBeenCalled()
    expect(terminal.focus).toHaveBeenCalled()
  })

  it('die inaktive Hälfte gibt die Tastatur ab; die Seitenleiste entscheidet selbst', async () => {
    const half = setup({ mainKeys: false })
    await half.toFullscreen()
    expect(half.focus.hasKeys.value).toBe(false)
    expect(half.terminal.blur).toHaveBeenCalled()
    expect(setup({ sidebarActive: true, mainKeys: false }).focus.hasKeys.value).toBe(true)
  })

  it('„Umbenennen“ und die Suche behalten die Tastatur', async () => {
    const { terminal, fit, toFullscreen } = setup({ dialog: 'app-search' })
    await toFullscreen()
    expect(fit).toHaveBeenCalled()
    expect(terminal.focus).not.toHaveBeenCalled()
  })
})
