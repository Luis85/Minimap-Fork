/**
 * Die Boards eines Speicherbereichs und das im Editor offene Board (whiteboard-canvas/01).
 * Die Übersicht lädt die Bibliothek des gewählten Bereichs; ein Board öffnet sich im
 * vorhandenen Canvas-Editor mit demselben Dokument wie im Explorer (`stores/canvas-documents.ts`).
 * Kacheln, Filter und Gruppen folgen in whiteboards/03 und 04. Anheften und Umordnen
 * (whiteboards/05) gelten sofort und gehen danach ins Profil; scheitert das, gilt wieder der
 * gespeicherte Stand.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { WhiteboardLibrary, WhiteboardScope, WhiteboardView } from '../../../shared/contract/whiteboard-library'
import { api } from '../app/api'

/** Ein offenes Board: Bereich, Pfad relativ zu dessen Wurzel und Name. */
export interface OpenWhiteboard {
  scope: WhiteboardScope
  path: string
  name: string
}

export const useWhiteboardLibraryStore = defineStore('whiteboard-library', () => {
  const library = shallowRef<WhiteboardLibrary>()
  const opened = shallowRef<OpenWhiteboard>()
  let loading = 0

  /** Lädt die Bibliothek des Bereichs; eine spätere Anfrage gewinnt. Scheitert sie, bleibt keine stehen. */
  async function load(scope: WhiteboardScope): Promise<void> {
    const run = ++loading
    let next: WhiteboardLibrary | undefined
    try {
      next = await api.whiteboardLibrary.library({ scope })
    } catch {
      next = undefined
    }
    if (run === loading) library.value = next
  }

  function open(board: OpenWhiteboard): void {
    opened.value = board
  }

  function close(): void {
    opened.value = undefined
  }

  /** Setzt Anheftungen und Reihenfolge einer Ansicht; `false`, wenn das Profil sie nicht nahm. */
  async function setView(scope: WhiteboardScope, view: string, next: WhiteboardView): Promise<boolean> {
    const current = library.value
    if (current?.scope !== scope) return false
    library.value = { ...current, views: { ...current.views, [view]: next } }
    let written: boolean
    try {
      written = 'ok' in (await api.whiteboardLibrary.setView({ scope, view, pinned: next.pinned, order: next.order }))
    } catch {
      written = false
    }
    if (!written) await load(scope)
    return written
  }

  return { library, opened, load, open, close, setView }
})
