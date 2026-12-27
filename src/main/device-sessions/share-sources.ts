/** Was eine Freigabe vom Kern bekommt: den Zugang zum Tor und die Teile der Kopplung, in der App wie am Server. */
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { RemoteSources as ShareSources } from '../remote-control'
import type { Disposable } from '../ports/disposable'
import type { RemoteSources } from './sources'
import { directory, type SharedChat } from './directory'
import { ideaPublisher } from './idea-publisher'
import { agentWakes } from './wake-subscribe'

/**
 * Die Fachdienste bleiben auf der Seite des Kerns. Erst das Token öffnet eine Sitzung am Tor. Abzubauen, wenn es keine
 * Freigabe mehr geben kann.
 */
export function shareSources(
  sessions: NativeSessions,
  sources: RemoteSources,
  context?: ContextGate
): ShareSources & Disposable {
  // Unabhängig von der Freigabe: Ein Gespräch geht auch am Rechner weiter.
  const publisher = ideaPublisher(sessions, sources)
  let running: SharedChat | undefined
  sources.agentWakes?.(agentWakes(sessions, sources, () => running?.wakes))
  const { host, devices, certificate, log, clock, projectsOpened } = sources
  return {
    host,
    devices,
    certificate,
    log,
    launch: { opened: projectsOpened, wait: clock.wait },
    gate: {
      connect(stopped) {
        const chat = directory(sessions, sources, publisher, () => !stopped.aborted, context, stopped)
        running = chat
        const end = () => {
          if (running === chat) running = undefined
          chat.dispose()
        }
        if (stopped.aborted) end()
        else stopped.addEventListener('abort', end, { once: true })
        return chat
      },
      prepare: async () => running?.known(),
      keepWatching: () => sources.list.keepWatching()
    },
    dispose: () => publisher.dispose()
  }
}
