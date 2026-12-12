import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import StudioPanel from '@src/renderer/src/components/studio/StudioPanel.vue'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import type { StudioSnapshot } from '@src/shared/studio/model'
import { session } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

const studioSnapshot: StudioSnapshot = {
  revision: 3,
  prototypes: [
    {
      kind: 'editable',
      file: '.minimap/studio/prototypes/pr-01m9k00000000000aa.json',
      version: 'v1',
      id: 'pr-01m9k00000000000aa',
      name: 'Kundenliste',
      createdAt: '2026-12-12T09:00:00.000Z',
      source: { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' },
      openNotes: 2,
      session: sid('s-1')
    },
    {
      kind: 'newer',
      file: '.minimap/studio/prototypes/pr-01m9k00000000000ab.json',
      version: 'v2',
      id: 'pr-01m9k00000000000ab',
      name: 'Zukunft',
      schemaVersion: 2,
      openNotes: 0
    }
  ],
  problems: [{ file: '.minimap/studio/prototypes/pr-kaputt.json', reason: 'invalid-format' }],
  unset: [{ path: '.scratch/kunden/prototype/karte/clickdummy.html', area: 'kunden', topic: 'karte' }]
}

async function panel(language: 'de' | 'en' = 'de') {
  const { wrapper, api } = mountWithApp(StudioPanel, { attach: true, language, api: { host: { id: 'win32' } } })
  mounted = wrapper
  useSessionsStore().sessions = [session({ id: 's-1', title: 'Kunden bauen', status: 'free' })]
  useStudioStore().snapshot = studioSnapshot
  await flushPromises()
  return { wrapper, api }
}

describe('Reiter „Studio“ (design-studio/08, Q17)', () => {
  it('zeigt Name, Quelle, Session mit Statuswort und offene Rückmeldungen', async () => {
    const { wrapper } = await panel()
    const rows = wrapper.findAll('[data-studio-prototype]')
    expect(rows[0]!.text()).toContain('Kundenliste')
    expect(rows[0]!.text()).toContain('http://localhost:5173/kunden')
    expect(rows[0]!.text()).toContain('Kunden bauen')
    expect(rows[0]!.text()).toContain(', frei')
    expect(rows[0]!.text()).toContain('2 offen')
    expect(rows[1]!.text()).toContain('Mit neuerer Version gespeichert')
    expect(rows[1]!.text()).toContain('ohne Session')
    expect(wrapper.text()).toContain('Nicht eingerichtet (1)')
    expect(wrapper.text()).toContain('kunden · karte')
    expect(wrapper.text()).toContain('Kein gültiges JSON')
  })

  it('spricht Englisch mit denselben Schlüsseln', async () => {
    const { wrapper } = await panel('en')
    expect(wrapper.text()).toContain('Prototypes')
    expect(wrapper.text()).toContain('2 open')
    expect(wrapper.text()).toContain('Not set up (1)')
  })

  it('wählt beim Klick einen Prototyp und legt einen Clickdummy erst beim Öffnen an', async () => {
    const { wrapper, api } = await panel()
    api.studio.create.mockResolvedValue({ ok: true })
    api.browser.restore.mockResolvedValue({ tabs: [], active: 0, draft: null })
    api.browser.openTab.mockResolvedValue({ documentEpoch: 1 })
    await wrapper.find('[data-studio-prototype]').trigger('click')
    expect(useStudioStore().selected).toBe('pr-01m9k00000000000aa')
    expect(api.studio.create).not.toHaveBeenCalled()
    await wrapper.find('[data-studio-unset]').trigger('click')
    await flushPromises()
    expect(api.studio.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'karte',
        source: { kind: 'file', path: '.scratch/kunden/prototype/karte/clickdummy.html' }
      })
    )
  })

  it('sperrt im Menü einer neueren Fassung Ändern und Entfernen', async () => {
    const { wrapper } = await panel()
    await wrapper.findAll('[data-studio-prototype]')[1]!.trigger('contextmenu')
    const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Öffnen',
      'Session zuordnen …',
      'Neue Session …',
      'Entfernen'
    ])
    expect(
      items.slice(1).every((item) => item.getAttribute('aria-disabled') === 'true' || item.hasAttribute('disabled'))
    ).toBe(true)
  })
})
