/**
 * Die Vertrauensfrage im Fenster (erweiterungen/11, Q7): Beim Öffnen eines Ordners mit Erweiterungen, denen nicht
 * vertraut wird, fragt das Fenster einmal; nach „Nicht starten“ nicht wieder für denselben Inhalt, nach einer Änderung
 * schon. „Vertrauen und starten“ vertraut genau den Hashes, nach denen gefragt wurde. Zurücknehmen lädt das Fenster neu
 * (erweiterungen/96): Bis dahin zeigt die Liste, was läuft.
 */
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { onWindowNotice } from '@src/renderer/src/frame/window-notices'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
import { useWhiteboardSavesStore } from '@src/renderer/src/stores/whiteboard-saves'
import { useUserExtensionsStore } from '@src/renderer/src/stores/user-extensions'
import { useExtensionTrustStore } from '@src/renderer/src/stores/extension-trust'
import { fakeApi } from '../../../api-module'

const manifest = (id: string) => ({
  id,
  name: id,
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  messages: { en: {} }
})

const hashA = 'a'.repeat(64)
const hashB = 'b'.repeat(64)
type State = { kind: 'ready' } | { kind: 'untrusted'; change?: 'new' | 'changed' }
type Listed = { id: string; state: State; hash: string }
let listed: Listed[]
let api: ReturnType<typeof fakeApi>
/** Die Hinweise, die das Fenster zeigt. */
let notices: string[]
let unsubscribe: () => void

const folder = (id: string, hash: string, state: State = { kind: 'untrusted' }): Listed => ({ id, state, hash })

beforeEach(() => {
  notices = []
  unsubscribe = onWindowNotice(({ message }) => notices.push(message))
  setActivePinia(createPinia())
  api = fakeApi()
  listed = [folder('team', hashA), folder('linter', hashB)]
  api.answer(contract.userExtensions.list, () =>
    listed.map((one) => ({ place: 'folder' as const, manifest: manifest(one.id), ...one }))
  )
  api.answer(contract.userExtensions.trust, () => ({ saved: true }))
  api.answer(contract.userExtensions.revokeTrust, () => ({ saved: true }))
  api.answer(contract.userExtensions.justRevoked, () => false)
})

afterEach(() => unsubscribe())

describe('useExtensionTrustStore (erweiterungen/11)', () => {
  it('fragt beim Öffnen nach allen, denen nicht vertraut wird, ohne Marke beim ersten Mal', async () => {
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    expect(trust.asking).toBe(true)
    expect(trust.waiting('de').map(({ id, change }) => ({ id, change }))).toEqual([
      { id: 'team', change: undefined },
      { id: 'linter', change: undefined }
    ])
  })

  it('ohne Erweiterungen, die warten, fragt es nicht', async () => {
    listed = [folder('team', hashA, { kind: 'ready' })]
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    expect(trust.asking).toBe(false)
  })

  it('„Vertrauen und starten“ vertraut genau den gefragten Hashes und liest die Liste neu', async () => {
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    listed = [folder('team', hashA, { kind: 'ready' }), folder('linter', hashB, { kind: 'ready' })]
    await trust.answer(true)
    expect(api.userExtensions.trust).toHaveBeenCalledWith({ hashes: { team: hashA, linter: hashB } })
    expect(trust.asking).toBe(false)
    expect(trust.waiting('de')).toEqual([])
  })

  it('„Nicht starten“: kein Vertrauen, beim nächsten Öffnen nicht wieder; nach einer Änderung schon, mit Marke', async () => {
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    await trust.answer(false)
    expect(api.userExtensions.trust).not.toHaveBeenCalled()
    expect(trust.asking).toBe(false)
    await trust.openFolder()
    expect(trust.asking).toBe(false)
    listed = [folder('team', hashB, { kind: 'untrusted', change: 'changed' }), folder('linter', hashB)]
    await trust.openFolder()
    expect(trust.asking).toBe(true)
    expect(trust.waiting('de').find(({ id }) => id === 'team')?.change).toBe('changed')
  })

  it('der Knopf „Vertrauen…“ fragt auch nach einem Nein', async () => {
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    await trust.answer(false)
    trust.ask()
    expect(trust.asking).toBe(true)
  })

  /** Vertraut und offen; danach liest der Hauptprozess schon „nicht vertraut“. */
  async function revoked() {
    listed = [folder('team', hashA, { kind: 'ready' })]
    const trust = useExtensionTrustStore()
    await trust.openFolder()
    listed = [folder('team', hashA)]
    await trust.revoke()
    expect(api.userExtensions.revokeTrust).toHaveBeenCalledOnce()
    return { trust, states: () => useUserExtensionsStore().list.map(({ state }) => state.kind) }
  }

  it('Zurücknehmen: „nicht vertraut“ erst im neu geladenen Fenster, das nicht gleich wieder fragt (erweiterungen/96, E297)', async () => {
    const { trust, states } = await revoked()
    // Bis das Fenster neu lädt, läuft geladener Code noch: Die Liste behauptet nichts anderes.
    expect(states()).toEqual(['ready'])
    expect(trust.asking).toBe(false)
    expect(notices).toEqual([])
    setActivePinia(createPinia())
    api.answer(contract.userExtensions.justRevoked, () => true)
    const reloaded = useExtensionTrustStore()
    await reloaded.openFolder()
    expect(reloaded.waiting('de').map(({ id }) => id)).toEqual(['team'])
    expect(reloaded.asking).toBe(false)
    // „Vertrauen…“ fragt weiter, geänderter Inhalt auch.
    reloaded.ask()
    expect(reloaded.asking).toBe(true)
    await reloaded.answer(false)
    api.answer(contract.userExtensions.justRevoked, () => false)
    listed = [folder('team', hashB, { kind: 'untrusted', change: 'changed' })]
    await reloaded.openFolder()
    expect(reloaded.asking).toBe(true)
  })

  it('beim nächsten Öffnen des Ordners fragt es wieder; ohne Auskunft auch (E297)', async () => {
    listed = [folder('team', hashA)]
    const opened = useExtensionTrustStore()
    await opened.openFolder()
    expect(opened.asking).toBe(true)
    setActivePinia(createPinia())
    api.answer(contract.userExtensions.justRevoked, () => {
      throw new Error('keine Antwort')
    })
    const unsure = useExtensionTrustStore()
    await unsure.openFolder()
    expect(unsure.asking).toBe(true)
  })

  it('„Abbrechen“ bei Ungespeichertem: weiter vertraut, ohne Hinweis (erweiterungen/96)', async () => {
    api.answer(contract.userExtensions.revokeTrust, () => ({ reason: 'canceled' }))
    const { states } = await revoked()
    expect(states()).toEqual(['ready'])
    expect(notices).toEqual([])
  })

  it('ungespeicherte Zeichnung auf einer Seite: „Abbrechen“ erreicht den Hauptprozess nicht (erweiterungen/96)', async () => {
    useWhiteboardSavesStore()
    useWhiteboardStore().draw('grid', { strokes: [], notes: [{ id: 'n1', x: 1, y: 1, text: 'Hier' }] })
    const revoking = useExtensionTrustStore().revoke()
    await vi.waitFor(() => expect(useEditingStore().asking).toBeDefined())
    useEditingStore().asking?.resolve('cancel')
    await revoking
    expect(api.userExtensions.revokeTrust).not.toHaveBeenCalled()
  })

  it('lässt sich der Entzug nicht speichern, sagt es ein Hinweis; weiter vertraut (erweiterungen/96)', async () => {
    api.answer(contract.userExtensions.revokeTrust, () => ({ reason: 'failed' }))
    const { states } = await revoked()
    expect(states()).toEqual(['ready'])
    expect(notices).toEqual(['Vertrauen ließ sich nicht zurücknehmen. Die Erweiterungen laufen weiter.'])
  })
})
