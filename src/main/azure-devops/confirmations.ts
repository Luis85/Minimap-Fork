/**
 * Welche Verbindung der Nutzer je Ordner auf diesem Rechner bestätigt hat (azure-devops/02, ADR 0050). Sie liegt in
 * den App-Daten der Erweiterung, nie im Repository. Lässt sie sich nicht lesen, gilt nichts als bestätigt.
 */
import * as v from 'valibot'
import { azureConnectionSchema, type AzureConnection } from '../../shared/azure-devops/connection'
import { asObject } from '../../shared/util/as-object'

/** Die Daten der Erweiterung (`api.data`): ein JSON-Objekt, das jedes Speichern ganz ersetzt. */
export interface ConfirmationData {
  loadData(): Promise<{ readonly data: Readonly<Record<string, unknown>> } | { readonly reason: string }>
  saveData(data: Readonly<Record<string, unknown>>): Promise<{ readonly saved: true } | { readonly reason: string }>
}

export interface Confirmations {
  of(root: string): Promise<AzureConnection | undefined>
  /** `undefined` vergisst die Bestätigung. `false`: nicht gespeichert. */
  set(root: string, connection: AzureConnection | undefined): Promise<boolean>
}

export function createConfirmations(data: ConfirmationData): Confirmations {
  /** Eine Änderung nach der anderen: Jede liest und ersetzt das ganze Objekt. */
  let last: Promise<unknown> = Promise.resolve()

  async function read(): Promise<Record<string, unknown>> {
    const loaded = await data.loadData().catch(() => ({ reason: 'failed' }) as const)
    return 'reason' in loaded ? {} : asObject(loaded.data['connections'])
  }

  async function change(root: string, connection: AzureConnection | undefined): Promise<boolean> {
    const { [root]: _, ...others } = await read()
    const connections = connection ? { ...others, [root]: connection } : others
    return 'saved' in (await data.saveData({ connections }))
  }

  return {
    async of(root) {
      await last
      const connections = await read()
      if (!Object.hasOwn(connections, root)) return undefined
      const stored = v.safeParse(azureConnectionSchema, connections[root])
      return stored.success ? stored.output : undefined
    },
    set(root, connection) {
      const saved = last.then(() => change(root, connection)).catch(() => false)
      last = saved
      return saved
    }
  }
}
