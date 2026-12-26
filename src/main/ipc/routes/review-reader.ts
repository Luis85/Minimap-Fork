/** Ein Fenster als Leser der Prüfgespräche (workflow-board/75): die eine Stelle, an der die Fensterrouten ihn bauen. */
import type { AbsolutePath } from '../../../shared/brands'
import type { Connection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ReviewReader } from '../../workflow'
import { windowStillIn } from './window'

/** Die Verbindung als Leser der Prüfgespräche (workflow-board/75), solange sie `environment` zeigt. */
export const reviewReaderIn = (
  registry: Pick<WindowRegistry, 'environmentOf'>,
  page: Pick<Connection, 'id' | 'isClosed'>,
  environment: AbsolutePath
): ReviewReader => ({ environment, stillAsked: () => windowStillIn(registry, page, environment) })

/** Dasselbe für die Umgebung, die sie gerade zeigt; die Startseite hat keine. */
export function reviewReader(
  registry: Pick<WindowRegistry, 'environmentOf'>,
  page: Pick<Connection, 'id' | 'isClosed'>
): ReviewReader | undefined {
  const environment = registry.environmentOf(page)?.path
  return environment && reviewReaderIn(registry, page, environment)
}
