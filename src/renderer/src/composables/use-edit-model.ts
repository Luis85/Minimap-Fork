/**
 * Der Stand einer Datei im Editor der Vorschau: der Text, an dem der Nutzer
 * arbeitet, und der Stand der Datei, von dem er ausging. Daraus folgt, was bei
 * einer Änderung von außen geschieht und wann ungespeicherte Änderungen da sind.
 * Reine Logik ohne Oberfläche.
 */
import { computed, ref, shallowRef } from 'vue'
import type { HeldDraft, WriteReceipt } from '../explorer/edit-guard'
import { toLf } from '../../../shared/text-shape'
import type { FilePreview, FileSaveResult } from '../../../shared/explorer'

type TextPreview = Extract<FilePreview, { kind: 'text' }>

/** Bearbeitbar ist, was die Vorschau ganz als Text erkennt. */
const isEditable = (preview: FilePreview | undefined): preview is TextPreview =>
  preview?.kind === 'text' && !preview.readOnly && !preview.truncated && !preview.markdownMode

/**
 * Was sich außerhalb geändert hat, während es ungespeicherte Änderungen gibt.
 * `changed`: anderer Text. `missing`: gelöscht oder umbenannt. `unreadable`: kein
 * bearbeitbarer Text mehr, etwa zu groß oder nicht in UTF-8.
 */
export type Notice = 'changed' | 'missing' | 'unreadable'

/**
 * Der Stand der Datei, von dem der Editor ausgeht. `text` fehlt, wenn es keinen
 * gibt, der sich vergleichen ließe: Dann gilt der Editor immer als geändert.
 * `hash` ist der erwartete Stand beim Speichern, `null`: Die Datei sollte fehlen.
 */
interface Base {
  text: string | undefined
  hash: string | null
}

type SaveMode = 'manual' | 'automatic' | 'retry'

interface SaveHow {
  silent?: boolean
  merge?: MergeChoice
  /** Gilt der Auftrag noch? Gefragt unmittelbar vor dem Schreiben und vor `confirmOverwrite` (`save-orders.ts`). */
  holds?: () => boolean
}

const always = (): boolean => true

interface MergeChoice {
  text: string
  mine: string
  hash: string
}

interface EditModelOptions {
  path: string
  save(path: string, text: string, expectedHash: string | null, overwrite: boolean): Promise<FileSaveResult>
  /** Die Datei ist nicht mehr, wie sie geladen wurde. `true`: Trotzdem überschreiben. `holds`: Der Auftrag gilt noch. */
  confirmOverwrite(holds: () => boolean): Promise<boolean>
  /** Die Ansicht soll diesen Stand der Datei zeigen. */
  show(preview: FilePreview): void
  /**
   * Eine neue Datei aus „Hinzufügen“ (native-agent-sessions/57): Solange `startsEmpty` gilt, beginnt eine fehlende Datei
   * als leerer Editor (`startNew`); `found` meldet, dass es sie gibt (gespeichert oder von außen), danach zeigt ein
   * späteres Löschen „fehlt“.
   */
  newFile?: { startsEmpty(): boolean; found(): void }
}

/**
 * Was eine neue, noch fehlende Datei zeigt: leeren Text, bis sie gespeichert ist. Der Stand auf der Platte (`hash`
 * `null`) steht im Editor (`startNew`); die erste Fassung für den Vergleich ist die erste gespeicherte.
 */
const blank: FilePreview = { kind: 'text', text: '', truncated: false, hash: '' }
const isMissing = (preview: FilePreview) => preview.kind === 'unavailable' && preview.reason === 'missing'

export function createEditModel(options: EditModelOptions) {
  // Beim Einlesen sind Grundlage und Text ein Stand. Sonst zieht eine synchrone Rückfrage zum
  // Fensterschluss die Zustimmung schon zwischen den beiden Zuweisungen zurück (oberflaechen-architektur/23).
  const content = shallowRef<{ base: Base | undefined; draft: string }>({ base: undefined, draft: '' })
  const base = computed({
    get: () => content.value.base,
    set: (base: Base | undefined) => {
      content.value = { ...content.value, base }
    }
  })
  /** Der Text im Editor, mit LF. */
  const draft = computed({
    get: () => content.value.draft,
    set: (draft: string) => {
      content.value = { ...content.value, draft }
    }
  })
  const notice = ref<Notice>()
  /** Der Grund, warum das Speichern scheiterte. */
  const failure = ref('')
  /** Der Text des laufenden Schreibens. Auch eine Rücknahme auf den alten Stand muss ihn überstehen. */
  const writing = ref<string>()
  const saving = computed(() => writing.value !== undefined)
  const historyFailed = ref(false)
  /** Der jüngste Stand, den die Datei meldete, auch wenn die Ansicht ihn nicht zeigt. */
  const latest = shallowRef<FilePreview>()
  /** Ein Stand kam, während gespeichert wurde. Er gilt erst danach. */
  let deferred: FilePreview | undefined
  // Bei der Übergabe an ein anderes Feld zählt zunächst nur die Antwort auf den eigenen Auftrag.
  let receipt: WriteReceipt
  let chain: Promise<unknown> = Promise.resolve()

  /** Die Datei ist bearbeitbar und der Editor zeigt sie. */
  const editing = computed(() => base.value !== undefined)
  // Erst die Antwort entscheidet, welcher der beiden Stände auf der Platte steht.
  const dirty = computed(
    () => !!base.value && (draft.value !== base.value.text || (saving.value && draft.value !== writing.value))
  )
  // Bei mehreren Aufträgen kann das frühere Feld noch den ersten Text als laufend melden.
  // Erst die Antwort zeigt, welcher Text fehlgeschlagen ist und auf die nächste Eingabe wartet.
  let failedInput: string | undefined
  const failedDraft = () => !!failure.value && failedInput === draft.value
  const canAutoSave = () => !notice.value && !failedDraft()
  const readyForAutoSave = () => dirty.value && canAutoSave()

  function input(text: string): void {
    failedInput = undefined
    draft.value = text
  }

  /** Eine neue Datei (`startNew`) entsteht auch leer: Ohne Stand auf der Platte gibt es auch unverändert zu speichern. */
  const needsSave = computed(() => dirty.value || (base.value?.hash === null && base.value.text !== undefined))

  /** Nimmt einen Stand der Datei auf, wie ihn die Vorschau meldet. */
  function accept(preview: FilePreview): void {
    if (!keptEmpty(preview)) acceptState(preview)
  }

  /** Eine neue Datei (`newFile`) bleibt leer, solange sie fehlt; `true`: Der Stand ist damit erledigt. */
  function keptEmpty(preview: FilePreview): boolean {
    const { newFile } = options
    if (!newFile?.startsEmpty()) return false
    if (!isMissing(preview)) {
      newFile.found()
      return false
    }
    if (!startNew()) return false
    options.show(blank)
    return true
  }

  function acceptState(preview: FilePreview): void {
    latest.value = preview
    // Beim Speichern ändert sich der Stand der Datei selbst. Erst danach lässt
    // sich sagen, ob ein Stand von außen kommt.
    if (saving.value) {
      deferred = preview
      return
    }
    const current = base.value
    if (isEditable(preview)) {
      const text = toLf(preview.text)
      if (current && current.hash === preview.hash) {
        // Nichts hat sich geändert, auch nicht nach der eigenen Speicherung.
        notice.value = undefined
        if (current.text === undefined) base.value = { text, hash: preview.hash }
        return
      }
      if (!current || !dirty.value || text === draft.value) {
        // Ohne eigene Änderungen lädt der Editor still nach. Ist die Datei
        // genau das, was im Editor steht, gibt es nichts zu entscheiden.
        content.value = { base: { text, hash: preview.hash }, draft: text }
        notice.value = undefined
        failure.value = ''
        options.show(preview)
        return
      }
      notice.value = 'changed'
      return
    }
    if (!dirty.value) {
      base.value = undefined
      notice.value = undefined
      options.show(preview)
      return
    }
    notice.value = isMissing(preview) ? 'missing' : 'unreadable'
  }

  /**
   * Eine neue Datei, die noch fehlt (native-agent-sessions/57): leer und bearbeitbar, erwartet beim Speichern weiter
   * keine Datei (`hash` `null`), überschreibt also keine, die inzwischen entstand. Speichern legt sie auch unverändert
   * (leer) an. `false`: Der Editor kennt schon einen Stand der Datei oder hält Änderungen an einer gelöschten; dann
   * gilt `accept`.
   */
  function startNew(): boolean {
    const current = base.value
    if (current) return current.hash === null && current.text !== undefined
    if (dirty.value) return false
    content.value = { base: { text: '', hash: null }, draft: '' }
    notice.value = undefined
    failure.value = ''
    return true
  }

  /** „Neu laden“: Der Stand der Datei gilt, eigene Änderungen gehen. */
  function reload(): void {
    if (!latest.value) return
    base.value = undefined
    notice.value = undefined
    acceptState(latest.value)
  }

  /** „Meine Fassung behalten“: Der Text im Editor bleibt, die Datei gilt als bekannt. */
  function keep(): void {
    const wanted = notice.value
    notice.value = undefined
    if (!wanted) return
    failedInput = undefined
    // Während des Nachlesens kann die letzte Meldung noch aus einem früheren Auftrag stammen.
    if (isEditable(latest.value) && !needsRead()) {
      base.value = { text: toLf(latest.value.text), hash: latest.value.hash }
    } else if (wanted === 'missing') {
      base.value = { text: undefined, hash: null }
    } else {
      // Der Stand der Datei ist unbekannt. Beim Speichern fragt die App nach.
      base.value = { text: undefined, hash: base.value?.hash ?? null }
    }
  }

  function canMerge(merge: MergeChoice): boolean {
    const remote = latest.value
    return notice.value === 'changed' && isEditable(remote) && remote.hash === merge.hash && draft.value === merge.mine
  }

  async function write(
    text: string,
    hash: string | null,
    ask: false | (() => boolean)
  ): Promise<FileSaveResult | undefined> {
    const result = await options.save(options.path, text, hash, false)
    if (result.ok || result.reason !== 'changed') return result
    // Bis zur Antwort bleibt der fremde Stand offen. Ein Hinweis vor dem Ende des Schreibens
    // böte eine zweite Entscheidung über den alten Stand an und blockierte die Automatik.
    let saved = false
    try {
      if (!ask || !ask() || !(await options.confirmOverwrite(ask))) return undefined
      // Die Entscheidung gilt auch für eine schon vor dem Speichern sichtbare Meldung.
      notice.value = undefined
      const next = await options.save(options.path, text, hash, true)
      saved = next.ok
      return next
    } finally {
      if (!saved) notice.value = 'changed'
    }
  }

  /**
   * Während des Schreibens kann die Beobachtung noch den alten Stand oder den vorigen Auftrag melden.
   * Eine abweichende Meldung hat keinen Zeitbezug zur Antwort. Nur das aktive Feld liest danach neu.
   */
  function needsRead(): boolean {
    if (receipt?.conflict && !latest.value) return true
    const update = receipt?.update
    if (!update || update !== latest.value) return false
    return update.kind === 'text' ? update.hash !== base.value?.hash : receipt.confirmed
  }

  function finishSaving(written: string, confirmed: boolean): void {
    failedInput = failure.value ? written : undefined
    const current = base.value
    const update = deferred
    const conflict = notice.value === 'changed'
    receipt = {
      written,
      confirmed,
      base: current,
      draft: draft.value,
      failure: failure.value,
      historyFailed: historyFailed.value,
      conflict,
      update
    }
    // Ein abgewiesener Auftrag bestätigt den alten Text nicht, wenn sich die Datei inzwischen geändert hat.
    // Bis zur Prüfung des neuen Stands bleibt die Rücknahme eine eigene Änderung.
    const same = update?.kind === 'text' && update.hash === current?.hash
    if ((conflict || (update && !same)) && current && draft.value === current.text && draft.value !== written) {
      base.value = { hash: current.hash, text: undefined }
    }
    writing.value = undefined
    deferred = undefined
    applyDeferred(receipt, same)
  }

  /** Eine Meldung während des Schreibens kann die Antwort nur ergänzen, nicht ersetzen. */
  function applyDeferred({ update, confirmed, conflict }: WriteReceipt, same: boolean): void {
    const matchesDraft = isEditable(update) && toLf(update.text) === draft.value
    // Nach einer Ablehnung belegt weder die Meldung vor dem Auftrag noch ein währenddessen
    // gemeldeter gleicher Text die Fassung auf der Platte. Auch „Meine Fassung behalten“ muss
    // dann bis zur neuen Meldung von einem unbekannten Stand ausgehen.
    if (conflict && (!update || same || matchesDraft)) {
      latest.value = undefined
      return
    }
    if (!update) return
    if (!same && (confirmed || matchesDraft)) {
      // Bei einem weiteren Entwurf auf den möglichen Konflikt hinweisen. Weder der bestätigte Text
      // noch die neue Eingabe darf durch die unbestätigte Meldung ersetzt werden.
      if (dirty.value && isEditable(update) && !matchesDraft) notice.value = 'changed'
      return
    }
    acceptState(update)
  }

  /** Erst am Anfang des Auftrags steht fest, ob er noch schreiben darf. Ein Ergebnis beendet ihn sofort. */
  function baseForSave(mode: SaveMode, merge?: MergeChoice): Base | boolean {
    if (merge && !canMerge(merge)) return false
    const current = base.value
    if (!current || !needsSave.value) return true
    // Ein früherer Auftrag kann den Konflikt erst nach Ablauf der Frist gemeldet haben.
    if (mode === 'automatic' && !canAutoSave()) return false
    if (mode === 'retry' && notice.value) return false
    return current
  }

  async function saveNow(mode: SaveMode, holds: () => boolean, merge?: MergeChoice): Promise<boolean> {
    if (!holds()) return false
    const current = baseForSave(mode, merge)
    if (typeof current === 'boolean') return current
    const text = merge?.text ?? draft.value
    let confirmed = false
    writing.value = text
    failure.value = ''
    try {
      const result = await write(text, merge?.hash ?? current.hash, mode === 'manual' && !merge && holds)
      if (!result) return false
      if (!result.ok) {
        failure.value = result.message
        return false
      }
      if (merge && draft.value === merge.mine) draft.value = text
      historyFailed.value = result.historyFailed === true
      confirmed = true
      base.value = { text, hash: result.hash }
      notice.value = undefined
      return true
    } catch (error) {
      failure.value = error instanceof Error ? error.message : String(error)
      return false
    } finally {
      finishSaving(text, confirmed)
    }
  }

  /**
   * Speichert den Text. Zwei Aufrufe laufen nacheinander. `true`: Der Text des
   * Auftrags steht in der Datei; was währenddessen dazukam, noch nicht (`dirty`). Hat sich die Datei geändert, fragt es nach, außer mit `silent`:
   * Dann gibt es stattdessen den Hinweis. Gilt der Auftrag nicht mehr (`holds`), schreibt er nicht.
   */
  function save({ silent = false, merge, holds = always }: SaveHow = {}): Promise<boolean> {
    // Nach einem Fehler wartet die Automatik. Wählt der Nutzer beim Verlassen „Speichern“,
    // darf die App es ohne Überschreiben erneut versuchen. Für einen schon vor dem Fehler
    // angestellten Auftrag gilt diese Zustimmung nicht.
    const mode = silent ? (failedDraft() ? 'retry' : 'automatic') : 'manual'
    const result = chain.then(() => saveNow(mode, holds, merge))
    chain = result.catch(() => undefined)
    return result
  }

  /** Beim Wechsel des Feldes kommt auch ein laufendes Schreiben mit, einschließlich schon angestellter Aufträge. */
  function snapshot(): HeldDraft | undefined {
    if (!base.value) return undefined
    const held: HeldDraft = { draft: draft.value, base: base.value }
    if (failure.value && failedInput === held.draft) held.failure = failure.value
    if (writing.value !== undefined) {
      held.pending = { text: writing.value, done: chain.then(() => receipt) }
    }
    return held
  }

  /** Der Editor nimmt einen gesicherten Stand wieder auf, etwa den Entwurf nach dem Neustart (`use-markdown-draft`). */
  function restore(held: HeldDraft): void {
    content.value = { base: held.base, draft: held.draft }
    failure.value = held.failure ?? ''
    failedInput = held.failure ? held.draft : undefined
    if (!held.pending) return
    writing.value = held.pending.text
    chain = held.pending.done.then((saved) => {
      content.value = { base: saved.base, draft: draft.value === held.draft ? saved.draft : draft.value }
      failure.value = saved.failure
      historyFailed.value = saved.historyFailed
      if (saved.conflict) notice.value = 'changed'
      // Meldungen gehören zum gerade sichtbaren Entwurf. Die jüngste des neuen Feldes hat Vorrang.
      if (saved.update && !latest.value) {
        latest.value = saved.update
        deferred = saved.update
      }
      finishSaving(saved.written, saved.confirmed)
    })
  }

  return {
    editing,
    input,
    canAutoSave,
    readyForAutoSave,
    dirty,
    draft,
    notice,
    failure,
    saving,
    historyFailed,
    latest,
    base,
    accept,
    startNew,
    needsRead,
    reload,
    keep,
    save,
    snapshot,
    restore
  }
}
