import type { Terminal } from '@xterm/xterm'
import type { SessionId } from '@src/shared/brands'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { AttachState } from '@src/renderer/src/composables/use-session-attach'
import { useSessionInput, type SessionInputServices } from '@src/renderer/src/composables/use-session-input'
import type { TerminalAction, TerminalKeys } from '@src/renderer/src/terminal/terminal-keys'

function setup(options: { shown?: boolean; fullscreen?: boolean; keys?: boolean; clipboard?: unknown } = {}) {
  const shown = ref(options.shown ?? true)
  const fullscreen = ref(options.fullscreen ?? true)
  const attachState = ref<AttachState>('running')
  const terminal = {
    pasted: [] as string[],
    paste(text: string) {
      this.pasted.push(text)
    },
    focus: vi.fn(),
    onData: vi.fn(),
    modes: { bracketedPasteMode: true },
    getSelection: () => 'markiert',
    clearSelection: vi.fn(),
    hasSelection: () => true
  }
  const store = {
    typeEarly: vi.fn((_id: string, data: string, visible: boolean) => (visible ? data : undefined)),
    takeTyped: vi.fn(() => 'vorgetippt'),
    builds: new Map()
  }
  const services = {
    store,
    entryMenu: { setInsertable: vi.fn(), clearInsertable: vi.fn() },
    api: {
      terminal: { write: vi.fn() },
      clipboard: { writeText: vi.fn(async () => undefined), readPaste: vi.fn(async () => options.clipboard) }
    },
    bindKeys: vi.fn()
  }
  let alive = true
  const keys = options.keys ? ({ pasteImage: '\x16' } as unknown as TerminalKeys) : undefined
  const scope = effectScope()
  const input = scope.run(() =>
    useSessionInput(
      {
        sessionId: 's1' as SessionId,
        terminal: terminal as unknown as Terminal,
        keys,
        attachState,
        fullscreen: () => fullscreen.value,
        hasKeys: () => true,
        covered: () => false,
        shown: () => shown.value,
        current: () => true,
        alive: () => alive,
        intent: () => () => true,
        afterMove: vi.fn()
      },
      services as unknown as SessionInputServices
    )
  )!
  const perform = () => services.bindKeys.mock.calls[0]?.[1] as (action: TerminalAction) => void
  return { input, services, terminal, shown, fullscreen, attachState, perform, end: () => (alive = false), scope }
}

describe('useSessionInput (was ins Terminal einer Session geht)', () => {
  it('Getipptes geht bis zum ersten Bild in den Puffer, danach zur Session', () => {
    const { input, services, terminal, shown } = setup({ shown: false })
    input.bind({} as HTMLElement)
    const typed = terminal.onData.mock.calls[0]?.[0] as (data: string) => void
    typed('a')
    expect(services.api.terminal.write).not.toHaveBeenCalled()
    shown.value = true
    typed('b')
    expect(services.api.terminal.write).toHaveBeenCalledWith({ sessionId: 's1', data: 'b' })
  })

  it('steht das Bild, kommt Vorgetipptes als Eingefügtes an', async () => {
    const { terminal, shown } = setup({ shown: false })
    shown.value = true
    await nextTick()
    expect(terminal.pasted).toEqual(['vorgetippt'])
  })

  it('„In Session einfügen“ gilt nur im bedienbaren Terminal und endet mit ihm', () => {
    const { input, services, attachState, end } = setup()
    input.syncInsertable()
    expect(services.entryMenu.setInsertable).toHaveBeenCalledWith('s1', input.paste, expect.any(Function))
    attachState.value = 'ended'
    input.syncInsertable()
    end()
    attachState.value = 'running'
    input.syncInsertable()
    expect(services.entryMenu.clearInsertable).toHaveBeenCalledTimes(2)
    const tile = setup({ fullscreen: false })
    tile.input.syncInsertable()
    expect(tile.services.entryMenu.setInsertable).not.toHaveBeenCalled()
  })

  it('beim Wechsel aus dem Vollbild nimmt das Terminal nichts mehr an (technik/249)', async () => {
    const { services, fullscreen } = setup()
    fullscreen.value = false
    await nextTick()
    expect(services.entryMenu.clearInsertable).toHaveBeenCalledWith('s1', expect.any(Function))
  })

  it('Strg+V fügt Text ein; Kopieren nimmt die Markierung und hebt sie auf', async () => {
    const { input, perform, terminal, services } = setup({
      keys: true,
      clipboard: { kind: 'text', text: 'aus der Ablage' }
    })
    input.bind({ addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as HTMLElement)
    perform()({ kind: 'paste' })
    await vi.waitFor(() => expect(terminal.pasted).toEqual(['aus der Ablage']))
    perform()({ kind: 'copy' })
    expect(services.api.clipboard.writeText).toHaveBeenCalledWith('markiert')
    expect(terminal.clearSelection).toHaveBeenCalled()
  })

  it('ohne eigene Tasten bindet es nur das Getippte; der Abbau löst die Maus-Wächter', () => {
    const plain = setup()
    plain.input.bind({} as HTMLElement)
    expect(plain.services.bindKeys).not.toHaveBeenCalled()
    const windows = setup({ keys: true })
    const element = { addEventListener: vi.fn(), removeEventListener: vi.fn() }
    windows.input.bind(element as unknown as HTMLElement)
    expect(element.addEventListener).toHaveBeenCalledTimes(3)
    windows.input.dispose()
    expect(element.removeEventListener).toHaveBeenCalledTimes(3)
  })
})
