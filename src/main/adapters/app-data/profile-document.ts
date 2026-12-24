/** Eine Datei der App-Daten als `ProfileDocument`. */
import type { AppData, AppFile } from '../../ports/app-data'
import type { ProfileDocument } from '../../ports/profile-document'
import { usableContent, type StoredRead } from '../../ports/stored-content'

export const profileDocument = (data: Pick<AppData, 'read' | 'update'>, file: AppFile): ProfileDocument => ({
  read: () => data.read(file),
  update: (change) => data.update(file, change)
})

/**
 * Eine Datei, die `former` ablöst: Solange es sie nicht gibt, gilt der Inhalt der früheren; das erste Schreiben nimmt
 * ihn mit. Die frühere Datei bleibt, wie sie ist, und zählt danach nicht mehr. Ist sie nicht lesbar, scheitert das
 * erste Schreiben mit dem Grund, statt ihren Inhalt für immer zu verdecken; eine kaputte gilt als leer.
 */
export function succeedingDocument(
  data: Pick<AppData, 'read' | 'update'>,
  file: AppFile,
  former: AppFile
): ProfileDocument {
  const isMissing = (read: StoredRead) => read.ok && read.value === undefined
  return {
    read() {
      const own = data.read(file)
      return isMissing(own) ? data.read(former) : own
    },
    update(change) {
      const inherited = isMissing(data.read(file)) ? usableContent(data.read(former)) : { value: undefined }
      if (inherited.reason) return { ok: false, reason: inherited.reason }
      return data.update(file, (current) => change(current ?? inherited.value))
    }
  }
}
