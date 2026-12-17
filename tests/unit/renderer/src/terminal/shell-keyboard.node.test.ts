import { describe, expect, it, vi } from 'vitest'
import { shellKeyboard, type ShellKeyboardServices } from '@src/renderer/src/terminal/shell-keyboard'
import type { TerminalAction } from '@src/renderer/src/terminal/terminal-keys'

function setup(
  options: {
    host?: string
    fullscreen?: boolean
    state?: string
    dialog?: string
    wanted?: boolean
    paneFocus?: boolean
  } = {}
) {
  const terminal = {
    element: {} as HTMLElement,
    focus: vi.fn(),
    blur: vi.fn(),
    paste: vi.fn(),
    getSelection: () => 'markiert',
    clearSelection: vi.fn()
  }
  const services = {
    api: {
      host: { id: options.host ?? 'win32' },
      shell: { write: vi.fn(async () => undefined) },
      clipboard: {
        writeText: vi.fn(async () => undefined),
        readPaste: vi.fn(async () => ({ kind: 'text', text: 'eingefügt' }))
      }
    },
    fit: vi.fn(),
    bindKeys: vi.fn()
  }
  const keyboard = shellKeyboard(
    {
      shellId: 'sh1',
      connection: 'c1',
      terminal,
      fullscreen: () => options.fullscreen ?? true,
      hasKeys: () => true,
      covered: () => false,
      state: () => options.state ?? 'open',
      paneHoldsFocus: () => options.paneFocus ?? false,
      dialog: () => options.dialog,
      pickerOpen: () => false,
      alive: () => true,
      current: () => true,
      intent: () => () => options.wanted ?? true
    },
    services as unknown as ShellKeyboardServices
  )
  return { keyboard, terminal, services }
}

describe('shellKeyboard: Tastatur einer Shell (technik/249)', () => {
  it('im Feld bekommt das Terminal die Tastatur, außerhalb gibt es sie ab', () => {
    const { keyboard, terminal, services } = setup()
    keyboard.activate()
    expect(services.fit).toHaveBeenCalledOnce()
    expect(terminal.focus).toHaveBeenCalledOnce()
    const tile = setup({ fullscreen: false })
    tile.keyboard.activate()
    expect(tile.terminal.blur).toHaveBeenCalledOnce()
    expect(tile.services.fit).not.toHaveBeenCalled()
  })

  it('ein offenes Umbenennen behält die Tastatur', () => {
    const { keyboard, terminal } = setup({ dialog: 'rename-shell' })
    keyboard.activate()
    expect(terminal.focus).not.toHaveBeenCalled()
  })

  it('hat die Kopfzeile des Feldes den Fokus, behält sie ihn', () => {
    const { keyboard, terminal } = setup({ paneFocus: true })
    keyboard.activate()
    expect(terminal.focus).not.toHaveBeenCalled()
  })

  it('bindet unter Windows eigene Tasten: senden, kopieren und einfügen', async () => {
    const { keyboard, terminal, services } = setup()
    keyboard.bind()
    const perform = services.bindKeys.mock.calls[0]?.[1] as (action: TerminalAction) => void
    perform({ kind: 'send', data: '\r' } as TerminalAction)
    expect(services.api.shell.write).toHaveBeenCalledWith({ shellId: 'sh1', connection: 'c1', data: '\r' })
    perform({ kind: 'copy' })
    expect(services.api.clipboard.writeText).toHaveBeenCalledWith('markiert')
    expect(terminal.clearSelection).toHaveBeenCalledOnce()
    await keyboard.perform({ kind: 'paste' })
    expect(terminal.paste).toHaveBeenCalledWith('eingefügt')
  })

  it('unter macOS bindet sie keine eigenen Tasten', () => {
    const { keyboard, services } = setup({ host: 'darwin' })
    keyboard.bind()
    expect(services.bindKeys).not.toHaveBeenCalled()
  })

  it('fügt nichts ein, wenn die Shell nicht läuft oder die Absicht verfallen ist', async () => {
    const ended = setup({ state: 'exited' })
    await ended.keyboard.perform({ kind: 'paste' })
    expect(ended.services.api.clipboard.readPaste).not.toHaveBeenCalled()
    const moved = setup({ wanted: false })
    await moved.keyboard.perform({ kind: 'paste' })
    expect(moved.terminal.paste).not.toHaveBeenCalled()
  })
})
