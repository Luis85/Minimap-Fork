/**
 * „Im Editor öffnen“ von der leeren Fläche des Whiteboards (gemeinsames-system.md, Entscheidung 5): derselbe Weg wie aus
 * der Seitenleiste, immer im Bereich „Projekt“, denn dort liegt, was die Fläche speichert.
 */
import { useWhiteboardNavigation } from '../composables/use-whiteboard-navigation'
import type { BoardEditor } from '../frame/plugin-slots'
import { useWhiteboardLibraryStore } from '../stores/whiteboard-library'

export const openInEditor: BoardEditor = ({ path, name }) => {
  const { library } = useWhiteboardLibraryStore()
  const known = library?.scope === 'project' ? library.boards.find((board) => board.path === path) : undefined
  return useWhiteboardNavigation().openBoard({ id: known?.id ?? path, path, name }, { scope: 'project' })
}
