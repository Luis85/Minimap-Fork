/** Was die Handler über das fragende Fenster wissen müssen. */
import type { AbsolutePath } from '../../../shared/brands'
import { sessions } from '../../../shared/contract/sessions'
import { Failed } from '../../../shared/failure'
import type { SessionProgress } from '../../../shared/session-progress'
import { messages } from '../../../shared/i18n/current'
import type { Connection, WindowConnection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'
import { publish } from '../../page/publish'
import type { ReviewReader } from '../../workflow'

export function environmentPathIn(
  registry: Pick<WindowRegistry, 'environmentOf'>
): (contents: Pick<WindowConnection, 'id'>) => AbsolutePath {
  return (contents) => {
    const environment = registry.environmentOf(contents)
    if (!environment) throw new Failed('gone', messages().failures.common.noEnvironment)
    return environment.path
  }
}

/** Nach einem await muss das Fenster noch offen und derselben Umgebung zugeordnet sein.
 * Auch ein Fenster ohne Umgebung kann seinen bisherigen Zustand behalten. */
export function windowStillIn(
  registry: Pick<WindowRegistry, 'environmentOf'>,
  page: Pick<Connection, 'id' | 'isClosed'>,
  expected: AbsolutePath | undefined
): boolean {
  return !page.isClosed() && registry.environmentOf(page)?.path === expected
}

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

export function reportSessionProgress(window: WindowConnection, progress: SessionProgress): void {
  if (Number.isSafeInteger(progress.requestId)) publish(window, sessions.progress, progress)
}
