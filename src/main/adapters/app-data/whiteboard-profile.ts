/** Index und Ansichten der Whiteboard-Bibliothek als JSON-Dateien im Profil (whiteboards/06). */
import { asObject } from '../../../shared/util/as-object'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import type { WhiteboardDocument, WhiteboardProfile } from '../../ports/whiteboard-profile'

function document(data: AppData, file: AppFile): WhiteboardDocument {
  return {
    name: file,
    read() {
      try {
        return data.read(file)
      } catch {
        return undefined
      }
    },
    change(apply) {
      const checked = data.readChecked(file)
      if (!checked.ok) return { reason: checked.reason === 'io' ? 'failed' : 'read-only' }
      try {
        data.update(file, (current) => apply(asObject(current)))
      } catch {
        return { reason: 'failed' }
      }
      return { ok: true }
    }
  }
}

export const jsonWhiteboards = (data: AppData): WhiteboardProfile => ({
  index: document(data, APP_FILES.whiteboardsPersonal),
  views: document(data, APP_FILES.whiteboardViews)
})
