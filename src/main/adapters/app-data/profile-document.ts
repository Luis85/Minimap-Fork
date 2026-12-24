/** Eine Datei der App-Daten als `ProfileDocument`. */
import type { AppData, AppFile } from '../../ports/app-data'
import type { ProfileDocument } from '../../ports/profile-document'

export const profileDocument = (data: Pick<AppData, 'read' | 'update'>, file: AppFile): ProfileDocument => ({
  read: () => data.read(file),
  update: (change) => data.update(file, change)
})

/**
 * Eine Datei, die `former` ablöst: Solange es sie nicht gibt, gilt der Inhalt der früheren; das erste Schreiben nimmt
 * ihn mit. Die frühere Datei bleibt, wie sie ist, und zählt danach nicht mehr.
 */
export function succeedingDocument(
  data: Pick<AppData, 'read' | 'update' | 'inspect'>,
  file: AppFile,
  former: AppFile
): ProfileDocument {
  const missing = () => data.inspect(file).kind === 'missing'
  return {
    read: () => data.read(missing() ? former : file),
    update(change) {
      const inherited = missing() ? data.read(former) : undefined
      data.update(file, (current) => change(current ?? inherited))
    }
  }
}
