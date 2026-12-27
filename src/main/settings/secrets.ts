/** Die Art `secret` in der Einstellungsschicht (app-rahmen/123): was in der Datei steht und was davon herausgeht. */
import * as v from 'valibot'
import type { SettingReading, StoredSetting } from '../../shared/setting-definitions/read'
import { secretRefSchema, type SecretReading, type SecretRef } from '../../shared/setting-definitions/secret'
import type { SecretStore } from '../ports/secret-store'

/** Gilt, solange niemand einen Schlüsselbund übergibt: Es lässt sich kein Geheimnis setzen. */
export const noSecretStore: SecretStore = {
  put: async () => ({ reason: 'unavailable' }),
  read: async () => ({ reason: 'unavailable' }),
  has: () => false,
  remove: () => undefined
}

/**
 * Der Verweis aus der Datei als `value`, `null` ohne einen. `null` steht dort auch, wenn der Nutzer das Geheimnis
 * entfernt hat. Alles andere, auch ein von Hand eingetragener Klartext, ist ungültig und geht nie heraus.
 */
export function storedSecret(stored: StoredSetting): SettingReading<SecretRef | null> {
  if (stored === 'missing') return { value: null, source: 'default' }
  const read = v.safeParse(v.nullable(secretRefSchema), stored === 'unreadable' ? undefined : stored.value)
  return read.success ? { value: read.output, source: 'stored' } : { value: null, source: 'default', invalid: true }
}

/** Was jede Tür erfährt: nie der Wert, auch nicht der Verweis. */
export function secretReading(
  { value: ref, invalid }: SettingReading<SecretRef | null>,
  store: SecretStore
): SecretReading {
  if (ref && store.has(ref)) return { secret: 'set' }
  return { secret: 'unset', ...((ref !== null || invalid) && { invalid: true as const }) }
}
