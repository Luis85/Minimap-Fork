/** Welche Verbindung der Nutzer je Ordner auf diesem Rechner bestätigt hat (azure-devops/02, ADR 0050). */
import * as v from 'valibot'
import { azureConnectionSchema, type AzureConnection } from '../../shared/azure-devops/connection'
import type { FolderRecords } from './folder-records'

const KEY = 'connections'

export interface Confirmations {
  of(root: string): Promise<AzureConnection | undefined>
  /** `undefined` vergisst die Bestätigung. `false`: nicht gespeichert. */
  set(root: string, connection: AzureConnection | undefined): Promise<boolean>
}

export function createConfirmations(records: FolderRecords): Confirmations {
  return {
    async of(root) {
      const stored = v.safeParse(azureConnectionSchema, await records.of(KEY, root))
      return stored.success ? stored.output : undefined
    },
    set: (root, connection) => records.set(KEY, root, connection)
  }
}
