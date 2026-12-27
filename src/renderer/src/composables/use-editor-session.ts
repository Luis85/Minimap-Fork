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
import type { EditGuard } from '../explorer/edit-guard'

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
  confirmOverwrite(): Promise<boolean>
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

  const autoSaver = createAutoSaver({
    enabled: options.autoSave,
    // Steht eine Entscheidung zur Änderung von außen aus, wartet das Speichern.
    ready: model.readyForAutoSave,
    save: () => model.save({ silent: true })
  })

  function schedule(): void {
    if (model.readyForAutoSave()) autoSaver.touch()
    else autoSaver.cancel()
  }

  // Eine Speicherfrist kann während einer Rückfrage oder einer Lesesperre ablaufen.
  // Klärt ein Schreiben oder die nächste Meldung den Konflikt, zählt die offene Eingabe wieder.
  const stopWatching = watch(model.notice, (current, previous) => {
    if (previous && !current) schedule()
  })

  /** Cmd+S, und beim Verlassen. Gespeichert wird sofort. */
  function saveNow(): Promise<boolean> {
    autoSaver.cancel()
    return model.save()
  }

  /** Für die Wächter zählt erst, dass auch nichts Neueres offen ist (dateien/98): Der Nutzer kann weiterschreiben. */
  const allSaved = async (written: Promise<boolean>): Promise<boolean> => (await written) && !model.dirty.value

  const guard: EditGuard = {
    path: options.path,
    name: options.name,
    isDirty: () => model.dirty.value,
    canAutoSave: model.canAutoSave,
    save: () => allSaved(saveNow()),
    autoSave: () => {
      autoSaver.cancel()
      return allSaved(model.save({ silent: true }))
    },
    snapshot: model.snapshot
  }

  return {
    model,
    guard,
    saveNow,
    /** Der Nutzer tippt: Der Text im Editor ist neu, die Frist beginnt. */
    input(text: string): void {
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
      stopWatching()
      autoSaver.cancel()
    }
  }
}
