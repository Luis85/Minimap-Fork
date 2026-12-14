import { xterm } from './terminal-pane.testutil'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import TerminalPane from '@src/renderer/src/components/terminal/TerminalPane.vue'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { sid } from '@tests/fakes/session-id'
import { mountWithApp } from '@tests/unit/mount'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

// Strg+V ohne Text, Bild oder Dateien in der Zwischenablage (T14), aus der E2E 12-f (technik/206).
it('zeigt bei Strg+V ohne Einfügbares „Nichts zum Einfügen“, schickt nichts und blendet es nach 3 s aus', async () => {
  const { wrapper, api } = mountWithApp(TerminalPane, {
    props: { sessionId: sid('a'), fullscreen: true },
    api: {
      host: { id: 'win32' },
      terminal: { attach: () => Promise.resolve({ ok: true, attached: true }) }
    },
    attach: true
  })
  try {
    await useTerminalsStore().open(sid('a'))
    await flushPromises()
    const terminal = xterm.instances[0]!
    api.clipboard.readPaste.mockResolvedValueOnce({ kind: 'nothing' })
    terminal.keyHandler!(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true }))
    await flushPromises()

    const notice = wrapper.find('[role="status"].paste-notice')
    expect(notice.text()).toBe('Nichts zum Einfügen: In der Zwischenablage liegen weder Text noch Bild noch Dateien.')
    expect(terminal.pasted).toEqual([])
    expect(api.terminal.write).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(3_000)
    expect(wrapper.find('.paste-notice').exists()).toBe(false)
  } finally {
    wrapper.unmount()
  }
})
