/** Der Schlüsselbund hinter `SecretStore` (app-rahmen/123): je System dieselben Fälle, und nie Klartext im Profil. */
import { describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { sealedSecretStore } from '@src/main/adapters/app-data/secret-store'
import { electronWorkflowCipher } from '@src/main/adapters/electron/workflow-cipher'
import type { PlatformId } from '@src/main/ports/host-platform'
import { putIn, secretStoreConformance } from '@tests/secret-store/conformance'
import { profileFolder } from '@tests/support/profile-folder'
import { scriptedSafeStorage } from '@tests/support/safe-storage'

const VALUE = 'ganz-geheimer-wert-4711'

type Backend = Parameters<typeof scriptedSafeStorage>[0]

function setUp(system: PlatformId, { backend, files }: { backend?: Backend; files?: Record<string, string> } = {}) {
  const profile = profileFolder(files)
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const storage = scriptedSafeStorage(backend)
  const open = () => sealedSecretStore(createAppData(profile.file, log), electronWorkflowCipher(storage, system))
  return { profile, log, open, store: open(), lose: storage.lose }
}

// `getSelectedStorageBackend` gilt nur unter Linux; anderswo entscheidet das System allein.
for (const system of ['win32', 'darwin', 'linux'] as const)
  secretStoreConformance(`sealedSecretStore über safeStorage, ${system}`, () => setUp(system))

it('hält im Profil nur Verschlüsseltes, und ein neuer Start liest es wieder', async () => {
  const { profile, store, open, log } = setUp('darwin')
  const ref = await putIn(store, VALUE)
  expect(Object.keys(JSON.parse(profile.text('secrets.json')) as object)).toEqual(['version', ref.secret])
  expect(profile.allText()).not.toContain(VALUE)
  expect(profile.allText()).not.toContain(Buffer.from(VALUE).toString('base64'))
  expect(await open().read(ref)).toEqual({ value: VALUE })
  expect(JSON.stringify(Object.values(log).map(({ mock }) => mock.calls))).not.toContain(VALUE)
})

it.each(['basic_text', 'unknown'] as const)(
  'schreibt unter Linux ohne Anzeige nichts: %s ist kein Schlüsselbund',
  async (backend) => {
    const { profile, store } = setUp('linux', { backend })
    expect(await store.put(VALUE)).toEqual({ reason: 'unavailable' })
    expect(profile.allText()).toBe('')
  }
)

describe('Eine Datei, die sich nicht nehmen lässt', () => {
  it('bleibt in neuerer Fassung unverändert; Setzen und Entfernen nennen `failed`', async () => {
    const newer = '{"version":99,"a":"später"}'
    const { profile, store } = setUp('win32', { files: { 'secrets.json': newer } })
    const ref = { secret: crypto.randomUUID() }
    expect(await store.put(VALUE)).toEqual({ reason: 'failed' })
    expect(await store.read(ref)).toEqual({ reason: 'failed' })
    expect(store.has(ref)).toBe(false)
    expect(store.remove(ref)).toEqual({ reason: 'failed' })
    expect(profile.text('secrets.json')).toBe(newer)
  })

  it('bleibt kaputt als Sicherung liegen, und ein neuer Wert geht trotzdem', async () => {
    const { profile, store } = setUp('win32', { files: { 'secrets.json': '{"a": tru' } })
    expect(store.remove({ secret: crypto.randomUUID() })).toEqual({ reason: 'failed' })
    const ref = await putIn(store, VALUE)
    expect(await store.read(ref)).toEqual({ value: VALUE })
    expect(profile.allText()).toContain('{"a": tru')
  })
})
