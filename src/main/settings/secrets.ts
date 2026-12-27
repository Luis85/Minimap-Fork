/** Die Art `secret` in der Einstellungsschicht (app-rahmen/123): was in der Datei steht und was davon herausgeht. */
import * as v from 'valibot'
import type { SettingReading, StoredSetting } from '../../shared/setting-definitions/read'
import { secretRefSchema, type SecretReading, type SecretRef } from '../../shared/setting-definitions/secret'
import type { Logger } from '../ports/logger'
import type { SecretStore } from '../ports/secret-store'

/** Gilt, solange niemand einen Schlüsselbund übergibt: Es lässt sich kein Geheimnis setzen. */
export const noSecretStore: SecretStore = {
  put: async () => ({ reason: 'unavailable' }),
  read: async () => ({ reason: 'unavailable' }),
  has: () => false,
  remove: () => undefined
}

/**
 * Entfernt Werte, auf die kein Verweis mehr zeigt. Scheitert es, etwa weil die Datei gesperrt ist, steht es im Protokoll,
 * und der nächste Aufruf versucht es noch einmal, auch ohne eigenen Verweis: Aus der Datei kennt ihn dann niemand mehr.
 */
export function createSecretRemover(store: SecretStore, log: Pick<Logger, 'error'>) {
  const left = new Map<string, SecretRef>()
  return (...refs: readonly SecretRef[]): void => {
    for (const ref of refs) left.set(ref.secret, ref)
    for (const [id, ref] of left) {
      const failed = store.remove(ref)
      if (failed) {
        // Die übrigen träfen auf dasselbe Hindernis und warteten jedes Mal neu darauf.
        log.error('secrets.remove', failed.reason)
        return
      }
      left.delete(id)
    }
  }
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
