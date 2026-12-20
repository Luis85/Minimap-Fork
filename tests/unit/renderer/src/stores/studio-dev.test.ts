/** Der Dev-Browser aus der Session im Fenster (agent-driven-interactions/61): Bitte des Hauptprozesses und Einstieg. */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useBrowserTabsStore } from '@src/renderer/src/stores/browser-tabs'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useStudioDevStore } from '@src/renderer/src/stores/studio-dev'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'

const prototypeId = 'pr-01m9fht620fjwa6c2v'
const source = { kind: 'file' as const, path: 'docs/a.html' }
const session = sid('aaaaaaaa-1111-4111-8111-111111111111')

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  api.browser.restore.mockResolvedValue({ tabs: [], active: 0, draft: null })
  api.browser.openTab.mockResolvedValue({ documentEpoch: 1 })
  setActivePinia(createPinia())
})

describe('Dev-Browser im Fenster (agent-driven-interactions/61)', () => {
  it('zeigt den Prototyp der Bindung und meldet shown; ein zweites Mal holt denselben Tab zurück', async () => {
    useStudioDevStore().follow()
    api.emit('studioDev.show', { view: 'dv-1', prototypeId, source })
    await flushPromises()
    expect(api.browser.openTab).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ source, prototypeId }))
    expect(api.studioDev.shown).toHaveBeenCalledWith({ view: 'dv-1', outcome: 'shown' })
    expect(useStudioStore().selected).toBe(prototypeId)
    api.emit('studioDev.show', { view: 'dv-1', prototypeId, source })
    await flushPromises()
    expect(useBrowserTabsStore().tabs).toHaveLength(1)
    expect(api.browser.openTab).toHaveBeenCalledOnce()
  })

  it('ein offener Entwurf im Studio bleibt: keine Rückfrage, kein Tab, Antwort draft-open', async () => {
    const tabs = useBrowserTabsStore()
    tabs.draft = { tab: { kind: 'file', path: 'x.html' } } as never
    const draft = useNativeChatStore().draftFor(session)
    draft.text = 'Mein Entwurf'
    draft.attachments = [new File(['a'], 'skizze.png')]
    useStudioDevStore().follow()
    api.emit('studioDev.show', { view: 'dv-1', prototypeId, source })
    await flushPromises()
    expect(api.browser.openTab).not.toHaveBeenCalled()
    expect(api.studioDev.shown).toHaveBeenCalledWith({ view: 'dv-1', outcome: 'draft-open' })
    // Der Composer der Session behält Text und Anhang.
    expect(useNativeChatStore().draftFor(session)).toMatchObject({ text: 'Mein Entwurf' })
    expect(
      useNativeChatStore()
        .draftFor(session)
        .attachments.map((file) => file.name)
    ).toEqual(['skizze.png'])
  })

  it('der Einstieg des Nutzers öffnet das Ziel aus dem Register oder nennt den Grund als Wort', async () => {
    api.studioDev.target.mockResolvedValueOnce({ prototypeId, source })
    expect(await useStudioDevStore().openFor(session)).toBeUndefined()
    await flushPromises()
    expect(api.studioDev.target).toHaveBeenCalledWith({ session })
    expect(useStudioStore().selected).toBe(prototypeId)

    api.studioDev.target.mockResolvedValueOnce({ reason: 'ambiguous-prototype' })
    expect(await useStudioDevStore().openFor(session)).toBe('ambiguous-prototype')
    expect(useNoticesStore().items.at(-1)).toMatchObject({
      text: 'Dev-Browser nicht geöffnet',
      detail: 'mehrere Prototypen, im Studio wählen'
    })
  })
})
