/** Abschnitt *Client-Tokens* (agenten-zugriff/15, Q3): Liste, Anlegen auf Klick, Token einmal, Widerrufen mit Rückfrage. */
import { flushPromises } from '@vue/test-utils'
import { getActivePinia } from 'pinia'
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { clientIdSchema } from '@src/shared/agent-api/caller'
import { clientTokens, type ClientTokenRow } from '@src/shared/contract/client-tokens'
import ClientTokenSettings from '@src/renderer/src/components/agent-access/ClientTokenSettings.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'

const TOKEN = `mmc_Zq7w${'y'.repeat(39)}`
const rowOf = (id: string, name: string): ClientTokenRow => ({
  clientId: v.parse(clientIdSchema, id),
  name,
  hint: `mmc_${id.slice(-4)}…`,
  createdAt: Date.now() - 60_000
})

function mounted(rows: ClientTokenRow[] = [], attach = false) {
  const api = createFakeApi({ clipboard: { writeText: vi.fn(() => Promise.resolve({ ok: true })) } })
  let list = [...rows]
  api.answer(clientTokens.list, () => list)
  const create = vi.fn(({ name }: { name: string }) => {
    const entry = rowOf('client-9', name.trim())
    list = [...list, entry]
    return { token: TOKEN, entry }
  })
  api.answer(clientTokens.create, create)
  const revoke = vi.fn(({ clientId }: { clientId: string }) => {
    list = list.filter((row) => row.clientId !== clientId)
    return { ok: true as const }
  })
  api.answer(clientTokens.revoke, revoke)
  const { wrapper } = mountWithApp(ClientTokenSettings, { api, attach })
  return { api, wrapper, create, revoke }
}

describe('Abschnitt Client-Tokens', () => {
  it('listet je Client Name, gekürztes Token und wann angelegt; ohne Clients ein ruhiges Wort', async () => {
    const { wrapper } = mounted([rowOf('client-1', 'Codex'), rowOf('client-2', 'Codex')])
    await flushPromises()
    const rows = wrapper.findAll('[data-client]')
    expect(rows.map((row) => row.get('.client-name').text())).toEqual(['Codex', 'Codex'])
    expect(rows[0]!.get('.hint').text()).toBe('mmc_nt-1…')
    expect(rows[0]!.text()).toContain('angelegt')
    wrapper.unmount()
    const empty = mounted()
    await flushPromises()
    expect(empty.wrapper.text()).toContain('Keine Clients')
    empty.wrapper.unmount()
  })

  it('legt erst auf „Anlegen“ an, zeigt das Token einmal gekürzt, kopiert es ganz, und nach „Fertig“ steht es nirgends', async () => {
    const { api, wrapper, create } = mounted()
    await flushPromises()
    expect(create).not.toHaveBeenCalled()
    await wrapper.get('[data-new-client]').trigger('click')
    const submit = wrapper.get('button[type="submit"]')
    expect(submit.attributes('disabled')).toBeDefined()
    await wrapper.get('input[name="client-name"]').setValue('Codex')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(create).toHaveBeenCalledExactlyOnceWith({ name: 'Codex' })
    const shown = wrapper.get('[data-created]')
    expect(shown.text()).toContain('Nur jetzt sichtbar')
    expect(shown.text()).toContain('mmc_Zq7w…')
    expect(shown.text()).toContain('MINIMAP_CLIENT_TOKEN')
    expect(shown.get('.snippet').text()).toContain('"X-Minimap-Client": "${MINIMAP_CLIENT_TOKEN}"')
    expect(wrapper.html()).not.toContain(TOKEN)
    await shown.get('[data-copy="token"]').trigger('click')
    await flushPromises()
    expect(api.clipboard.writeText).toHaveBeenCalledWith(TOKEN)
    expect(shown.get('[data-copy="token"]').text()).toBe('Kopiert')
    await shown.get('[data-copy="entry"]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.clipboard.writeText).mock.calls[1]![0]).not.toContain(TOKEN)
    await shown.get('[data-done]').trigger('click')
    expect(wrapper.find('[data-created]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain(TOKEN)
    expect(JSON.stringify(getActivePinia()!.state.value)).not.toContain(TOKEN)
    expect(wrapper.findAll('[data-client]')).toHaveLength(1)
    wrapper.unmount()
  })

  it('widerruft erst nach der Rückfrage; „Abbrechen“ lässt das Token', async () => {
    const { wrapper, revoke } = mounted([rowOf('client-1', 'Codex')])
    await flushPromises()
    const dialogs = useDialogsStore()
    await wrapper.get('[data-client] button').trigger('click')
    expect(dialogs.question).toMatchObject({ title: 'Token von „Codex“ widerrufen?', destructive: true })
    dialogs.answer(false)
    await flushPromises()
    expect(revoke).not.toHaveBeenCalled()
    await wrapper.get('[data-client] button').trigger('click')
    dialogs.answer(true)
    await flushPromises()
    expect(revoke).toHaveBeenCalledExactlyOnceWith({ clientId: 'client-1' })
    expect(wrapper.find('[data-client]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ein Scheitern beim Anlegen steht als Wort da, ohne Token', async () => {
    const { api, wrapper } = mounted()
    api.answer(clientTokens.create, () => ({ reason: 'write-failed' as const }))
    await flushPromises()
    await wrapper.get('[data-new-client]').trigger('click')
    await wrapper.get('input[name="client-name"]').setValue('Codex')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('.failure').text()).toBe('Nicht gespeichert')
    expect(wrapper.find('[data-created]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('übernimmt die Liste, wenn ein anderes Fenster ein Token anlegt oder widerruft (client-tokens.changed)', async () => {
    const { api, wrapper } = mounted([rowOf('client-1', 'Codex')])
    await flushPromises()
    api.emit('clientTokens.changed', [rowOf('client-1', 'Codex'), rowOf('client-2', 'Gemini')])
    await flushPromises()
    expect(wrapper.findAll('.client-name').map((name) => name.text())).toEqual(['Codex', 'Gemini'])
    wrapper.unmount()
  })

  it('der Fokus folgt: ins Feld des Namens, auf „Kopieren“ des Tokens, nach „Fertig“ zurück auf „Neuer Client“', async () => {
    const { wrapper } = mounted([], true)
    await flushPromises()
    await wrapper.get('[data-new-client]').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('input[name="client-name"]').element)
    await wrapper.get('input[name="client-name"]').setValue('Codex Desktop')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-copy="token"]').element)
    await wrapper.get('[data-done]').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-new-client]').element)
    wrapper.unmount()
  })

  it('nach dem Widerrufen geht der Fokus auf den nächsten Client, ohne Clients auf „Neuer Client“', async () => {
    const { wrapper } = mounted([rowOf('client-1', 'Codex'), rowOf('client-2', 'Gemini')], true)
    await flushPromises()
    const dialogs = useDialogsStore()
    await wrapper.get('[data-client="client-1"] button').trigger('click')
    dialogs.answer(true)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-client="client-2"] button').element)
    await wrapper.get('[data-client="client-2"] button').trigger('click')
    dialogs.answer(true)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-new-client]').element)
    wrapper.unmount()
  })
})

describe('„Nur jetzt sichtbar“ nach einem Widerruf (REL-149)', () => {
  /** Zwei ältere Clients, dazu ein eben angelegter mit seinem Token; der Fokus liegt auf „Kopieren“. */
  async function created() {
    const older = [rowOf('client-1', 'Codex'), rowOf('client-2', 'Gemini')]
    const at = mounted(older, true)
    await flushPromises()
    await at.wrapper.get('[data-new-client]').trigger('click')
    await at.wrapper.get('input[name="client-name"]').setValue('Zed')
    await at.wrapper.get('form').trigger('submit')
    await flushPromises()
    return { ...at, older, shown: () => at.wrapper.find('[data-created]').exists() }
  }
  const revokeHere = async (wrapper: Awaited<ReturnType<typeof created>>['wrapper'], id: string) => {
    await wrapper.get(`[data-client="${id}"] button`).trigger('click')
    useDialogsStore().answer(true)
    await flushPromises()
  }

  it('schließt beim Widerruf genau dieses Tokens, nicht bei dem eines anderen', async () => {
    const { wrapper, shown } = await created()
    await revokeHere(wrapper, 'client-1')
    expect(shown()).toBe(true)
    await revokeHere(wrapper, 'client-9')
    expect(shown()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[data-client="client-2"] button').element)
    wrapper.unmount()
  })

  it('schließt auch, wenn das Schreiben des Widerrufs scheitert: Das Token gilt nicht mehr', async () => {
    const { api, wrapper, older, shown } = await created()
    api.answer(clientTokens.revoke, () => {
      api.answer(clientTokens.list, () => older)
      return { reason: 'write-failed' as const }
    })
    await revokeHere(wrapper, 'client-9')
    expect(shown()).toBe(false)
    expect(wrapper.get('.failure').text()).toBe('Nicht gespeichert')
    expect(document.activeElement).toBe(wrapper.get('[data-client="client-2"] button').element)
    wrapper.unmount()
  })

  it('schließt, wenn ein anderes Fenster oder die CLI widerruft; der Fokus geht auf „Neuer Client“', async () => {
    const { api, wrapper, older, shown } = await created()
    api.emit('clientTokens.changed', [older[1]!, rowOf('client-9', 'Zed')])
    await flushPromises()
    expect(shown()).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('[data-copy="token"]').element)
    api.emit('clientTokens.changed', [older[1]!])
    await flushPromises()
    expect(shown()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[data-new-client]').element)
    wrapper.unmount()
  })

  it('geht die Zeile mit dem Fokus durch ein anderes Fenster weg, bekommt ihn die nächste', async () => {
    const { api, wrapper, older } = await created()
    ;(wrapper.get('[data-client="client-1"] button').element as HTMLElement).focus()
    api.emit('clientTokens.changed', [older[1]!, rowOf('client-9', 'Zed')])
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-client="client-2"] button').element)
    wrapper.unmount()
  })

  it('widerruft jemand den Client während der Rückfrage, geht der Fokus auch nach „Abbrechen“ nicht ins Leere', async () => {
    const { api, wrapper, older } = await created()
    await wrapper.get('[data-client="client-9"] button').trigger('click')
    api.emit('clientTokens.changed', older)
    await flushPromises()
    ;(document.activeElement as HTMLElement).blur()
    useDialogsStore().answer(false)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('[data-new-client]').element)
    wrapper.unmount()
  })
})
