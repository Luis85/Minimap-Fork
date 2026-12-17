import { xterm } from './terminal-pane.testutil'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import type { AttachSessionResult } from '@src/shared/terminal'
import TerminalPane from '@src/renderer/src/components/terminal/TerminalPane.vue'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { terminal } from '@src/shared/contract/terminal'
import { Failed } from '@src/shared/failure'
import { explorer } from '@src/shared/contract/explorer'
import type { ILink } from '@xterm/xterm'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useExplorerStore } from '@src/renderer/src/stores/explorer'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'

const exited = { kind: 'exited', code: 0, beforeOutput: false, killed: false } as const

describe('TerminalPane: verspätetes Einfügen', () => {
  it.each(['gleich', 'wechselt', 'zurück'] as const)('prüft den Fokuswunsch, wenn das Feld %s bleibt', async (how) => {
    const { wrapper, api } = mountWithApp(TerminalPane, {
      props: { sessionId: sid('a'), fullscreen: true },
      api: {
        host: { id: 'win32' },
        terminal: { attach: () => Promise.resolve({ ok: true, attached: true }) }
      },
      attach: true
    })
    const store = useTerminalsStore()
    await store.open(sid('a'))
    await flushPromises()
    const terminal = xterm.instances[0]!
    let paste!: (value: { kind: 'text'; text: string }) => void
    api.clipboard.readPaste.mockReturnValueOnce(new Promise((resolve) => (paste = resolve)))
    terminal.keyHandler!(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true }))

    if (how !== 'gleich') await store.open(sid('b'))
    if (how === 'zurück') await store.open(sid('a'))
    await flushPromises()
    terminal.focus.mockClear()
    paste({ kind: 'text', text: 'aus der Zwischenablage' })
    await flushPromises()

    expect(terminal.pasted).toEqual(how === 'gleich' ? ['aus der Zwischenablage'] : [])
    expect(terminal.focus).toHaveBeenCalledTimes(how === 'gleich' ? 1 : 0)
    wrapper.unmount()
  })
})

describe('TerminalPane: verspätetes Anhängen', () => {
  it('holt bei einer neueren Fenstersuche das frühere Attach-Fenster nicht mehr nach vorn', async () => {
    let reply!: (result: AttachSessionResult) => void
    const pending = new Promise<AttachSessionResult>((resolve) => (reply = resolve))
    const { wrapper, api } = mountWithApp(TerminalPane, {
      props: { sessionId: sid('a'), fullscreen: true },
      api: { terminal: { attach: () => pending, showElsewhere: () => Promise.resolve(false) } },
      attach: true
    })
    const store = useTerminalsStore()
    await store.open(sid('a'))
    await vi.waitFor(() => expect(api.terminal.attach).toHaveBeenCalledOnce())
    let answer!: (result: { permit: number }) => void
    api.terminal.showElsewhere.mockClear().mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    api.terminal.focusElsewhere.mockResolvedValue(true)
    const later = store.open(sid('b'))

    reply({ ok: true, attached: false })
    await flushPromises()
    expect(api.terminal.showElsewhere).toHaveBeenCalledExactlyOnceWith('b')

    answer({ permit: 2 })
    await later
    expect(api.terminal.focusElsewhere).toHaveBeenCalledExactlyOnceWith(2)
    wrapper.unmount()
  })

  it.each([false, true])(
    'holt ein anderes Fenster nur beim aktuellen Fokuswunsch nach vorn (Wechsel: %s)',
    async (switches) => {
      let reply!: (result: AttachSessionResult) => void
      const pending = new Promise<AttachSessionResult>((resolve) => (reply = resolve))
      const { wrapper, api } = mountWithApp(TerminalPane, {
        props: { sessionId: sid('a'), fullscreen: true },
        api: { terminal: { attach: () => pending, showElsewhere: () => Promise.resolve(false) } },
        attach: true
      })
      const view = useViewStore()
      await useTerminalsStore().open(sid('a'))
      await vi.waitFor(() => expect(api.terminal.attach).toHaveBeenCalledOnce())
      if (switches) {
        view.splitAt({ pane: 'root', edge: 'right' }, { kind: 'session', id: sid('b'), reading: false })
        expect(view.activeTerminal).toBe('b')
      }
      api.terminal.showElsewhere.mockClear()
      reply({ ok: true, attached: false })
      await flushPromises()

      expect(api.terminal.showElsewhere.mock.calls).toEqual(switches ? [] : [['a']])
      expect(view.activeTerminal).toBe(switches ? 'b' : undefined)
      wrapper.unmount()
    }
  )
})

describe('TerminalPane: Hinweis zum Ende', () => {
  it.each([false, true])(
    'wartet bei gesperrtem Helfer ohne Banner auf „Neu verbinden“ (Bild da: %s)',
    async (shown) => {
      const sessionId = sid('a')
      const { wrapper, api } = mountWithApp(TerminalPane, {
        props: { sessionId, fullscreen: true },
        api: { terminal: { attach: () => Promise.resolve({ ok: true, attached: true }) } }
      })
      const store = useTerminalsStore()
      store.follow()
      await flushPromises()
      if (shown) store.buildProgress(sessionId, 'settled', 0)
      api.emitFor('terminal.exit', sessionId, { sessionId, exit: { kind: 'host-lost', restartBlocked: true } })
      await flushPromises()
      expect(useNoticesStore().notice).toBeUndefined()
      expect(store.attempts.has(sessionId)).toBe(false)
      expect(wrapper.find('.lost').exists()).toBe(false)
      expect(wrapper.text()).toContain('Verbindung verloren')
      expect(wrapper.get('button').text()).toBe('Neu verbinden')
      expect(api.terminal.reconnect).not.toHaveBeenCalled()
      await wrapper.get('button').trigger('click')
      expect(api.terminal.reconnect).toHaveBeenCalledOnce()
      expect(store.attempts.get(sessionId)).toBe(1)
    }
  )

  async function mounted(language: 'de' | 'en') {
    const result = mountWithApp(TerminalPane, {
      props: { sessionId: sid('a'), fullscreen: true },
      attach: true,
      language
    })
    await flushPromises()
    return { ...result, terminal: xterm.instances[0]! }
  }

  // Texte je Art des Endes und Sprache: tests/unit/shared/terminal-notice.test.ts.
  it('schreibt den Hinweis in der Sprache der App ins Terminal', async () => {
    const { wrapper, api, terminal } = await mounted('en')
    api.emitFor('terminal.exit', 'a', { sessionId: sid('a'), exit: { ...exited, code: 1, beforeOutput: true } })
    expect(terminal.written[0]).toBe('The terminal could not be started (code 1).\r\n')
    wrapper.unmount()
  })

  it('schreibt zu einem gewöhnlichen Ende keinen Hinweis', async () => {
    const { wrapper, api, terminal } = await mounted('de')
    api.emitFor('terminal.exit', 'a', { sessionId: sid('a'), exit: exited })
    expect(terminal.written).toEqual([])
    wrapper.unmount()
  })
})

describe('TerminalPane: Abbau (terminal/28)', () => {
  it('meldet beim Abbau das Ende seines attach, nach /clear mit der neuen ID', async () => {
    const { wrapper, api } = mountWithApp(TerminalPane, {
      props: { sessionId: sid('a'), fullscreen: true },
      attach: true
    })
    await flushPromises()
    const store = useTerminalsStore()
    store.add(sid('a'))
    store.syncWithSessions([session({ id: 'b', replaces: ['a'], location: 'background' })])
    wrapper.unmount()
    expect(api.terminal.detach).toHaveBeenCalledExactlyOnceWith({
      sessionId: 'a',
      movedTo: 'b',
      connection: expect.any(String)
    })
  })

  it.each([false, true])('eine alte Antwort räumt nur ihren eigenen Aufbau auf (zugesagt: %s)', async (attached) => {
    let reply!: (result: AttachSessionResult) => void
    const pending = new Promise<AttachSessionResult>((resolve) => (reply = resolve))
    const api = createFakeApi()
    api.terminal.attach.mockReturnValueOnce(pending).mockResolvedValue({ ok: true, attached: true })
    const props = { sessionId: sid('a'), fullscreen: true }
    const original = mountWithApp(TerminalPane, { props, attach: true, api })
    const store = useTerminalsStore()
    store.add(props.sessionId)
    const done = vi.spyOn(store, 'attachDone')
    await vi.waitFor(() => expect(api.terminal.attach).toHaveBeenCalledOnce())
    const old = api.terminal.attach.mock.calls[0]![0].connection
    original.wrapper.unmount()
    const current = mountWithApp(TerminalPane, { props, attach: true, api, pinia: original.pinia })
    await vi.waitFor(() => expect(api.terminal.attach).toHaveBeenCalledTimes(2))
    expect(api.terminal.attach.mock.calls[1]![0].connection).not.toBe(old)
    done.mockClear()
    reply({ ok: true, attached })
    await flushPromises()

    expect(done).not.toHaveBeenCalled()
    expect(api.terminal.detach.mock.calls).toEqual(
      Array.from({ length: attached ? 2 : 1 }, () => [{ sessionId: props.sessionId, connection: old }])
    )
    current.wrapper.unmount()
  })
})

describe('TerminalPane: Anhängen scheitert (sessions/50)', () => {
  const message = 'Die Terminalverbindung ließ sich nicht vollständig trennen.'

  // Als Ergebnis (`{ ok: false, failure }`) prüft es tests/unit/renderer/src/composables/use-session-attach.node.test.ts.
  it('zeigt `busy` als abgelehnte Anfrage mit demselben Satz wie als Ergebnis', async () => {
    const api = createFakeApi()
    api.answer(terminal.attach, () => {
      throw new Failed('busy', message)
    })
    const { wrapper } = mountWithApp(TerminalPane, {
      props: { sessionId: sid('a'), fullscreen: true },
      attach: true,
      api
    })
    const written = xterm.instances.at(-1)!.written
    // Das Anhängen wartet auf Schrift und Layout (`calmLayout`), dann auf die Antwort.
    await vi.waitFor(() => expect(written.join('')).toContain(`Öffnen nicht möglich: ${message}`))
    wrapper.unmount()
  })
})

describe('TerminalPane: Dateipfade als Links (terminal/59)', () => {
  /** Ein Terminal der Session `a` in der Umgebung `C:\\umgebung` (Windows); `files` sind die vorhandenen Dateien. */
  async function mounted(fullscreen: boolean, files: string[] = ['src/foo.ts']) {
    const api = createFakeApi()
    api.answer(explorer.existingFiles, (entries) => entries.map((entry) => (files.includes(entry) ? entry : null)))
    const result = mountWithApp(TerminalPane, { props: { sessionId: sid('a'), fullscreen }, attach: true, api })
    useEnvironmentStore().environment = { name: 'umgebung', path: 'C:\\umgebung' }
    const showFile = vi.spyOn(useViewStore(), 'showFile').mockResolvedValue()
    const reveal = vi.spyOn(useExplorerStore(), 'reveal')
    await flushPromises()
    const terminal = xterm.instances.at(-1)!
    const linksAt = (y: number): Promise<ILink[] | undefined> =>
      new Promise((done) => terminal.linkProviders[0]!.provideLinks(y, done))
    return { ...result, terminal, showFile, reveal, linksAt }
  }

  const click = new MouseEvent('click')
  const range = { start: { x: 1, y: 1 }, end: { x: 1, y: 1 } }

  // Zeile und Spalte (`:42`, `:42-50`, `:42:7`): path-candidates.test.ts.
  it('öffnet Dateipfade im Feld wie Cmd+P, relative gegen den Arbeitsordner der Session, zeigt sie im Explorer und meldet den Anbieter beim Abbau ab', async () => {
    const { wrapper, terminal, showFile, reveal, linksAt } = await mounted(true, ['src/foo.ts', 'web/src/foo.ts'])
    useTerminalsStore().syncWithSessions([session({ id: 'a', cwd: 'C:\\umgebung\\web' })])
    terminal.lines = ['● Update(C:\\umgebung\\src\\foo.ts:12)', 'Read(src/foo.ts)']
    const [link] = (await linksAt(1)) ?? []
    expect(link?.text).toBe('C:\\umgebung\\src\\foo.ts:12')
    link!.activate(click, link!.text)
    await flushPromises()
    expect(showFile).toHaveBeenCalledExactlyOnceWith('src/foo.ts', { line: 12 })
    expect(reveal).toHaveBeenCalledExactlyOnceWith('src/foo.ts')
    const [relative] = (await linksAt(2)) ?? []
    relative!.activate(click, relative!.text)
    await flushPromises()
    expect(showFile).toHaveBeenLastCalledWith('web/src/foo.ts', undefined)
    expect(terminal.linkProviders).toHaveLength(1)
    wrapper.unmount()
    expect(terminal.linkProviders).toHaveLength(0)
  })

  it('macht in der Kachel keine Links und öffnet nichts', async () => {
    const { wrapper, api, terminal, showFile, linksAt } = await mounted(false)
    terminal.lines = ['src/foo.ts']
    expect(await linksAt(1)).toBeUndefined()
    await terminal.init.linkHandler!.activate(click, 'file:///C:/umgebung/src/foo.ts', range)
    await flushPromises()
    expect(api.explorer.existingFiles).not.toHaveBeenCalled()
    expect(showFile).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('öffnet einen OSC-8-Link mit file:// in der Umgebung in der App, eine andere Adresse nie im System', async () => {
    const { wrapper, api, terminal, showFile, reveal } = await mounted(true)
    const handler = terminal.init.linkHandler!
    expect(handler.allowNonHttpProtocols).toBe(true)
    handler.activate(click, 'file:///C:/umgebung/src/foo.ts', range)
    await flushPromises()
    expect(showFile).toHaveBeenCalledExactlyOnceWith('src/foo.ts', undefined)
    expect(reveal).toHaveBeenCalledExactlyOnceWith('src/foo.ts')
    // Außerhalb der Umgebung oder ohne Datei: openFileUri in file-links.test.ts.
    handler.activate(click, 'mailto:a@example.com', range)
    await flushPromises()
    expect(showFile).toHaveBeenCalledOnce()
    expect(api.app.openExternal).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('Web-Links: zeigt ihr Ziel als Tooltip, öffnet über app.openExternal und fragt bei abweichendem Text; ein Dateilink hat keinen Tooltip', async () => {
    const { wrapper, api, terminal } = await mounted(true)
    const handler = terminal.init.linkHandler!
    handler.hover!(new MouseEvent('mousemove'), 'file:///C:/umgebung/src/foo.ts', range)
    await flushPromises()
    expect(document.querySelector('.link-tip')).toBeNull()
    handler.hover!(new MouseEvent('mousemove'), 'https://example.com/hilfe', range)
    await flushPromises()
    expect(document.querySelector('.link-tip')?.textContent?.trim()).toBe('https://example.com/hilfe')
    handler.leave!(new MouseEvent('mouseleave'), 'https://example.com/hilfe', range)

    terminal.lines = ['example.com/hilfe und Dokumentation']
    handler.activate(click, 'https://example.com/hilfe', { start: { x: 1, y: 1 }, end: { x: 17, y: 1 } })
    expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: 'https://example.com/hilfe' })
    handler.activate(click, 'https://evil.example.net/x', { start: { x: 23, y: 1 }, end: { x: 35, y: 1 } })
    await flushPromises()
    expect(api.app.openExternal).toHaveBeenCalledOnce()
    expect(document.body.textContent).toContain('https://evil.example.net/x')
    wrapper.unmount()
  })
})
