/**
 * Was sich Azure DevOps je Ordner auf diesem Rechner merkt: in den App-Daten der Erweiterung, nie im Repository. Unter
 * jedem Schlüssel steht ein Objekt mit den Ordnern. Lässt es sich nicht lesen, gilt nichts als gemerkt.
 */
import { asObject } from '../../shared/util/as-object'

/** Die Daten der Erweiterung (`api.data`): ein JSON-Objekt, das jedes Speichern ganz ersetzt. */
export interface ExtensionData {
  loadData(): Promise<{ readonly data: Readonly<Record<string, unknown>> } | { readonly reason: string }>
  saveData(data: Readonly<Record<string, unknown>>): Promise<{ readonly saved: true } | { readonly reason: string }>
}

export type FolderRecords = ReturnType<typeof createFolderRecords>

export function createFolderRecords(data: ExtensionData) {
  /** Eine Änderung nach der anderen: Jede liest und ersetzt das ganze Objekt. */
  let last: Promise<unknown> = Promise.resolve()

  async function read(): Promise<Readonly<Record<string, unknown>> | undefined> {
    const loaded = await data.loadData().catch(() => ({ reason: 'failed' }) as const)
    return 'reason' in loaded ? undefined : loaded.data
  }

  async function change(key: string, root: string, value: unknown): Promise<boolean> {
    const all = await read()
    // Nicht lesbar heißt nicht leer: Speichern löschte sonst, was andere Ordner sich gemerkt haben.
    if (!all) return false
    const { [root]: _, ...others } = asObject(all[key])
    const next = value === undefined ? others : { ...others, [root]: value }
    return 'saved' in (await data.saveData({ ...all, [key]: next }))
  }

  return {
    async of(key: string, root: string): Promise<unknown> {
      await last
      const folders = asObject((await read())?.[key])
      return Object.hasOwn(folders, root) ? folders[root] : undefined
    },
    /** `undefined` vergisst. `false`: nicht gespeichert. */
    set(key: string, root: string, value: unknown): Promise<boolean> {
      const saved = last.then(() => change(key, root, value)).catch(() => false)
      last = saved
      return saved
    }
  }
}
