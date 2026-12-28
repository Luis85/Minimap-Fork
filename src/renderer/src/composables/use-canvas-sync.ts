import type { ShallowRef } from 'vue'
import type { CanvasFilePreview } from '../../../shared/contract/canvas'
import type { PaneId } from '../../../shared/pane'
import { api } from '../app/api'
import { canvasSlots } from '../frame/pane-slots'
import { isOwnUpdate } from '../preview/file-view'
import { useCanvasDocumentsStore, type DetachedField } from '../stores/canvas-documents'
import { useLeaveGuardsStore } from '../stores/leave-guards'
import type { createCanvasDocument } from './use-canvas-document'
import type { useCanvasLeave } from './use-canvas-leave'
import { useDomEvent } from './use-dom-event'

type CanvasLeave = ReturnType<typeof useCanvasLeave>

interface CanvasSync {
  pane: PaneId
  path: string
  canvas: Pick<ReturnType<typeof createCanvasDocument>, 'receive'>
  files: ShallowRef<Record<string, CanvasFilePreview>>
  /** Meldet dem Hauptprozess die Dateien im Ausschnitt; `true` sofort. */
  sendWatched: (now: boolean) => void
  /** Ohne Übernahme durch den neuen Besitzer bleibt eine alte Rückfrage ohne Wirkung. */
  leave: Omit<CanvasLeave, 'takeDiscard'> & Partial<Pick<CanvasLeave, 'takeDiscard'>>
}

/** Hauptprozess und Wächter fürs Verlassen; ohne Angabe die App-API und der Store `leave-guards`. */
interface CanvasSyncServices {
  canvas: Pick<typeof api.canvas, 'onUpdate' | 'onFiles' | 'show'>
  guards: Pick<ReturnType<typeof useLeaveGuardsStore>, 'registerLeaveGuard' | 'unregisterLeaveGuard'> &
    Partial<Pick<ReturnType<typeof useLeaveGuardsStore>, 'heldFilePane'>>
}

/**
 * Die Verbindung einer Canvas zum Hauptprozess und zum Feld (infrastructure/24): `start` meldet den
 * Wächter für das Verlassen an, folgt Stand und Dateien dieser Canvas in diesem Feld, nimmt den
 * Slot und lässt die Datei beobachten. Vor dem Entladen des Fensters sichert sie, was geht.
 * `stop` beendet nur die eigene Beobachtung (`pane-slots.ts`). Ein abgehängtes Feld bleibt bis
 * zur Sicherung, zum Schließen oder bis zum Neuaufbau über denselben Wächter geschützt.
 */
export function useCanvasSync(
  { pane, path, canvas, files, sendWatched, leave }: CanvasSync,
  services: CanvasSyncServices = { canvas: api.canvas, guards: useLeaveGuardsStore() }
) {
  const { guards } = services
  const { take } = useCanvasDocumentsStore()
  const unsubscribe: (() => void)[] = []
  useDomEvent('window', 'beforeunload', leave.onUnload)

  const field: DetachedField = {
    held: (id) => guards.heldFilePane?.(id, path),
    register(id) {
      if (canvasSlots.current(id)) return false
      guards.registerLeaveGuard(id, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
      return true
    },
    unregister: (id) => guards.unregisterLeaveGuard(id, leave.confirmLeave)
  }

  const ownsSlot = () => canvasSlots.current(pane)?.owner === leave.confirmLeave

  function start(): void {
    take(pane)
    guards.registerLeaveGuard(pane, leave.confirmLeave, leave.hasUnsaved, leave.prepareLeave)
    canvasSlots.claim(pane, leave.confirmLeave, leave.takeDiscard)
    unsubscribe.push(
      services.canvas.onUpdate((update) => {
        // Kann noch zur vorigen Canvas gehören oder zu einem anderen Feld.
        if (ownsSlot() && isOwnUpdate(update, { pane, path })) canvas.receive(update.state)
      }),
      services.canvas.onFiles((update) => {
        if (!ownsSlot() || update.slot !== pane) return
        files.value = { ...files.value, ...update.files }
      })
    )
    services.canvas.show({ slot: pane, path })
    sendWatched(true)
  }

  function stop(): void {
    for (const off of unsubscribe.splice(0)) off()
    const owner = canvasSlots.release(pane, leave.confirmLeave)
    if (owner) services.canvas.show({ slot: pane })
    if (owner && field.held(pane) !== undefined) return leave.close(field)
    field.unregister(pane)
    leave.close()
  }

  return { start, stop }
}
