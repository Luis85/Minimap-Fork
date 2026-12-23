import { mkdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { AccountFolders } from '../../ports/account-folders'
import { resolvedThroughLinks } from './real-folder'

const isMissing = (error: unknown) =>
  error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR')

export const nodeAccountFolders: AccountFolders = {
  home: () => homedir(),
  real: resolvedThroughLinks,
  async kind(path) {
    try {
      return (await stat(path)).isDirectory() ? 'folder' : 'other'
    } catch (error) {
      return isMissing(error) ? 'missing' : 'failed'
    }
  },
  async create(path) {
    try {
      // Die CLI legt hier später ihre Anmeldung ab: nur für den Nutzer selbst (unter Windows ohne Wirkung).
      await mkdir(path, { mode: 0o700 })
      return { created: true }
    } catch {
      return { reason: 'failed' }
    }
  }
}
