/** Was eine Freigabe vom Kern bekommt: den Zugang zum Tor und die Teile der Kopplung. */
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { RemoteSources as ShareSources } from '../remote-control'
import type { Disposable } from '../ports/disposable'
import type { RemoteSources } from './sources'
import type { WakesOf } from './wake-subscribe'
import type { AnswerShare } from './answer-delivery'
import { directory, type SharedChat } from './directory'
import { leftAllowances } from './left-allowances'
import { ideaPublisher } from './idea-publisher'

/**
 * Die Fachdienste bleiben auf der Seite des Kerns. Erst das Token öffnet eine Sitzung am Tor. Abzubauen, wenn es keine
 * Freigabe mehr geben kann.
 */
export function shareSources(
  sessions: NativeSessions,
  sources: RemoteSources,
  context?: ContextGate
): ShareSources & Disposable & { wakesOf: WakesOf; answers: AnswerShare } {
  // Unabhängig von der Freigabe: Ein Gespräch geht auch am Rechner weiter.
  const publisher = ideaPublisher(sessions, sources)
  let running: SharedChat | undefined
  const starts = new Set<() => void>()
  const { host, devices, certificate, log, clock, projectsOpened } = sources
  return {
    host,
    devices,
    certificate,
    log,
    allowances: leftAllowances(sessions, sources),
    launch: { opened: projectsOpened, wait: clock.wait },
    gate: {
      connect(stopped) {
        const chat = directory(sessions, sources, publisher, () => !stopped.aborted, context, stopped)
        running = chat
        for (const heard of starts) heard()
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
    wakesOf: (root) => running?.wakesOf(root),
    answers: {
      answerHold: async (root, session) => (running ? running.answerHold(root, session) : 'paused'),
      onChanged(listener) {
        starts.add(listener)
        return { dispose: () => void starts.delete(listener) }
      }
    },
    dispose: () => publisher.dispose()
  }
}
