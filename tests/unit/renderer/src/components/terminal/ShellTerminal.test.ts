import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { useShellsStore } from '@src/renderer/src/stores/shells'
import { useViewStore } from '@src/renderer/src/stores/view'
import ShellTerminal from '@src/renderer/src/components/terminal/ShellTerminal.vue'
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

beforeEach(() => {
  xterm.instances.length = 0
})

const opened = { ok: true, shell: 'pwsh', folder: 'C:\\arbeit\\projekt' } as const

/** Eine Shell im Vollbild, wie nach „Neues Terminal“ ohne Anordnung. */
function mountShell(startIn?: string | { worktree: string }) {
  const mounted = mountWithApp(ShellTerminal, {
    props: { shellId: '1', fullscreen: true },
    api: { shell: { open: () => Promise.resolve(opened) } },
    attach: true
  })
  useShellsStore().openNew(startIn)
  return mounted
}

// Regeln dazu in den node-Tests von terminal/shell-stream, terminal/shell-keyboard und terminal/shell-title.
describe('ShellTerminal (terminal/42)', () => {
  it('startet die Shell mit seiner Größe und dem Ordner aus dem Store, ohne Start-Schritte, und nimmt im aktiven Feld den Fokus (worktree-management/22)', async () => {
    const { wrapper, api } = mountShell({ worktree: 'C:\\arbeit\\projekt.worktrees\\board-12' })
    await flushPromises()
    expect(api.shell.open).toHaveBeenCalledWith({
      shellId: '1',
      size: { cols: 80, rows: 24 },
      worktree: 'C:\\arbeit\\projekt.worktrees\\board-12',
      connection: expect.any(String)
    })
    expect(useShellsStore().byId('1')).toMatchObject({ shell: 'pwsh', folder: 'C:\\arbeit\\projekt' })
    expect(xterm.instances[0]!.focused).toBe(true)
    expect(wrapper.find('.start-steps').exists()).toBe(false)
    wrapper.unmount()
  })

  it('übernimmt den Titel aus der Sequenz im nächsten Bild (terminal/47)', async () => {
    const frames: FrameRequestCallback[] = []
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => frames.push(run))
    const { wrapper } = mountShell()
    await flushPromises()
    const shells = useShellsStore()
    xterm.instances[0]!.setTitle('npm test')
    expect(shells.titleOf('1')).toBe('Terminal · projekt')
    frames.splice(0).forEach((run) => run(0))
    expect(shells.titleOf('1')).toBe('npm test')
    wrapper.unmount()
    frame.mockRestore()
  })

  it('sagt nur kurz „Terminal wird verbunden“, bis die erste Ausgabe kommt', async () => {
    const { wrapper, api } = mountShell()
    await flushPromises()
    expect(wrapper.get('.connecting').text()).toBe('Terminal wird verbunden')
    api.emitFor('shell.data', '2', { shellId: '2', phase: 'live', data: 'fremd' })
    api.emitFor('shell.data', '1', { shellId: '1', phase: 'live', data: 'PS C:\\arbeit\\projekt> ' })
    await flushPromises()
    expect(xterm.instances[0]!.written).toEqual(['PS C:\\arbeit\\projekt> '])
    expect(wrapper.find('.connecting').exists()).toBe(false)
    wrapper.unmount()
  })

  it('bestätigt Ausgabe nach dem Zeichnen; beim Verbergen des Fensters sofort, nach dem Abbau nicht mehr (Flusskontrolle)', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    try {
      const { wrapper, api } = mountShell()
      await flushPromises()
      api.emitFor('shell.data', '1', { shellId: '1', phase: 'live', data: 'y'.repeat(3_000) })
      api.emitFor('shell.data', '1', { shellId: '1', phase: 'live', data: 'y'.repeat(3_000) })
      await flushPromises()
      expect(api.shell.ack).not.toHaveBeenCalled()
      xterm.instances[0]!.drawn()
      expect(api.shell.ack).toHaveBeenCalledExactlyOnceWith({
        shellId: '1',
        chars: 6_000,
        connection: expect.any(String)
      })
      api.emitFor('shell.data', '1', { shellId: '1', phase: 'live', data: 'y'.repeat(70_000) })
      await flushPromises()
      expect(api.shell.ack).toHaveBeenCalledOnce()
      // Minimiert: xterm zeichnet nur noch gebremst, die Shell soll trotzdem weiterlaufen.
      visibility.mockReturnValue('hidden')
      document.dispatchEvent(new Event('visibilitychange'))
      expect(api.shell.ack).toHaveBeenLastCalledWith({ shellId: '1', chars: 70_000, connection: expect.any(String) })
      wrapper.unmount()
      document.dispatchEvent(new Event('visibilitychange'))
      expect(api.shell.ack).toHaveBeenCalledTimes(2)
    } finally {
      visibility.mockRestore()
    }
  })

  it('schickt Eingaben und neue Größen an seine Shell', async () => {
    const { wrapper, api } = mountShell()
    await flushPromises()
    xterm.instances[0]!.type('dir\r')
    xterm.instances[0]!.resize(100, 30)
    expect(api.shell.write).toHaveBeenCalledWith({ shellId: '1', data: 'dir\r', connection: expect.any(String) })
    expect(api.shell.resize).toHaveBeenCalledWith({
      shellId: '1',
      size: { cols: 100, rows: 30 },
      connection: expect.any(String)
    })
    wrapper.unmount()
  })

  it('meldet das Ende der Shell an den Store; beim Abbauen meldet es sich ab', async () => {
    const { wrapper, api } = mountShell()
    await flushPromises()
    const shells = useShellsStore()
    api.emitFor('shell.exit', '1', {
      shellId: '1',
      exit: { kind: 'exited', code: 2, beforeOutput: false, killed: false }
    })
    expect(shells.byId('1')).toMatchObject({ state: 'ended', end: { kind: 'code', code: 2 } })
    expect(api.listeners('shell.data')).toBe(1)
    wrapper.unmount()
    expect(api.listeners('shell.data')).toBe(0)
    expect(xterm.instances[0]!.disposed).toBe(true)
  })

  it('scheitert das Öffnen, heißt sie „Start gescheitert“ (terminal/43)', async () => {
    const { wrapper } = mountWithApp(ShellTerminal, {
      props: { shellId: '1', fullscreen: true },
      api: { shell: { open: () => Promise.resolve({ ok: false, reason: 'no-folder' }) } },
      attach: true
    })
    useShellsStore().openNew()
    await flushPromises()
    expect(useShellsStore().byId('1')).toMatchObject({ state: 'ended', end: { kind: 'start-failed' } })
    wrapper.unmount()
  })

  it('nach dem Neuladen (terminal/48): fragt nur nach der gehaltenen Shell; fehlt sie, zeigt die Kachel den Verbindungsverlust', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const api = useFakeApi(
      createFakeApi({
        shell: {
          kept: () => Promise.resolve([{ shellId: '1', shell: 'pwsh', folder: 'C:\\arbeit\\projekt', ended: false }]),
          open: () => Promise.resolve({ ok: false, reason: 'cancelled' })
        }
      })
    )
    await useShellsStore().restore()
    void useViewStore().open({ kind: 'shell', shell: '1' })
    const { wrapper } = mountWithApp(ShellTerminal, {
      props: { shellId: '1', fullscreen: true },
      api,
      pinia,
      attach: true
    })
    await flushPromises()
    expect(api.shell.open).toHaveBeenCalledExactlyOnceWith({
      shellId: '1',
      size: { cols: 80, rows: 24 },
      connection: expect.any(String),
      retained: true
    })
    expect(useShellsStore().byId('1')).toMatchObject({ state: 'ended', end: { kind: 'lost' } })
    wrapper.unmount()
  })

  describe('Tasten unter Windows und Linux wie im Terminal einer Session', () => {
    async function mountOnWindows() {
      const mounted = mountWithApp(ShellTerminal, {
        props: { shellId: '1', fullscreen: true },
        api: {
          host: { id: 'win32' },
          shell: { open: () => Promise.resolve(opened) },
          clipboard: {
            readPaste: () => Promise.resolve({ kind: 'text', text: 'kopiert' }),
            writeText: () => Promise.resolve({ ok: true })
          }
        },
        attach: true
      })
      useShellsStore().openNew()
      await flushPromises()
      return { ...mounted, terminal: xterm.instances[0]! }
    }
    const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init)

    it('Strg+V und Rechtsklick fügen ein, Strg+C und Rechtsklick mit Markierung kopieren, Umschalt+Enter geht an die Shell; Buchstaben und Menü-Kürzel bleiben, wo sie hingehören', async () => {
      const { wrapper, api, terminal } = await mountOnWindows()
      const paste = key({ key: 'v', code: 'KeyV', ctrlKey: true, cancelable: true })
      expect(terminal.keyHandler!(paste)).toBe(false)
      expect(paste.defaultPrevented).toBe(true)
      await flushPromises()
      expect(terminal.pasted).toEqual(['kopiert'])
      terminal.selection = 'markiert'
      expect(terminal.keyHandler!(key({ key: 'c', code: 'KeyC', ctrlKey: true }))).toBe(false)
      expect(api.clipboard.writeText).toHaveBeenCalledWith('markiert')
      expect(terminal.selection).toBe('')

      terminal.element!.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
      await flushPromises()
      expect(terminal.pasted).toEqual(['kopiert', 'kopiert'])
      terminal.selection = 'zeile'
      terminal.element!.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
      expect(api.clipboard.writeText).toHaveBeenLastCalledWith('zeile')

      expect(terminal.keyHandler!(key({ key: 'Enter', shiftKey: true }))).toBe(false)
      expect(api.shell.write).toHaveBeenCalledWith({ shellId: '1', data: '\n', connection: expect.any(String) })
      expect(terminal.keyHandler!(key({ key: 'a', code: 'KeyA' }))).toBe(true)
      const menu = key({ key: 'ArrowLeft', ctrlKey: true, altKey: true, cancelable: true })
      expect(terminal.keyHandler!(menu)).toBe(false)
      expect(menu.defaultPrevented).toBe(false)
      wrapper.unmount()
    })

    // Regel in `useTerminalIntent` (composables/use-terminal-intent.ts), noch ohne node-Test.
    it.each([false, true])('verwirft altes Einfügen nach einem Feldwechsel (Rückkehr: %s)', async (returns) => {
      const { wrapper, api, terminal } = await mountOnWindows()
      let paste!: (value: { kind: 'text'; text: string }) => void
      api.clipboard.readPaste.mockReturnValueOnce(new Promise((resolve) => (paste = resolve)))
      terminal.keyHandler!(key({ key: 'v', code: 'KeyV', ctrlKey: true }))

      const shells = useShellsStore()
      shells.openNew()
      if (returns) await shells.show('1')
      paste({ kind: 'text', text: 'verspätet' })
      await flushPromises()

      expect(terminal.pasted).toEqual([])
      wrapper.unmount()
    })

    it('fügt nach Rechtsklick auch dann ein, wenn das gewählte Terminal inzwischen den Fokus erhält', async () => {
      const { wrapper, api, terminal } = await mountOnWindows()
      let paste!: (value: { kind: 'text'; text: string }) => void
      api.clipboard.readPaste.mockReturnValueOnce(new Promise((resolve) => (paste = resolve)))
      const host = terminal.element!
      host.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }))
      host.tabIndex = -1
      host.focus()
      paste({ kind: 'text', text: 'gewünscht' })
      await flushPromises()

      expect(terminal.pasted).toEqual(['gewünscht'])
      wrapper.unmount()
    })
  })
})
