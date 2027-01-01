import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { writePrivateFile } from '../private-file'
import { registration, type Registration } from './access'

interface Vault {
  encryptString(value: string): Buffer
  decryptString(data: Buffer): string
}

export function protectedStore(root: string, vault: Vault) {
  const file = join(root, 'registration.bin')
  async function existing(): Promise<Registration | undefined> {
    const data = await readFile(file).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return undefined
      throw error
    })
    return data ? v.parse(registration, JSON.parse(vault.decryptString(data))) : undefined
  }
  async function write(value: Registration) {
    const encrypted = vault.encryptString(JSON.stringify(value))
    const written = await writePrivateFile(file, encrypted)
    // Die Aufrufer in `access.ts` nehmen einen Fehler als gescheiterte Anmeldung.
    if ('reason' in written) throw new Error(written.reason)
  }
  return {
    write,
    /** Reine Leseprobe ohne Anlage, Erneuerung oder Anmeldung. */
    async matches(account: string, token: string) {
      if (!/^[a-f0-9]{64}$/.test(account)) return false
      const saved = await existing().catch(() => undefined)
      if (!saved?.grant) return false
      return saved.account === account && saved.grant.access === token && saved.grant.expires > Date.now()
    },
    async read(): Promise<Registration> {
      const current = await existing()
      if (current) return current
      const saved = { host: 'urn:uuid:' + randomUUID() }
      await write(saved)
      return saved
    }
  }
}
