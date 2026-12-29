/** Vom Stand des Hauptprozesses bis zu den Aktionen in den Update-Details (updates/05). */
import { flushPromises } from '@vue/test-utils'
import { effectScope, nextTick } from 'vue'
import { onTestFinished, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import TitleBarShell from '@src/renderer/src/components/frame/TitleBarShell.vue'
import MessageMarkdown from '@src/renderer/src/components/preview/MessageMarkdown.vue'
import { messageMarkdownKey } from '@src/renderer/src/composables/use-message-markdown'
import ModalDialog from '@src/renderer/src/components/ui/ModalDialog.vue'
import UpdateEntry from '@src/renderer/src/components/frame/UpdateEntry.vue'
import { useUpdatesStore } from '@src/renderer/src/stores/updates'
import type { UpdateRelease, UpdateState } from '@src/shared/updates/types'

const release: UpdateRelease = {
  version: '0.2.0',
  date: '2026-12-15T12:00:00Z',
  url: 'https://github.com/MichaelKayos/Minimap/releases/tag/v0.2.0',
  notes: '**Neu** mit [Anleitung](https://example.org/hilfe)\n\n<script>unerwünscht</script>',
  mode: 'download'
}
const ready: UpdateState = { status: 'ready', release }
const notice: UpdateState = { status: 'notice', release: { ...release, mode: 'notice' } }

function mountEntry(
  initial: UpdateState,
  host: 'win32' | 'darwin' | 'linux' = 'win32',
  language: 'de' | 'en' = 'de',
  provide: Record<symbol, unknown> = { [messageMarkdownKey as symbol]: MessageMarkdown }
) {
  const { wrapper, api } = mountWithApp(UpdateEntry, {
    attach: true,
    stubs: { teleport: false },
    api: { host: { id: host } },
    language,
    provide
  })
  api.updates.state.mockResolvedValue(initial)
  api.updates.check.mockResolvedValue({ status: 'idle', checked: true })
  api.updates.restart.mockResolvedValue('accepted')
  const store = useUpdatesStore()
  const scope = effectScope()
  scope.run(() => store.follow())
  onTestFinished(() => {
    scope.stop()
    wrapper.unmount()
  })
  async function details() {
    await wrapper.get('button.update-entry').trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
    return wrapper.getComponent(ModalDialog)
  }
  return { wrapper, api, details, scope, store }
}

describe('Update-Eintrag im Kopf', () => {
  it('bleibt beim Prüfen, Laden und nach einem automatischen Fehler still', async () => {
    const { wrapper, api } = mountEntry({ status: 'off' })
    await flushPromises()
    expect(wrapper.find('button.update-entry').exists()).toBe(false)
    const hidden: UpdateState[] = [
      { status: 'idle', checked: false },
      { status: 'checking' },
      { status: 'idle', checked: true },
      { status: 'available', release },
      { status: 'downloading', release },
      { status: 'failed', reason: 'offline', manual: false }
    ]
    for (const state of hidden) {
      api.emit('updates.changed', state)
      await nextTick()
      expect(wrapper.find('button.update-entry, dialog').exists(), state.status).toBe(false)
    }
    expect(api.updates.check).not.toHaveBeenCalled()
    expect(api.updates.restart).not.toHaveBeenCalled()
  })

  it('behält das neuere Ereignis trotz später Startantwort und meldet sich wieder ab', async () => {
    const { wrapper, api, scope, store } = mountEntry({ status: 'off' })
    scope.run(() => store.follow())
    api.emit('updates.changed', ready)
    await flushPromises()
    expect(api.updates.state).toHaveBeenCalledOnce()
    expect(wrapper.get('button.update-entry').text()).toBe('Update bereit · 0.2.0')
    expect(api.listeners('updates.changed')).toBe(1)
    scope.stop()
    expect(api.listeners('updates.changed')).toBe(0)
  })

  it('zeigt bereinigtes Markdown und das Datum, öffnet Links extern und startet nur auf Wunsch neu', async () => {
    const { wrapper, api, details } = mountEntry(ready)
    await flushPromises()
    expect(wrapper.get('button.update-entry').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    const dialog = await details()
    expect(dialog.get('h1').text()).toContain(release.version)
    expect(dialog.get('time').attributes('datetime')).toBe(release.date)
    expect(dialog.get('time').text()).toContain('2026')
    expect(dialog.get('article.markdown-view strong').text()).toBe('Neu')
    expect(dialog.find('script').exists()).toBe(false)
    await dialog.get('article a').trigger('click')
    expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: 'https://example.org/hilfe' })
    await dialog.get(`a[href="${release.url}"]`).trigger('click')
    expect(api.app.openExternal).toHaveBeenLastCalledWith({ url: release.url })
    expect(api.updates.restart).not.toHaveBeenCalled()
    const restart = dialog.get('button.primary')
    expect(restart.text()).toBe('Neu starten und aktualisieren')
    await restart.trigger('click')
    await flushPromises()
    expect(api.updates.restart).toHaveBeenCalledOnce()
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
  })

  it('zeigt die Hinweise als reinen Text, wenn niemand eine Anzeige für Markdown einsetzt', async () => {
    const { details } = mountEntry(ready, 'win32', 'de', {})
    await flushPromises()
    const dialog = await details()
    expect(dialog.get('.update-notes').text()).toBe(release.notes)
    expect(dialog.find('article, script').exists()).toBe(false)
  })

  it.each(['darwin', 'linux'] as const)('bietet bei einem Hinweis auf %s nur den Download an', async (host) => {
    const english = host === 'darwin'
    const { wrapper, api, details } = mountEntry(notice, host, english ? 'en' : 'de')
    await flushPromises()
    expect(wrapper.get('button.update-entry').text()).toBe(
      english ? 'Update available · 0.2.0' : 'Update verfügbar · 0.2.0'
    )
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    const dialog = await details()
    expect(dialog.find('button.primary').exists()).toBe(false)
    const link = dialog.get(`a[href="${release.url}"]`)
    expect(link.text()).toBe(english ? 'Download on GitHub' : 'Auf GitHub herunterladen')
    await link.trigger('click')
    expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: release.url })
    await dialog.trigger('cancel')
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    expect(api.updates.restart).not.toHaveBeenCalled()
  })

  it('erklärt den Fehler nach einer Prüfung von Hand und erlaubt einen neuen Versuch', async () => {
    const { wrapper, api, details } = mountEntry({ status: 'failed', manual: true, reason: 'incomplete' })
    await flushPromises()
    expect(wrapper.get('button.update-entry').text()).toBe('Update gescheitert')
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    const dialog = await details()
    expect(dialog.get('h1').text()).toContain('Download unvollständig')
    const retry = dialog.get('button.primary')
    expect(retry.text()).toBe('Erneut versuchen')
    await retry.trigger('click')
    expect(api.updates.check).toHaveBeenCalledOnce()
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
  })

  it('bietet bei einem ungeprüften Paket nur die Prüfung an und öffnet die Details nach einem Wechsel nicht von selbst', async () => {
    const { wrapper, api, details } = mountEntry({ status: 'cached', reason: 'offline' })
    await flushPromises()
    const dialog = await details()
    expect(dialog.get('h1').text()).toContain('Keine Internetverbindung')
    expect(dialog.get('button.primary').text()).toBe('Nach Updates suchen …')
    api.emit('updates.changed', { status: 'checking' })
    await nextTick()
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    api.emit('updates.changed', ready)
    await flushPromises()
    expect(wrapper.get('button.update-entry').text()).toBe('Update bereit · 0.2.0')
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
    expect(api.updates.restart).not.toHaveBeenCalled()
  })
})

it('erklärt die verschobene Installation, wenn Windows keine Prozessliste liefert', async () => {
  const { details } = mountEntry({ status: 'ready', release, deferred: 'unknown' })
  await flushPromises()
  const dialog = await details()
  expect(dialog.get('h1').text()).toBe('Update bereit · 0.2.0')
  expect(dialog.text()).toContain('laufenden Programme')
})

it('liest die Prozesslage für den Dialog neu, ohne das Paket erneut zu laden', async () => {
  const { details, api } = mountEntry({ status: 'ready', release, deferred: 'busy' })
  await flushPromises()
  api.updates.state.mockResolvedValue(ready)
  const dialog = await details()
  expect(api.updates.state).toHaveBeenCalledTimes(2)
  expect(dialog.text()).not.toContain('liefen noch')
  expect(api.updates.check).not.toHaveBeenCalled()
})

it('behält die Details bis zur Antwort sichtbar und sperrt weitere Neustarts im ganzen Fenster', async () => {
  const { wrapper, api, details, store } = mountEntry(ready)
  await flushPromises()
  const dialog = await details()
  const restart = dialog.get('button.primary')
  let finish!: () => void
  api.updates.restart.mockReturnValueOnce(
    new Promise<'accepted'>((resolve) => {
      finish = () => resolve('accepted')
    })
  )
  await restart.trigger('click')
  expect(wrapper.findComponent(ModalDialog).exists()).toBe(true)
  expect(restart.attributes('disabled')).toBeDefined()
  expect(restart.attributes('aria-busy')).toBe('true')
  expect(restart.text()).toBe('Neustart wird vorbereitet …')
  expect(dialog.get('[role=status]').text()).toContain('Minimap prüft')
  expect(dialog.get('button.quiet').attributes('disabled')).toBeDefined()
  await dialog.trigger('cancel')
  expect(wrapper.findComponent(ModalDialog).exists()).toBe(true)
  void store.restart()
  expect(api.updates.restart).toHaveBeenCalledOnce()
  finish()
  await flushPromises()
  expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
})

it('erlaubt nach einer abgelehnten IPC-Anfrage einen weiteren Neustart und zeigt nur den übersetzten Grund', async () => {
  const { wrapper, api, details } = mountEntry(ready, 'win32', 'en')
  await flushPromises()
  api.updates.restart.mockRejectedValueOnce(new Error('interner Fehler'))
  const dialog = await details()
  await dialog.get('button.primary').trigger('click')
  await flushPromises()
  expect(dialog.get('[role=alert]').text()).toBe('Could not request a restart.')
  const retry = dialog.get('button.primary')
  expect(retry.attributes('disabled')).toBeUndefined()
  await retry.trigger('click')
  await flushPromises()
  expect(api.updates.restart).toHaveBeenCalledTimes(2)
  expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
})

it('gibt den Fokus beim Schließen an den Update-Knopf zurück', async () => {
  const { wrapper, details } = mountEntry(notice)
  await flushPromises()
  const entry = wrapper.get('button.update-entry').element as HTMLButtonElement
  entry.focus()
  const dialog = await details()
  expect(wrapper.getComponent(ModalDialog).props('returnFocus')).toBe(true)
  const close = dialog.get('button.quiet')
  ;(close.element as HTMLButtonElement).focus()
  await close.trigger('click')
  await nextTick()
  expect(document.activeElement).toBe(entry)
})

it('zeigt den Eintrag schon in der Titelzeile der Startseite und setzt beim erneuten Prüfen den Fokus in die Suche', async () => {
  const { wrapper, api } = mountWithApp(TitleBarShell, { attach: true })
  onTestFinished(() => wrapper.unmount())
  const store = useUpdatesStore()
  expect(wrapper.find('.update-entry').exists()).toBe(false)
  store.state = { status: 'failed', manual: true, reason: 'offline' }
  await nextTick()
  await vi.dynamicImportSettled()
  const entry = wrapper.get('header.title-bar button.update-entry')
  expect(entry.text()).toBe('Update gescheitert')
  ;(entry.element as HTMLButtonElement).focus()
  await entry.trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  api.updates.check.mockImplementationOnce(async () => {
    store.state = { status: 'checking' }
    return { status: 'idle' as const, checked: true }
  })
  const retry = wrapper.get('dialog button.primary')
  ;(retry.element as HTMLButtonElement).focus()
  await retry.trigger('click')
  await flushPromises()
  expect(wrapper.find('.update-entry').exists()).toBe(false)
  expect(document.activeElement).toBe(wrapper.get('button.app-search-toggle').element)
})

it.each([
  ['de', 'asking', 'Minimap wird gerade beendet. Brich das Beenden ab und versuche es dann erneut.'],
  ['en', 'quitting', 'Minimap is quitting.'],
  ['de', 'pending', 'Ein Neustart wurde bereits angefordert. Versuche es später erneut.'],
  ['en', 'pending', 'A restart was already requested. Try again later.']
] as const)(
  'behält bei blockiertem Neustart die Details mit Hinweis offen (%s, %s)',
  async (language, result, text) => {
    const { wrapper, api, details } = mountEntry(ready, 'win32', language)
    await flushPromises()
    api.updates.restart.mockResolvedValueOnce(result)
    const dialog = await details()
    await dialog.get('button.primary').trigger('click')
    await flushPromises()
    expect(dialog.get('[role=status]').text()).toBe(text)
    await dialog.get('button.primary').trigger('click')
    await flushPromises()
    expect(wrapper.findComponent(ModalDialog).exists()).toBe(false)
  }
)

it('behält die Details nach Abbruch der Prozesswarnung ohne Fehlermeldung offen', async () => {
  const { wrapper, api, details } = mountEntry(ready)
  await flushPromises()
  api.updates.restart.mockResolvedValueOnce('cancelled')
  const dialog = await details()
  await dialog.get('button.primary').trigger('click')
  await flushPromises()
  expect(wrapper.findComponent(ModalDialog).exists()).toBe(true)
  expect(dialog.find('[role=alert], [role=status]').exists()).toBe(false)
})
