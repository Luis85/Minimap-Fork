/**
 * Der Editor einer Datei der Vorschau als Ganzes: der Stand (`edit-model`), das
 * automatische Speichern (`auto-saver`) und was beide verbindet. Die Ansicht
 * ruft nur noch auf, was der Nutzer tut. Ohne Oberfläche, aber reaktiv über das Modell aus `use-edit-model.ts`.
 */
import { watch } from 'vue'
import type { FilePreview, FileSaveResult } from '../../../shared/explorer'
import { createEditModel } from './use-edit-model'
import { createAutoSaver } from '../preview/auto-saver'
import { failedSave } from '../preview/file-view'
import type { EditGuard, HeldDraft } from '../explorer/edit-guard'
import { createSaveOrders } from '../explorer/save-orders'

interface SaveRequest {
  path: string
  text: string
  expectedHash: string | null
  overwrite: boolean
}

interface EditorSessionOptions {
  path: string
  /** Der Name der Datei für die Rückfrage. */
  name: string
  save(request: SaveRequest): Promise<FileSaveResult>
  /** `holds`: Der Auftrag gilt noch, wenn die Frage an die Reihe kommt. */
  confirmOverwrite(holds: () => boolean): Promise<boolean>
  show(preview: FilePreview): void
  /** Der Schalter „Automatisch speichern“. */
  autoSave(): boolean
  /** Eine neue Datei aus „Hinzufügen“ (`use-edit-model.ts`). */
  newFile?: { startsEmpty(): boolean; found(): void }
}

export function createEditorSession(options: EditorSessionOptions) {
  const model = createEditModel({
    path: options.path,
    save: (path, text, expectedHash, overwrite) =>
      options.save({ path, text, expectedHash, overwrite }).catch(failedSave),
    confirmOverwrite: options.confirmOverwrite,
    show: options.show,
    ...(options.newFile && { newFile: options.newFile })
  })

  const orders = createSaveOrders({ text: () => model.draft.value, autoSave: options.autoSave })

  const autoSaver = createAutoSaver({
    enabled: options.autoSave,
    // Steht eine Entscheidung zur Änderung von außen aus, wartet das Speichern.
    ready: model.readyForAutoSave,
    save: () => orders.place('field', (holds) => model.save({ silent: true, holds }))
  })

  /** Die Ansicht ist weg; ihr Wächter kann noch gelten (`parked-drafts.ts`), von selbst sichert er nicht mehr. */
  let disposed = false
  /** Der verworfene Text einer Datei, die doch offen blieb (dateien/98): Von selbst sichert ihn erst die nächste Eingabe. */
  let discarded: string | undefined
  const isDiscarded = (): boolean => discarded === model.draft.value

  function schedule(): void {
    if (model.readyForAutoSave() && !isDiscarded()) autoSaver.touch()
    else autoSaver.cancel()
  }

  // Eine Speicherfrist kann während einer Rückfrage oder einer Lesesperre ablaufen.
  // Klärt ein Schreiben oder die nächste Meldung den Konflikt, zählt die offene Eingabe wieder.
  const stopWatching = watch(model.notice, (current, previous) => {
    if (previous && !current) schedule()
  })

  /** Cmd+S. Gespeichert wird sofort. */
  function saveNow(): Promise<boolean> {
    autoSaver.cancel()
    return orders.place('field', (holds) => model.save({ holds }))
  }

  /** Für die Wächter zählt erst, dass auch nichts Neueres offen ist (dateien/98): Der Nutzer kann weiterschreiben. */
  const allSaved = async (written: Promise<boolean>): Promise<boolean> => (await written) && !model.dirty.value

  const guard: EditGuard = {
    path: options.path,
    name: options.name,
    isDirty: () => model.dirty.value,
    version: () => model.base.value,
    // Auch beim Schließen sichert den verworfenen Text niemand still: Der Weg fragt nach ihm.
    canAutoSave: () => model.canAutoSave() && !isDiscarded(),
    save: () => {
      autoSaver.cancel()
      return allSaved(orders.place('leave', (holds) => model.save({ holds })))
    },
    autoSave: () => {
      autoSaver.cancel()
      return allSaved(orders.place('leaveSilent', (holds) => model.save({ silent: true, holds })))
    },
    withdraw(what) {
      orders.withdraw(what)
      if (what === 'all') discarded = model.draft.value
      // Die Datei bleibt offen: Für „Automatisch speichern“ zählt die offene Eingabe wieder.
      if (what === 'leave' && !disposed) schedule()
      else autoSaver.cancel()
    },
    snapshot() {
      const held = model.snapshot()
      if (held && isDiscarded()) held.discarded = true
      return held?.pending ? { ...held, pending: { ...held.pending, withdraw: orders.withdraw } } : held
    }
  }

  return {
    model,
    guard,
    saveNow,
    /** Nimmt den Entwurf eines anderen Feldes auf, samt dessen noch offenen Schreibaufträgen. */
    restore(held: HeldDraft): void {
      orders.follow(held.pending?.withdraw)
      model.restore(held)
      discarded = held.discarded && held.draft
    },
    /** Der Nutzer tippt: Der Text im Editor ist neu, die Frist beginnt. */
    input(text: string): void {
      discarded = undefined
      model.input(text)
      schedule()
    },
    /** „Neu laden“. */
    reloadFromDisk(): void {
      autoSaver.cancel()
      model.reload()
    },
    /** „Meine Fassung behalten“: Die Wahl ist getroffen, das automatische Speichern darf wieder. */
    keepMine(): void {
      discarded = undefined
      model.keep()
      schedule()
    },
    /** Wird der Schalter eingeschaltet, speichert es auch bestehende Änderungen. */
    autoSaveChanged(on: boolean): void {
      if (on) schedule()
      else autoSaver.cancel()
    },
    /** Beim Schließen der Ansicht. */
    dispose(): void {
      disposed = true
      stopWatching()
      autoSaver.cancel()
    }
  }
}
