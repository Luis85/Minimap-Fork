/**
 * Das Whiteboard des Fensters (app-whiteboards/02, 05): ob es an ist, ob über der App oder als leere Fläche, das
 * Werkzeug, je Seite (`whiteboard/page.ts`) ihre Zeichnung und deren Datei. Es lebt so lange wie das Fenster. Die
 * Titelzeile hält den Store im Einstieg: vom Whiteboard nur Typen.
 */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Board } from '../../../shared/whiteboard/board'
import type { WhiteboardFile, WhiteboardReason, WhiteboardTarget } from '../../../shared/whiteboard/saved'
import { api } from '../app/api'
import type { Tool } from '../whiteboard/tools'

/** Die Datei einer Zeichnung und der Stand, der darin steht. */
export interface SavedBoard {
  file: WhiteboardFile
  board: Board
}

/** Der Platz der leeren Fläche neben den Seiten. */
export const BLANK_PAGE = 'blank'

export const useWhiteboardStore = defineStore('whiteboard', () => {
  const shown = ref(false)
  /** Eine eigene, deckende Fläche statt der Zeichnung über der App (app-whiteboards/05). */
  const blank = ref(false)
  const tool = ref<Tool>('laser')
  /** Mit dem Laserpointer bleibt die App bedienbar, außer unter der leeren Fläche. */
  const blocking = computed(() => shown.value && (blank.value || tool.value !== 'laser'))
  const boards = shallowRef<ReadonlyMap<string, Board>>(new Map())
  const saved = shallowRef<ReadonlyMap<string, SavedBoard>>(new Map())
  /** Wo der Fokus beim Einschalten stand. */
  let opener: Element | null = null

  function show(onBlank: boolean): void {
    if (!shown.value) opener = document.activeElement
    blank.value = onBlank
    tool.value = onBlank ? 'pen' : 'laser'
    shown.value = true
  }

  const toggle = (): void => (shown.value ? close() : show(false))

  /** Öffnet die leere Fläche; was vorher auf ihr stand, ist fort. */
  function openBlank(): void {
    forget(BLANK_PAGE)
    show(true)
  }

  function close(): void {
    shown.value = false
    blank.value = false
  }

  function returnFocus(): void {
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
  }

  const boardOf = (page: string): Board | undefined => boards.value.get(page)
  const savedOf = (page: string): SavedBoard | undefined => saved.value.get(page)

  function draw(page: string, board: Board): void {
    boards.value = new Map(boards.value).set(page, board)
  }

  /** Diese Zeichnung der Seite steht so in der Datei. */
  function setSaved(page: string, state: SavedBoard): void {
    saved.value = new Map(saved.value).set(page, state)
  }

  /**
   * Schreibt die Zeichnung der Seite und merkt sich ihre Datei; `undefined`: Sie steht darin. Eine Antwort nach dem
   * Wechsel der Umgebung (`stillHere`) ändert nichts mehr.
   */
  async function save(
    page: string,
    target: WhiteboardTarget,
    stillHere: () => boolean
  ): Promise<WhiteboardReason | undefined> {
    const board = boards.value.get(page)
    if (!board) return undefined
    const strokes = board.strokes.map((stroke) => ({ ...stroke, points: [...stroke.points] }))
    const notes = board.notes.map((note) => ({ ...note }))
    const file = await api.whiteboards.save({ board: { strokes, notes }, target }).catch(() => undefined)
    if (!file) return 'failed'
    if ('reason' in file) return file.reason
    if (stillHere()) setSaved(page, { file, board })
    return undefined
  }

  function forget(page: string): void {
    const without = <T>(map: ReadonlyMap<string, T>) => new Map([...map].filter(([key]) => key !== page))
    boards.value = without(boards.value)
    saved.value = without(saved.value)
  }

  return { shown, blank, tool, blocking, toggle, openBlank, close, returnFocus, boardOf, savedOf, draw, setSaved, save }
})
