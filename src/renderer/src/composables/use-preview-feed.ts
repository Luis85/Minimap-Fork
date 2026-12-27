import { computed, nextTick, shallowRef, watch } from 'vue'
import type { FilePreview } from '../../../shared/explorer'
import type { MinimapApi } from '../../../shared/contract'
import type { PaneId } from '../../../shared/pane'
import { toLf } from '../../../shared/text-shape'
import { clampSelection, isOwnUpdate } from '../preview/file-view'
import type { ParkedDraft } from '../explorer/parked-drafts'
import type { useEditingStore } from '../stores/editing'
import type { ComparisonBase } from './use-comparison-base'
import { createEditorSession } from './use-editor-session'

/** Was die Vorschau einer Datei liest, schreibt und anmeldet; die Komponente reicht Store, Slots und API herein. */
export interface PreviewFeedServices {
  /** Speichern, Rückfrage, „Automatisch speichern“ und die Wächter der Felder (`useEditingStore`). */
  edits: Pick<
    ReturnType<typeof useEditingStore>,
    | 'savePreview'
    | 'askOverwrite'
    | 'autoSave'
    | 'register'
    | 'unregister'
    | 'park'
    | 'takeParked'
    | 'adoptParked'
    | 'isNewFile'
    | 'forgetNewFile'
  >
  /** Der Slot der Vorschau im Feld; `release` sagt, ob er noch diesem Wächter gehörte (`pane-slots.ts`). */
  slots: { claim: (pane: PaneId, owner: object) => void; release: (pane: PaneId, owner: object) => boolean }
  /** Bittet den Hauptprozess um die Datei im Feld (`show`) und hört auf jeden neuen Stand (`onUpdate`). */
  preview: Pick<MinimapApi['preview'], 'show' | 'onUpdate'>
  /** Folgt Cmd+S (`followCommands`). */
  followSave: (save: () => void) => () => void
  /** Ein neuer Stand nimmt den Hinweis zum Öffnen im Standardprogramm weg. */
  clearFailure: () => void
}

interface PreviewFeedInputs {
  path: string
  pane: PaneId
  /** Der Name der Datei für die Rückfrage. */
  name: string
  isMarkdown: boolean
  /** Das Textfeld des Editors und was gerade den Fokus hat (`document.activeElement`). */
  area: () => HTMLTextAreaElement | null | undefined
  focused: () => unknown
  /** Ob Cmd+S jetzt speichert: aktives Feld, bearbeitbar, keine offene Rückfrage. */
  canSave: () => boolean
  /**
   * Ob ein Tab des Fensters die Datei noch hält: Beim Abbau steht ihr Tab dann nur hinten, oder sie zieht in ein Feld
   * eines neuen Tabs um (app-rahmen/94), das ihren Entwurf aufnimmt.
   */
  held: () => boolean
}

/** Die erste Fassung einer Markdown-Datei für den Vergleich: nur ganzer, bearbeitbarer Text. */
function comparisonBaseOf(path: string, update: FilePreview): ComparisonBase | undefined {
  if (update.kind !== 'text' || update.truncated || update.markdownMode) return undefined
  return { path, revision: update.hash, text: toLf(update.text) }
}

/** Lädt der Editor nach, rückt die Schreibmarke so wenig wie möglich; ohne Fokus bleibt alles, wie es ist. */
function keepCaret(area: () => HTMLTextAreaElement | null | undefined, focused: () => unknown): () => void {
  const field = area()
  if (!field || focused() !== field) return () => undefined
  const caret = { start: field.selectionStart, end: field.selectionEnd }
  return () =>
    void nextTick(() => {
      const now = area()
      const { start, end } = clampSelection(caret, now?.value.length ?? 0)
      now?.setSelectionRange(start, end)
    })
}

/**
 * Die Datei einer Vorschau und ihr Stand (infrastructure/24): Der Hauptprozess meldet jeden neuen Stand
 * (`received`), der Editor (`createEditorSession`) entscheidet, was er übernimmt. Die erste
 * Fassung einer Markdown-Datei bleibt für den Vergleich (`firstVersion`). Lädt der Editor nach,
 * rückt die Schreibmarke so wenig wie möglich. `start` meldet die Vorschau an, `stop` vor der nächsten Vorschau ab,
 * sonst beendete diese deren Beobachtung.
 */
export function usePreviewFeed(inputs: PreviewFeedInputs, services: PreviewFeedServices) {
  const { edits, slots } = services
  const preview = shallowRef<FilePreview>()
  const firstVersion = shallowRef<ComparisonBase>()
  const session = createEditorSession({
    path: inputs.path,
    name: inputs.name,
    save: (request) => edits.savePreview(request),
    confirmOverwrite: () => edits.askOverwrite(inputs.name),
    show(shown) {
      preview.value = shown
      services.clearFailure()
    },
    autoSave: () => edits.autoSave,
    // Neue Dateien aus „Hinzufügen“: Fehlt die Datei, beginnt ein leerer Editor.
    newFile: { startsEmpty: () => edits.isNewFile(inputs.path), found: () => edits.forgetNewFile(inputs.path) }
  })
  const { model, guard } = session
  const cleanups: (() => void)[] = []
  /** Die lokale Sicherung des aufgenommenen Entwurfs ist geschrieben (`use-markdown-draft.ts` liest erst danach). */
  let settle: (done: Promise<void>) => void = () => undefined
  const settled = new Promise<void>((resolve) => (settle = resolve))

  // Wird es eingeschaltet, während es Änderungen gibt, speichert es auch diese.
  watch(
    () => edits.autoSave,
    (on) => session.autoSaveChanged(on)
  )

  let reading: 'requested' | 'edited' | undefined
  function checkDisk(): void {
    reading = 'requested'
    reload()
  }

  function received(update: FilePreview): void {
    const blocked = model.notice.value
    const edited = reading === 'edited'
    reading = undefined
    // Das Nachlesen kann vor einer weiteren Eingabe begonnen haben. Eine ältere Meldung darf
    // diese Eingabe nicht als schon gesichert bestätigen, auch wenn der Text zufällig passt.
    if (edited && model.dirty.value && update.kind === 'text' && toLf(update.text) === model.draft.value) {
      checkDisk()
      return
    }
    if (inputs.isMarkdown) firstVersion.value ??= comparisonBaseOf(inputs.path, update)
    const restoreCaret = keepCaret(inputs.area, inputs.focused)
    model.accept(update)
    // Die Frist kann während eines Konflikts oder einer anschließenden Lesesperre abgelaufen sein.
    // Erst ein bestätigter Stand ohne offenen Hinweis gibt die Automatik wieder frei.
    if (blocked && !model.notice.value && model.dirty.value) session.autoSaveChanged(edits.autoSave)
    // Auch wenn der Editor den Stand nicht übernimmt: Bis hier war nichts zu sehen.
    if (!preview.value) preview.value = update
    services.clearFailure()
    restoreCaret()
  }

  /** Der Wechsel hat die Frist der alten Ansicht beendet. Bei der Rückkehr beginnt sie für offene Änderungen neu. */
  function resume(draft: ParkedDraft): void {
    model.restore(draft)
    session.autoSaveChanged(edits.autoSave)
    settle(draft.settled)
  }

  /** Ein Entwurf derselben Datei, deren altes Feld erst jetzt abhängt: Nur ein unverändertes Feld nimmt ihn auf. */
  function adopted(draft: ParkedDraft): void {
    if (!model.dirty.value) resume(draft)
  }

  function start(): void {
    // Kam der Tab des Feldes zurück (Entscheidung 21), steht der Entwurf wieder da, still und unverändert. Erst beim
    // Einhängen, nicht beim Aufbau: Das alte Feld hängt in derselben Runde womöglich erst nach dem Aufbau dieses ab
    // (app-rahmen/100), und die Darstellung des Markdown folgt nur einer Änderung des Textes.
    const parked = edits.takeParked(inputs.path)
    if (parked) resume(parked)
    else settle(Promise.resolve())
    edits.register(inputs.pane, guard)
    cleanups.push(
      edits.adoptParked(inputs.path, adopted),
      // Auch eine Eingabe mit anschließender Rücknahme ist neuer als die angeforderte Lesung.
      watch(
        model.draft,
        () => {
          if (reading) reading = 'edited'
        },
        { flush: 'sync' }
      ),
      watch(model.saving, (saving) => {
        if (!saving && model.needsRead()) checkDisk()
      }),
      services.preview.onUpdate((update) => {
        // Kann noch zur vorigen Datei gehören oder zu einem anderen Feld.
        if (isOwnUpdate(update, { pane: inputs.pane, path: inputs.path })) received(update.preview)
      }),
      // Nur das aktive Feld reagiert auf Cmd+S.
      services.followSave(() => {
        if (inputs.canSave()) void session.saveNow()
      })
    )
    slots.claim(inputs.pane, guard)
    services.preview.show({ slot: inputs.pane, path: inputs.path })
  }

  function stop(): void {
    edits.forgetNewFile(inputs.path)
    cleanups.splice(0).forEach((cleanup) => cleanup())
    session.dispose()
    // Geht nur der Tab nach hinten, bleibt ein Entwurf mit seinem Wächter (`parked-drafts.ts`); sonst meldet er sich ab.
    if (!edits.park(inputs.pane, guard, inputs.held)) edits.unregister(inputs.pane, guard)
    // Hat eine neue Ansicht desselben Feldes den Slot schon genommen, bleibt ihr Wächter (`pane-slots.ts`).
    if (slots.release(inputs.pane, guard)) services.preview.show({ slot: inputs.pane })
  }

  /**
   * „Neu laden“ im Menü der Kopfzeile: Der Hauptprozess liest die Datei sofort neu und meldet sie
   * wie jede Änderung (`received`). Ungespeicherte Änderungen bleiben; weicht die Datei ab, fragt
   * die Leiste wie bei einer Änderung von außen.
   */
  function reload(): void {
    services.preview.show({ slot: inputs.pane, path: inputs.path })
  }

  /** Der Stand auf der Platte, gegen den „Änderungen“ vergleicht; offen, solange eine Frage aussteht oder gespeichert wird. */
  const diskHash = computed(() => (model.notice.value || model.saving.value ? null : (model.base.value?.hash ?? null)))

  return { preview, firstVersion, session, diskHash, settled, start, stop, reload }
}
