/**
 * Konformitätssuite für den Port `SecretStore` (app-rahmen/123): was jeder Schlüsselbund zusagt, der Adapter über der
 * Verschlüsselung des Systems (`sealedSecretStore`) wie der Ersatz `memorySecretStore`. Eine Umsetzung bringt eine Fabrik
 * mit, die einen leeren Schlüsselbund öffnet und ihn wegnehmen kann.
 */
import { describe, expect, it } from 'vitest'
import type { SecretStore } from '../../src/main/ports/secret-store'
import type { SecretRef } from '../../src/shared/setting-definitions/secret'

interface OpenedStore {
  readonly store: SecretStore
  /** Ab jetzt hat das System keinen Schlüsselbund. */
  lose(): void
}

export async function putIn(store: SecretStore, value: string): Promise<SecretRef> {
  const put = await store.put(value)
  if ('reason' in put) throw new Error(put.reason)
  return put.ref
}

const unknown = { secret: '00000000-0000-4000-8000-000000000000' }

export function secretStoreConformance(name: string, open: () => OpenedStore) {
  describe(`SecretStore: ${name}`, () => {
    it('gibt je Wert einen eigenen Verweis und den Wert unverändert zurück', async () => {
      const { store } = open()
      const values = ['s3cret', 'Umlaut ä und\nZeile', '', 's3cret']
      const refs: SecretRef[] = []
      for (const value of values) refs.push(await putIn(store, value))
      expect(new Set(refs.map(({ secret }) => secret)).size).toBe(4)
      expect(await Promise.all(refs.map((ref) => store.read(ref)))).toEqual(values.map((value) => ({ value })))
      expect(refs.every((ref) => store.has(ref))).toBe(true)
    })

    it('kennt keinen fremden Verweis und entfernt nur den genannten', async () => {
      const { store } = open()
      const [kept, gone] = [await putIn(store, 'bleibt'), await putIn(store, 'geht')]
      expect(store.has(unknown)).toBe(false)
      expect(await store.read(unknown)).toEqual({ reason: 'missing' })
      expect(store.remove(unknown)).toBeUndefined()
      expect(store.remove(gone)).toBeUndefined()
      expect(store.has(gone)).toBe(false)
      expect(await store.read(gone)).toEqual({ reason: 'missing' })
      expect(await store.read(kept)).toEqual({ value: 'bleibt' })
    })

    it('antwortet ohne Schlüsselbund mit `unavailable`; entfernen geht weiter', async () => {
      const { store, lose } = open()
      const ref = await putIn(store, 's3cret')
      lose()
      expect(await store.put('neu')).toEqual({ reason: 'unavailable' })
      expect(await store.read(ref)).toEqual({ reason: 'unavailable' })
      expect(store.has(ref)).toBe(true)
      expect(store.remove(ref)).toBeUndefined()
      expect(store.has(ref)).toBe(false)
    })
  })
}
