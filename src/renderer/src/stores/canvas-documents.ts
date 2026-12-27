/**
 * Die offenen Canvas-Dokumente des Fensters (whiteboard-canvas/01): je Datei eines, gleich ob
 * die Explorer-Vorschau oder die Whiteboard-Bibliothek sie zeigt (`canvas/document-registry.ts`).
 * Geschrieben wird nach dem Bereich der Datei, nicht nach dem Einstieg: im Projekt über
 * `canvas.save` wie bisher, persönlich über `whiteboard-library.save`. Beide prüfen den gelesenen Stand.
 */
import { defineStore } from 'pinia'
import { api } from '../app/api'
import {
  createDocumentRegistry,
  documentKey,
  type CanvasSource,
  type Held,
  type Release
} from '../canvas/document-registry'
import { createCanvasDocument } from '../composables/use-canvas-document'
import { cancelableTimer } from '../util/timer'
import { useCanvasWrites } from './canvas-writes'
import { useEnvironmentStore } from './environment'

type CanvasDocument = ReturnType<typeof createCanvasDocument>

type Stop = (how?: Release) => void

interface Views {
  count: number
  stop?: Stop
  /** Beim gemeinsamen Abbau kann die erste Ansicht den bestätigten Konflikt schon entfernt haben. */
  dismissed: WeakSet<object>
  /** Für eine gemeinsame Rückfrage am Fenster gilt „Verwerfen“ demselben Stand in beiden Ansichten. */
  dropped: WeakMap<() => void, { doc: object; pending: object | undefined; conflict: object | undefined }>
}

export const useCanvasDocumentsStore = defineStore('canvas-documents', () => {
  const writes = useCanvasWrites()
  const environment = useEnvironmentStore()
  const registry = createDocumentRegistry<CanvasDocument>()

  // Auch eine Ansicht im Aufbau hält das Dokument schon. Nur der letzte Abbau muss den Fensterschutz übergeben.
  const views = new WeakMap<CanvasDocument, Views>()

  /** Der Wächter der letzten Ansicht bleibt bis zur Sicherung oder bis eine neue das Dokument übernimmt. */
  function show(canvas: CanvasDocument) {
    const owners: Views = views.get(canvas) ?? { count: 0, dropped: new WeakMap(), dismissed: new WeakSet() }
    views.set(canvas, owners)
    owners.count++
    owners.stop?.()
    const hide = (protect?: () => Stop) => {
      owners.count--
      if (owners.count || !protect) return
      const off = protect()
      const stop: Stop = (how) => {
        if (owners.stop !== stop) return
        delete owners.stop
        off(how)
      }
      owners.stop = stop
      return stop
    }
    return { hide, dropped: owners.dropped, dismissed: owners.dismissed }
  }

  function saveOf({ scope, path }: CanvasSource): Parameters<typeof createCanvasDocument>[0]['save'] {
    if (scope === 'project') return (text, baseHash, create) => writes.save({ path, baseHash, text, create })
    return (text, baseHash, create) => api.whiteboardLibrary.save({ scope, path, baseHash, text, create })
  }

  /** Das gemeinsame Dokument der Datei; die Ansicht gibt es beim Gehen mit `release` frei. */
  function acquire(source: CanvasSource): Held<CanvasDocument> {
    const key = documentKey(source, environment.environment?.path)
    return registry.acquire(key, () => createCanvasDocument({ save: saveOf(source), setTimer: cancelableTimer }))
  }

  /**
   * Schreibt einen offenen Entwurf der Datei, bevor jemand sie als Ganzes liest (whiteboards/07):
   * `true`, wenn nichts offen war oder er geschrieben ist; `false`, wenn er ungeschrieben bleibt.
   */
  async function settle(source: CanvasSource): Promise<boolean> {
    const open = registry.peek(documentKey(source, environment.environment?.path))
    if (!open) return true
    if (open.textDrafts.hasOpenText()) return false
    if (open.dirty.value && !(await open.flush())) return false
    if (open.dirty.value || open.textDrafts.pending.value.length || open.textDrafts.hasOpenText()) return false
    if (open.notice.value?.kind === 'overwritten') return false
    views.get(open)?.stop?.()
    return true
  }

  return { acquire, settle, show }
})
