import { watch } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { canvasSlots } from '../frame/pane-slots'
import type { Release } from '../canvas/document-registry'
import { canLeave, flushWithRetries } from '../canvas/leave'
import type { GuardDecision } from '../frame/leaving'
import { useEditingStore } from '../stores/editing'
import type { createCanvasDocument } from './use-canvas-document'
import { m } from './use-i18n'
import type { TextEdit } from './use-text-edit'

interface CanvasLeave {
  /** Das Feld im Hauptbereich. Ein Board der Bibliothek hat keines. */
  pane?: PaneId | undefined
  path: string
  usable: () => boolean
  canvas: ReturnType<typeof createCanvasDocument>
  edit: TextEdit
  /** Gibt das gemeinsame Dokument frei (`stores/canvas-documents.ts`); abgebaut wird es erst mit der letzten Ansicht. */
  release: (how: Release) => void
}

/** Sichert Entwürfe beim Schließen und trennt beim Workspace-Wechsel Rückfrage und Wirkung. */
export function useCanvasLeave({ pane, path, usable, canvas, edit, release }: CanvasLeave) {
  const editing = useEditingStore()
  /** Was auf dem Bildschirm steht: Zeichnung und offenes Textfeld. */
  const standNow = () => [canvas.doc.value, edit.editing.value, edit.draft?.value] as const
  type Stand = ReturnType<typeof standNow>
  const isNow = (stand: Stand): boolean => standNow().every((part, at) => part === stand[at])
  /** Der verworfene Stand; wer danach weiterarbeitet, hat einen anderen, und der wird wieder geschrieben. */
  let discarded: Stand | undefined
  /** „Verwerfen“ auf die Rückfrage: Das letzte Schreiben beim Schließen bleibt, gehalten wird danach nichts. */
  let dropped: Stand | undefined
  // Die Beobachtung nach der Fensterantwort bleibt so an Zeichnung und Text gebunden, auch bei „Verwerfen“.
  const isDropped = () => dropped !== undefined && isNow(dropped)
  let offEnd = (): void => undefined
  function drop(): void {
    dropped = standNow()
    offEnd()
    // Bricht der Weg danach ab, etwa an einer anderen Datei, fragt die Canvas beim nächsten Mal wieder.
    offEnd = editing.onLeaveEnd(() => (dropped = undefined))
  }

  // Weiterarbeiten widerruft „Verwerfen“; bis dahin gilt es für alle, die auf demselben Weg noch fragen.
  watch([canvas.doc, edit.editing], () => (dropped = undefined), { flush: 'sync' })

  const hasUnsaved = (): boolean => !isDropped() && usable() && (canvas.dirty.value || edit.hasUnsaved())

  async function writeAll(): Promise<boolean> {
    edit.end()
    return flushWithRetries(
      () => canvas.flush(),
      (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    )
  }

  /** Eine Antwort aus der alten Ansicht gilt nur für dieselbe Datei ohne eigenen Text der neuen Ansicht. */
  function takeDiscard(source: object): boolean {
    if (canvas !== source || !usable() || edit.editing.value !== undefined || edit.hasUnsaved()) return false
    drop()
    return true
  }

  async function askDiscard(stand: Stand): Promise<boolean> {
    const text = m().files.editing
    const choice = await editing.ask({
      message: m().canvas.edit.discard,
      choices: [
        { id: 'discard', label: text.discard },
        { id: 'cancel', label: text.cancel }
      ],
      defaultId: 'cancel',
      cancelId: 'cancel'
    })
    if (choice !== 'discard' || !isNow(stand)) return false
    if (pane !== undefined) {
      const current = canvasSlots.current(pane)
      if (current?.owner !== confirmLeave) return !edit.hasUnsaved() && !!current?.info?.(canvas)
    }
    drop()
    return true
  }

  async function confirmLeave(): Promise<boolean> {
    if (isDropped() || !usable()) return true
    for (;;) {
      const writing = writeAll()
      const stand = standNow()
      if (!(await canLeave(await writing, edit.hasUnsaved(), () => askDiscard(stand)))) return false
      // Wer weiterzeichnet oder ein Textfeld öffnet, während geschrieben wird, bekommt auch das geschrieben.
      if (isDropped() || isNow(stand)) return true
    }
  }

  async function prepareLeave(): Promise<GuardDecision | undefined> {
    const choice = await editing.askUnsaved(path.slice(path.lastIndexOf('/') + 1))
    switch (choice) {
      case 'cancel':
        return undefined
      case 'save':
        return { save: async () => (await writeAll()) && !edit.hasUnsaved(), holds: () => !hasUnsaved() }
      case 'discard': {
        const stand = standNow()
        return { holds: () => isNow(stand), finish: () => void (discarded = stand) }
      }
    }
  }

  /** Vor dem Entladen kann das Fenster nicht auf den Schreibvorgang warten. */
  function onUnload(): void {
    edit.end()
    void canvas.flush()
  }

  /**
   * Verworfen oder geschrieben gibt die Ansicht das Dokument frei. Nur geänderte Stände, die nicht in die Datei
   * kamen und nicht verworfen sind, bleiben für die nächste Ansicht stehen; eine nie gelesene Canvas nie.
   */
  function close(): void {
    offEnd()
    // Verworfen, oder nie ein brauchbarer Stand: nichts zu schreiben.
    if ((discarded && isNow(discarded)) || !usable()) {
      release({ unsaved: true, discard: true })
      return
    }
    const done = (written: boolean) => release({ unsaved: !written && canvas.dirty.value, discard: isDropped() })
    void writeAll().then(done, () => done(false))
  }

  return { hasUnsaved, confirmLeave, takeDiscard, prepareLeave, onUnload, close }
}
