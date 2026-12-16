import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import { openTerminal, tid } from '@tests/fakes/terminal-id'
import TerminalView from '@src/renderer/src/components/terminal/TerminalView.vue'
import {
  useTerminalView,
  type ClipboardPaste,
  type TerminalViewModel
} from '@src/renderer/src/composables/use-terminal-view'
import { useTerminalConnectionsStore } from '@src/renderer/src/stores/terminal-connections'
import type { TerminalKeys } from '@src/renderer/src/terminal/terminal-keys'
import { xterm } from './xterm.testutil'

vi.mock('@xterm/xterm', async () => ({ Terminal: (await import('./xterm.testutil')).FakeTerminal }))
vi.mock('@xterm/addon-fit', () => ({
  FitAddon: class {
    fit = vi.fn()
  }
}))
vi.mock('@xterm/xterm/css/xterm.css', () => ({}))
vi.mock('@src/renderer/src/composables/use-terminal-font', () => ({
  loadTerminalFont: () => Promise.resolve()
}))
vi.mock('@xterm/addon-web-links', () => ({ WebLinksAddon: class {} }))
vi.mock('@xterm/addon-webgl', () => ({
  WebglAddon: class {
    onContextLoss(): void {}
    dispose(): void {}
  }
}))

beforeEach(() => {
  xterm.instances.length = 0
})

/** Eine Hülle wie die je Art: Sie baut den Kern und zeigt seine Fläche. */
function mountView() {
  const seen: { view?: TerminalViewModel } = {}
  const Wrapper = defineComponent({
    setup() {
      const view = useTerminalView()
      seen.view = view
      view.follow({ data: ({ data }) => view.show(data), exit: () => undefined })
      return () => h('div', { class: 'surface' }, [h(TerminalView, { view, class: 'host' })])
    }
  })
  const mounted = mountWithApp(Wrapper, { attach: true })
  return { ...mounted, view: seen.view! }
}

/** Tasten, die immer dieselbe Aktion melden; der Rechtsklick fügt ein. */
function keysFor(): TerminalKeys {
  return {
    pasteImage: '\x1bv',
    keyActionOf: () => ({ kind: 'pass' }),
    mouseActionOf: () => ({ kind: 'paste' }),
    droppedPathsText: (paths) => paths.join(' ')
  }
}

function clipboardPaste(overrides: Partial<ClipboardPaste> = {}): ClipboardPaste {
  return { allowed: () => true, intent: () => () => true, insert: vi.fn(), ...overrides }
}

describe('TerminalView (terminal/79)', () => {
  it('öffnet xterm in seiner Fläche', async () => {
    const { wrapper, view } = mountView()
    expect(await view.open()).toBe(true)
    const terminal = xterm.instances[0]!
    expect(terminal.element).toBe(wrapper.find('.surface > .host').element)
    wrapper.unmount()
    expect(terminal.disposed).toBe(true)
  })

  it('kennt ab terminal.opened die Kennung, zeichnet die Ausgabe und quittiert sie mit der Verbindung', async () => {
    const { wrapper, view, api } = mountView()
    await view.open()
    view.write('vor der Kennung')
    expect(api.terminal.write).not.toHaveBeenCalled()

    const terminalId = openTerminal(api, view.connection, 2, 'shell')
    expect(view.terminalId.value).toBe(terminalId)
    expect(useTerminalConnectionsStore().terminalIdOf(view.connection)).toBe(terminalId)
    // Quittiert wird in Stücken (`output-flow.ts`): 6 000 Zeichen reichen für eine Quittung.
    const data = 'x'.repeat(6_000)
    api.emitFor('terminal.data', terminalId, { terminalId, phase: 'live', data })
    expect(xterm.instances[0]!.written).toEqual([data])
    expect(api.terminal.ack).not.toHaveBeenCalled()
    xterm.instances[0]!.drawn()
    expect(api.terminal.ack).toHaveBeenCalledExactlyOnceWith({ terminalId, chars: 6_000, connection: view.connection })

    view.write('ls\r')
    view.sendSize({ cols: 90, rows: 30 })
    expect(api.terminal.write).toHaveBeenCalledWith({ terminalId, connection: view.connection, data: 'ls\r' })
    expect(api.terminal.resize).toHaveBeenCalledWith({
      terminalId,
      connection: view.connection,
      size: { cols: 90, rows: 30 }
    })
    wrapper.unmount()
  })

  it('mit dem Terminal gehen Verbindung und Zuhörer', async () => {
    const { wrapper, view, api } = mountView()
    await view.open()
    const terminalId = openTerminal(api, view.connection, 2, 'shell')
    const terminal = xterm.instances[0]!
    wrapper.unmount()

    expect(useTerminalConnectionsStore().terminalIdOf(view.connection)).toBeUndefined()
    api.emitFor('terminal.data', terminalId, { terminalId, phase: 'live', data: 'später' })
    expect(terminal.written).toEqual([])
  })

  describe('Einfügen über den Rechtsklick', () => {
    async function rightClick(clipboard: ClipboardPaste, content: unknown) {
      const mounted = mountView()
      mounted.api.clipboard.readPaste.mockResolvedValueOnce(content as never)
      await mounted.view.open()
      openTerminal(mounted.api, mounted.view.connection, 2, 'attach')
      mounted.view.bindActions(keysFor(), { alive: () => true, menuAllowed: () => true, clipboard })
      mounted.wrapper.find('.host').element.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
      await flushPromises()
      return mounted
    }

    it('fügt Text ein', async () => {
      const clipboard = clipboardPaste()
      const { wrapper } = await rightClick(clipboard, { kind: 'text', text: 'kopiert' })
      expect(clipboard.insert).toHaveBeenCalledWith('kopiert')
      wrapper.unmount()
    })

    it('ein Bild geht als Taste ans Programm, wenn die Art es kennt', async () => {
      const clipboard = clipboardPaste({ imageKey: '\x1bv' })
      const { wrapper, api, view } = await rightClick(clipboard, { kind: 'image' })
      expect(api.terminal.write).toHaveBeenCalledWith({
        terminalId: tid(2),
        connection: view.connection,
        data: '\x1bv'
      })
      expect(clipboard.insert).not.toHaveBeenCalled()
      wrapper.unmount()
    })

    it('ohne Passendes nur der Hinweis', async () => {
      const notice = vi.fn()
      const clipboard = clipboardPaste({ notice })
      const { wrapper, api } = await rightClick(clipboard, { kind: 'image' })
      expect(notice).toHaveBeenCalledOnce()
      expect(api.terminal.write).not.toHaveBeenCalled()
      wrapper.unmount()
    })

    it('nichts, solange Einfügen nicht gilt oder der Wunsch inzwischen vorbei ist', async () => {
      const refused = clipboardPaste({ allowed: () => false })
      const first = await rightClick(refused, { kind: 'text', text: 'kopiert' })
      expect(first.api.clipboard.readPaste).not.toHaveBeenCalled()
      first.wrapper.unmount()

      const late = clipboardPaste({ intent: () => () => false })
      const second = await rightClick(late, { kind: 'text', text: 'kopiert' })
      expect(late.insert).not.toHaveBeenCalled()
      second.wrapper.unmount()
    })
  })
})
