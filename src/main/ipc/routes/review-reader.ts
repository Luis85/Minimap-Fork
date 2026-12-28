/** Ein Fenster als Leser der Prüfgespräche (workflow-board/75): die eine Stelle, an der die Fensterrouten ihn bauen. */
import type { Connection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ReviewReader } from '../../workflow'
import { windowStillIn } from './window'

/** Die Verbindung als Leser, solange sie die Umgebung zeigt, die sie jetzt zeigt; die Startseite hat keine. */
export function reviewReader(
  registry: Pick<WindowRegistry, 'environmentOf'>,
  page: Pick<Connection, 'id' | 'isClosed'>
): ReviewReader | undefined {
  const environment = registry.environmentOf(page)?.path
  return environment && { environment, stillAsked: () => windowStillIn(registry, page, environment) }
}
