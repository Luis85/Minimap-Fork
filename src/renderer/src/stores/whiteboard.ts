/**
 * Das Whiteboard über der App (app-whiteboards/02): ob es an ist, das Werkzeug und je Seite (`whiteboard/page.ts`) ihre
 * Zeichnung. Sie lebt so lange wie das Fenster. Die Titelzeile hält ihn im Einstieg: vom Whiteboard nur Typen.
 */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Board } from '../../../shared/whiteboard/board'
import type { Tool } from '../whiteboard/tools'

export const useWhiteboardStore = defineStore('whiteboard', () => {
  const shown = ref(false)
  const tool = ref<Tool>('laser')
  /** Mit Stift und Pfeil gehören Maus und Tasten der Fläche; mit dem Laserpointer bleibt die App bedienbar. */
  const blocking = computed(() => shown.value && tool.value !== 'laser')
  const boards = shallowRef<ReadonlyMap<string, Board>>(new Map())
  /** Wo der Fokus beim Einschalten stand. */
  let opener: Element | null = null

  function toggle(): void {
    if (shown.value) return close()
    opener = document.activeElement
    tool.value = 'laser'
    shown.value = true
  }

  function close(): void {
    shown.value = false
  }

  function returnFocus(): void {
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
  }

  const boardOf = (page: string): Board | undefined => boards.value.get(page)

  function draw(page: string, board: Board): void {
    boards.value = new Map(boards.value).set(page, board)
  }

  return { shown, tool, blocking, toggle, close, returnFocus, boardOf, draw }
})
