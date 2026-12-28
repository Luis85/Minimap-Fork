/**
 * Was von einer Ansicht lebt (oberflaechen-architektur/23, A15, Entscheidungen 12, 17 und 49). `keep: 'mounted'` ist ein
 * Wunsch innerhalb von ADR 0049: Gezeichnet sind höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab. Reine
 * Logik ohne Vue. Noch ruft sie keine Region; bis zu ihrem Umzug gilt `mountedLayoutsOf` allein (Tickets 34 bis 36).
 */
import { heldIn } from './held-contents'
import type { Frame } from './main-view'
import { frontTab, retainedTab, type Tab } from './tabs'
import { identityOf } from './view-identity'
import type { RegisteredView, ViewRegister } from './view-register'
import { readNamed } from './view-showing'

/**
 * `drawn`: im vorderen Tab. `hidden`: im zuletzt gezeigten Workspace-Tab dahinter; er bleibt montiert, ob die Ansicht es
 * wünscht oder nicht, wie vor ihr. `parked`: ohne Platz, sie bleibt montiert, wird aber nicht gezeichnet. `gone`:
 * abgebaut.
 */
type Life = 'drawn' | 'hidden' | 'parked' | 'gone'

/** Ob die Ansicht diesen Inhalt noch hält. Wirft `kept`, bleibt er: Im Zweifel geht keine laufende Arbeit verloren. */
function keeps(view: RegisteredView, key: string): boolean {
  try {
    return !!view.kept?.().some(({ params }) => identityOf(view, params) === key)
  } catch {
    return true
  }
}

/**
 * Was von der Ansicht mit diesen Angaben lebt, bei diesem Stand des Hauptbereichs. Nur ihn sieht sie: Was in der rechten
 * Leiste oder in einer anderen Ansicht (`region="nested"`) gezeichnet ist, nennt sie `parked` oder `gone`. Wer dort
 * zeigt, fragt zuerst seinen eigenen Platz und baut nichts allein nach dieser Antwort ab (Tickets 35 und 36).
 */
export function lifeOf(register: ViewRegister, frame: Frame, view: RegisteredView, params: unknown): Life {
  const key = identityOf(view, params)
  const shows = (tab: Tab | undefined, panesOnly: boolean): boolean =>
    !!tab &&
    heldIn(tab.view, { tab: tab.id }).some(({ covered, pane, unresolved, name, params: shown }) => {
      if (unresolved || covered || (panesOnly && pane === undefined)) return false
      const read = readNamed(register, name, shown)
      return 'view' in read && read.view.type === view.type && identityOf(read.view, read.params) === key
    })
  if (shows(frontTab(frame.tabs), false)) return 'drawn'
  if (shows(retainedTab(frame.tabs), true)) return 'hidden'
  return view.spec.keep === 'mounted' && keeps(view, key) ? 'parked' : 'gone'
}
