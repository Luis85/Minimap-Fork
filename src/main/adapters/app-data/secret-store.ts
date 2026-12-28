/**
 * Der Schlüsselbund hinter `SecretStore` (app-rahmen/123). Den Schlüssel hält das System (`WorkflowCipher`, in der App
 * `safeStorage`: Schlüsselbund unter macOS, DPAPI unter Windows, Secret Service unter Linux); die damit verschlüsselten
 * Werte liegen in `secrets.json` im Profil, je Verweis einer. Im Klartext steht dort nie etwas: Ohne Schlüsselbund lehnt
 * die Verschlüsselung ab, bevor geschrieben wird.
 *
 * Kennt Electron nicht: Ein Kern unter Node bringt nur eine andere Verschlüsselung mit.
 */
import { randomUUID } from 'node:crypto'
import type { SecretRef } from '../../../shared/setting-definitions/secret'
import { asObject } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { SecretStore } from '../../ports/secret-store'
import { contentOf, writeFailure } from '../../ports/stored-content'
import type { WorkflowCipher } from '../../ports/workflow-cipher'

export function sealedSecretStore(data: Pick<AppData, 'read' | 'update'>, cipher: WorkflowCipher): SecretStore {
  const file = APP_FILES.secrets

  function sealedAt({ secret }: SecretRef, stored = contentOf(data.read(file)) ?? {}): string | undefined {
    const sealed = Object.hasOwn(stored, secret) ? stored[secret] : undefined
    return typeof sealed === 'string' ? sealed : undefined
  }

  return {
    async put(value) {
      const sealed = await cipher.seal(value)
      if ('reason' in sealed) return sealed
      const ref = { secret: randomUUID() }
      const change = (current: unknown) => ({ ...asObject(current), [ref.secret]: sealed.value })
      return writeFailure(data.update(file, change, { onCorrupt: 'copy' })) ? { reason: 'failed' } : { ref }
    },

    async read(ref) {
      const stored = data.read(file)
      if (!stored.ok) return { reason: 'failed' }
      const sealed = sealedAt(ref, stored.value ?? {})
      return sealed === undefined ? { reason: 'missing' } : cipher.open(sealed)
    },

    has: (ref) => sealedAt(ref) !== undefined,

    remove(ref) {
      const written = data.update(
        file,
        (current) => {
          const { [ref.secret]: removed, ...rest } = asObject(current)
          return removed === undefined ? undefined : rest
        },
        { onCorrupt: 'preserve' }
      )
      return writeFailure(written) && { reason: 'failed' }
    }
  }
}
