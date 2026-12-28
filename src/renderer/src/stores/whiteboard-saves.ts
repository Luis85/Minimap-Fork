/**
 * Laufendes Speichern der Whiteboards (app-whiteboards/05, 06). Lebt vom ersten Einschalten bis zum Ende des Fensters:
 * Auch mit ausgeschaltetem Whiteboard wartet das Schließen, bis geschrieben ist. Je Zeichnung läuft eines nach dem
 * anderen, denn während des Schreibens kann weitergezeichnet werden.
 */
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { rebased, type Board } from '../../../shared/whiteboard/board'
import type { SavedWhiteboard, WhiteboardReason } from '../../../shared/whiteboard/saved'
import { withinLimits } from '../../../shared/whiteboard/schema'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { unsavedOf } from '../frame/leave-answers'
import { whiteboardReasonText } from '../whiteboard/file-texts'
import { isUnsaved } from '../whiteboard/page-file'
import { useEditingStore } from './editing'
import { useEnvironmentStore } from './environment'
import { BLANK_PAGE, useWhiteboardStore, type Drawing } from './whiteboard'

interface Attempt {
  /** Speichert, was gerade ungespeichert ist; `true`: Es steht in der Datei. */
  run: () => Promise<boolean>
  /** Ein wartender Auftrag, der gar nicht mehr schreibt, meldet denselben Fehler wie sein Vorgänger. */
  source: symbol
  result: Promise<boolean>
}

interface WindowCheck {
  revoke: () => void
  surfaceChecked: boolean
  /** Pro Zeichnung der letzte Auftrag dieser Prüfung. Nach dem Ende widerruft ein neuer Auftrag die Zustimmung. */
  pending: Map<Drawing, Attempt> | undefined
}

/** Wohin geschrieben wird, wie der Vertrag es annimmt. */
type Target = Parameters<typeof api.whiteboards.save>[0]['target']
type FileTarget = Extract<Target, { kind: 'file' }>

/** Eine Kopie zum Verschicken, ohne die Hüllen der Oberfläche. */
const plain = ({ strokes, notes }: Board) => ({
  strokes: strokes.map((stroke) => ({ ...stroke, points: [...stroke.points] })),
  notes: notes.map((note) => ({ ...note }))
})

/**
 * Die Datei steht mit `sent` da, zusammengeführt vielleicht mit mehr. Was seit dem Absenden dazukam, bleibt auf der
 * Fläche und gilt weiter als ungespeichert.
 */
function settle(now: Drawing, sent: Board, { merged, ...file }: SavedWhiteboard): void {
  if (merged) {
    now.board = rebased(merged.board, { from: sent, to: now.board ?? sent })
    now.saved = { file, ...merged }
    return
  }
  // Karten bleiben beim Speichern in der Datei stehen, in einer neuen gibt es keine.
  const cards = now.saved?.file.path === file.path && !now.saved.missing ? now.saved.cards : undefined
  now.saved = { file, board: sent, ...(cards && { cards }) }
}

export const useWhiteboardSavesStore = defineStore('whiteboardSaves', () => {
  const store = useWhiteboardStore()
  const editing = useEditingStore()
  const environments = useEnvironmentStore()
  const running = new Map<Drawing, Attempt>()

  // Schließt der Nutzer den Namensdialog, endet dessen Auftrag sofort. Das Anlegen der Datei läuft weiter,
  // auch wenn danach die Fläche schließt oder der letzte Strich zurückgenommen wird.
  const creating = new Set<Promise<WhiteboardReason | undefined>>()
  function write(drawing: Drawing, target: Target): Promise<WhiteboardReason | undefined> {
    const operation = writeBoard(drawing, target)
    if (target.kind !== 'new') return operation
    creating.add(operation)
    return operation.finally(() => creating.delete(operation))
  }

  /** Schreibt die Zeichnung, wie sie jetzt ist. `undefined`: Sie steht in der Datei; sonst merkt sie sich den Grund. */
  async function writeBoard(drawing: Drawing, target: Target): Promise<WhiteboardReason | undefined> {
    const { board } = drawing
    if (!board) return undefined
    const stillHere = environments.staysHere()
    const file = withinLimits(board)
      ? await api.whiteboards.save({ board: plain(board), target }).catch(() => ({ reason: 'failed' as const }))
      : { reason: 'too-large' as const }
    if (!stillHere()) return 'failed'
    const now = store.today(drawing)
    now.problem = 'reason' in file ? file.reason : undefined
    if ('reason' in file) return file.reason
    now.loadProblem = undefined
    settle(now, board, file)
    store.written = file
    return undefined
  }

  /** Ebenso in eine außen geänderte Datei: mit dem zuletzt gelesenen oder geschriebenen Stand als Grundlage. */
  function merge(drawing: Drawing, target: FileTarget): Promise<WhiteboardReason | undefined> {
    const base = store.today(drawing).saved?.board
    return write(drawing, base ? { ...target, base: plain(base) } : target)
  }

  /** Auch ein Fehler vor unserer eigenen Frage gehört zum laufenden Fensterschluss. */
  let collecting: Map<Drawing, Attempt> | undefined
  function beginWindow(): () => void {
    leaving = undefined
    const pending = new Map(running)
    collecting = pending
    return () => {
      if (collecting === pending) collecting = undefined
    }
  }

  /** Jede Prüfung gilt nur bis zur nächsten Eingabe, die sie nicht mehr berücksichtigt. */
  let leaving: WindowCheck | undefined
  // Lädt das Whiteboard erst nach dem Ja des Fensters, hat es noch keinen eigenen Widerruf.
  // Der Rahmen beobachtet bis zur nächsten Frage auch die Eingaben neu angemeldeter Bereiche.
  const unaskedChange = ref(false)
  function withdraw(): void {
    if (leaving) leaving.revoke()
    else unaskedChange.value = true
    leaving = undefined
  }

  /** Läuft für diese Zeichnung schon eines, folgt `run` darauf und schreibt, was seitdem dazukam. */
  function save(drawing: Drawing, run: Attempt['run']): Promise<boolean> {
    // Auf eine Wiederholung nach einem Fehler wartet das Fenster noch selbst.
    const pending = leaving?.pending
    if (!pending) withdraw()
    const before = running.get(drawing)
    const following = before
      ? before.result.then((saved) => {
          if (saved) return run()
          attempt.source = before.source
          return false
        })
      : run()
    const result = following.finally(() => {
      if (running.get(drawing) === attempt) running.delete(drawing)
    })
    const attempt: Attempt = { run, result, source: Symbol() }
    running.set(drawing, attempt)
    const tracked = pending ?? collecting
    tracked?.set(drawing, attempt)
    return result
  }

  const settled = (drawing: Drawing): Promise<boolean> => running.get(drawing)?.result ?? Promise.resolve(true)

  function ask(problem?: WhiteboardReason): Promise<string> {
    const { save: yes, discard, cancel } = m().files.editing
    return editing.ask({
      message: m().whiteboard.question,
      ...(problem && { detail: whiteboardReasonText(problem, m()) }),
      choices: [
        { id: 'save', label: yes },
        { id: 'discard', label: discard },
        { id: 'cancel', label: cancel }
      ],
      cancelId: 'cancel'
    })
  }

  /**
   * Wartet auf laufendes Speichern und fragt, solange danach etwas ungespeichert ist. `true`: Es steht in der Datei, oder
   * der Nutzer verwirft es.
   */
  async function confirm(drawing: Drawing, run: Attempt['run']): Promise<boolean> {
    await settled(drawing)
    for (let now = store.today(drawing); isUnsaved(now); now = store.today(drawing)) {
      const choice = await ask(now.problem ?? now.loadProblem)
      if (choice !== 'save') return choice === 'discard'
      if (!(await save(drawing, run))) return false
    }
    return true
  }

  /** Nur die gezeigte Fläche hat ein offenes Notizfeld oder eine Frage vor dem Schließen. */
  let surface: { confirmLeave: () => Promise<boolean>; commitNote: () => void } | undefined
  function askBeforeLeaving(confirmLeave: () => Promise<boolean>, commitNote: () => void): () => void {
    const current = { confirmLeave, commitNote }
    surface = current
    return () => {
      if (surface === current) surface = undefined
    }
  }

  /**
   * Nur die fehlgeschlagene Sicherung wiederholen. Weitere Striche auf einer Seite bleiben flüchtig (Entscheidung 8).
   * Ein inzwischen neuer Auftrag hat seine eigene Antwort.
   */
  async function retry(current: WindowCheck, drawing: Drawing, run: Attempt['run']): Promise<boolean> {
    const now = store.today(drawing)
    if (!isUnsaved(now)) return true
    const choice = await ask(now.problem ?? now.loadProblem)
    if (leaving !== current) return false
    if (choice !== 'save') return choice === 'discard'
    return current.pending?.has(drawing) || save(drawing, run)
  }

  /**
   * Während eine Zeichnung noch schreibt oder die Fläche fragt, können andere Aufträge schon aus `running`
   * verschwinden. Darum behält jede Fensterfrage ihre eigenen Aufträge bis zur Entscheidung über deren Ergebnis.
   */
  async function checkWindow(revoke: () => void, acknowledge: () => void): Promise<boolean> {
    const pending = collecting
    if (!pending) return false
    collecting = undefined
    const current: WindowCheck = { revoke, surfaceChecked: false, pending }
    unaskedChange.value = false
    leaving = current
    try {
      acknowledge()
      // Die Fläche entscheidet über die gezeigte Skizze. Während die Datei entsteht, kann sie selbst schon
      // „Verwerfen“ hören und schließen. Ein neuer Auftrag derselben Zeichnung zählt dann wieder für sich.
      const visible = () => (surface && store.blank ? store.drawingOf(BLANK_PAGE) : undefined)
      const shown = visible()
      const before = shown && pending.get(shown)
      // Die neue Datei bestimmt mit, ob die Zeichnung der offenen Fläche noch ungespeichert ist.
      for (const operation of creating) await operation
      const asked = visible()
      if (surface && !(await surface.confirmLeave())) return false
      // Während die alte Skizze noch schrieb, kann das Öffnen einer anderen fertig geworden sein.
      // Deren neue Striche waren nicht Teil der Frage.
      const now = visible()
      if (now && now !== asked && isUnsaved(now)) return false
      current.surfaceChecked = true

      // Vor dem Warten herausnehmen. Ein neuer Versuch derselben Zeichnung reiht sich dann hinten ein.
      for (const [drawing, attempt] of pending) {
        pending.delete(drawing)
        if ((await attempt.result) || pending.has(drawing)) continue
        // Erst nach dem Warten steht fest, ob die Fläche diesen Fehler schon gezeigt hat.
        if (drawing === shown && before && attempt.source === before.source) continue
        if (!(await retry(current, drawing, attempt.run))) return false
      }
      // Auch während der Fragen kann ein Namensdialog geschlossen worden sein.
      for (const operation of creating) await operation
      return leaving === current && !pending.size
    } finally {
      current.pending = undefined
    }
  }

  editing.addLeaveCheck(
    checkWindow,
    // Ist das Whiteboard aus, hat der Nutzer über die gezeigte Zeichnung schon entschieden.
    (observingWindow) =>
      observingWindow
        ? unaskedChange.value
        : creating.size > 0 || running.size > 0 || (!!surface && store.everyDrawing().some(isUnsaved)),
    () => unsavedOf(store, () => unaskedChange.value),
    beginWindow
  )
  /**
   * Vor dem Neuladen des Fensters (erweiterungen/96, E273), auch mit ausgeschaltetem Whiteboard: Zeichnungen auf Seiten
   * lässt das Schließen ohne Frage gehen (app-whiteboards, Entscheidung 8), beim Neuladen will der Nutzer aber bleiben.
   */
  let withdrawPages: (() => void) | undefined
  function unsavedPages(): Drawing[] {
    const blank = store.drawingOf(BLANK_PAGE)
    return store.everyDrawing().filter((drawing) => drawing !== blank && isUnsaved(drawing))
  }
  editing.addReloadCheck(async (invalidate) => {
    // Die letzte Notiz gehört erst beim Verlassen ihres Textfelds zur Zeichnung.
    surface?.commitNote()
    // Über die leere Fläche entscheidet der Nutzer, bevor sie schließt; danach steht nur noch ihr Rest da.
    withdrawPages = invalidate
    if (!unsavedPages().length) return true
    const { discard, cancel } = m().files.editing
    const { message, detail } = m().whiteboard.reloadQuestion
    const choice = await editing.ask({
      message,
      detail,
      choices: [
        { id: 'discard', label: discard },
        { id: 'cancel', label: cancel }
      ],
      defaultId: 'cancel',
      cancelId: 'cancel'
    })
    return choice === 'discard'
  })
  // „Rückgängig“ kann erst mit der Schreibantwort ungespeichert werden. Zeichnung und Dateistand zusammen
  // beobachten, damit weder das Öffnen einer Datei noch ein unveränderter verworfener Stand widerruft.
  watch(
    () => {
      const blank = store.drawingOf(BLANK_PAGE)
      return blank && isUnsaved(blank) ? blank.board : undefined
    },
    (unsaved) => {
      if (unsaved && (!leaving || leaving.surfaceChecked)) withdraw()
    }
  )

  watch(
    () => new Map(unsavedPages().map((drawing) => [drawing, drawing.board])),
    (now, before) => {
      for (const [drawing, board] of now) if (before.get(drawing) !== board) withdrawPages?.()
    },
    { flush: 'sync' }
  )

  /** Bis das Textfeld den Fokus verliert, ist die Eingabe noch nicht in der Zeichnung. */
  function typing(): void {
    if (store.blank) withdraw()
    else withdrawPages?.()
  }

  return { write, merge, save, confirm, askBeforeLeaving, typing }
})
