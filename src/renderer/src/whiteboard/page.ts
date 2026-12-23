/** Zu welcher Seite der App ein Whiteboard gehört (app-whiteboards/02, Festlegungen im Plan). */
import { contentsOf, viewKey, type View } from '../frame/view-history'

/**
 * Woran eine Seite wiederzuerkennen ist: ein gespeicherter Workspace an seiner ID, eine Anordnung an ihren Inhalten
 * (Session, Datei …), nicht an Teilung oder aktivem Feld, alles andere an seiner Ansicht.
 */
export function pageKey(view: View, workspaceId?: string): string {
  if (workspaceId !== undefined) return `workspace:${workspaceId}`
  return view.kind === 'open' ? JSON.stringify(contentsOf(view)) : viewKey(view)
}
