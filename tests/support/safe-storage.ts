/**
 * Nachbau von `safeStorage` je System (app-rahmen/123): verschlüsselt mit einem Schlüssel, der nur hier liegt, wie der
 * Schlüsselbund des Systems. `lose` nimmt ihn weg.
 */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

type Backend = 'basic_text' | 'gnome_libsecret' | 'kwallet6' | 'unknown'

export function scriptedSafeStorage(backend: Backend = 'gnome_libsecret') {
  const key = randomBytes(32)
  let isThere = true
  return {
    isAsyncEncryptionAvailable: async () => isThere,
    async encryptStringAsync(value: string) {
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      const text = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
      return Buffer.concat([iv, cipher.getAuthTag(), text])
    },
    async decryptStringAsync(sealed: Buffer) {
      const decipher = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12))
      decipher.setAuthTag(sealed.subarray(12, 28))
      const result = Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString('utf8')
      return { result, shouldReEncrypt: false }
    },
    getSelectedStorageBackend: () => backend,
    lose() {
      isThere = false
    }
  }
}
