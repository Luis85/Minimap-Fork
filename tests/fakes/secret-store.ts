/**
 * Der Port `SecretStore` im Speicher (app-rahmen/123), geprüft mit denselben Fällen wie der Adapter
 * (`tests/secret-store/conformance.ts`). `break` nimmt den Schlüsselbund weg oder lässt ihn scheitern; was darin liegt,
 * bleibt. `after` lässt vorher so viele Werte noch zu.
 */
import type { SecretStore } from '@src/main/ports/secret-store'
import type { SecretFailure } from '@src/shared/setting-definitions/secret'

export interface MemorySecretStore extends SecretStore {
  break(reason: SecretFailure | undefined, after?: number): void
  /** Alle Werte, die gerade darin liegen. */
  values(): string[]
}

export function memorySecretStore(): MemorySecretStore {
  const stored = new Map<string, string>()
  let failure: SecretFailure | undefined
  let allowed = 0

  return {
    async put(value) {
      if (failure && allowed-- <= 0) return { reason: failure }
      const ref = { secret: crypto.randomUUID() }
      stored.set(ref.secret, value)
      return { ref }
    },
    async read({ secret }) {
      const value = stored.get(secret)
      if (value === undefined) return { reason: 'missing' }
      return failure && allowed <= 0 ? { reason: failure } : { value }
    },
    has: ({ secret }) => stored.has(secret),
    remove({ secret }) {
      stored.delete(secret)
      return undefined
    },
    break(reason, after = 0) {
      failure = reason
      allowed = after
    },
    values: () => [...stored.values()]
  }
}
