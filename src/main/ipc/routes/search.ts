/** Anfragen des Bereichs Suche. */
import { search } from '../../../shared/contract/search'
import { linkExcerpt } from '../../explorer'
import { Scope } from '../../lifecycle'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import { publish } from '../../page/publish'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { KernelServices } from '../../ports/environment-services'
import type { Logger } from '../../ports/logger'
import type { AppRouter } from '../sender'
import { windowServices, type WindowServiceParts } from './agent-operations'

interface SearchParts extends WindowServiceParts {
  files: EnvironmentFiles
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
}

/** Die Verbindung hält nur das Abonnement. Suchläufe und Index gehören der Umgebung. */
class Subscription implements Disposable {
  current?: Scope
  dispose(): void {
    this.current?.dispose()
    delete this.current
  }
}

/** Je Suchart ein Lauf pro Fenster. Auch wenn er von selbst endet, gibt er den Dienst sofort frei. */
function windowSearch<Name extends 'fileSearch' | 'textSearch'>(parts: SearchParts, name: Name) {
  const running = new WindowPart<Subscription>()
  const inWindow = windowServices(parts)
  return {
    stop: (_input: unknown, sender: WindowConnection) => running.find(parts.scopeOf(sender))?.dispose(),
    start(
      sender: WindowConnection,
      run: (service: KernelServices[Name], subscriber: object, done: () => void) => Disposable
    ) {
      const window = parts.scopeOf(sender)
      running.find(window)?.dispose()
      const here = inWindow(sender)
      if (!window.alive || 'reason' in here) return
      const scope = new Scope(parts.log, 'Suche beenden')
      const subscription = running.of(window, () => new Subscription())
      subscription.current = scope
      const controller = new AbortController()
      scope.own({ dispose: () => controller.abort() })
      const service = here.until(controller.signal, name)
      if ('reason' in service) return scope.dispose()
      scope.own(run(service, subscription, scope.dispose))
    }
  }
}

export function routeSearch(router: AppRouter, parts: SearchParts): Disposable {
  const inWindow = windowServices(parts)
  const files = windowSearch(parts, 'fileSearch')
  const texts = windowSearch(parts, 'textSearch')
  return router.area(search, {
    linkExcerpt: async (input, sender) => {
      const environment = parts.registry.environmentOf(sender)
      return environment ? linkExcerpt(parts.files, environment.path, input) : { kind: 'missing' as const }
    },
    markdownLinks: async (path, sender) => {
      const here = inWindow(sender)
      const result = 'reason' in here ? here : await here.use('markdownIndex', (index) => index.links(path))
      return 'reason' in result ? { incoming: [], outgoing: [], truncated: true } : result
    },
    markdownSuggestions: async (_input, sender) => {
      const here = inWindow(sender)
      const result = 'reason' in here ? here : await here.use('markdownIndex', (index) => index.suggestions())
      return 'reason' in result ? { documents: [], files: [], truncated: true } : result
    },
    start: (searchId, sender) =>
      files.start(sender, (service, subscriber, done) =>
        service.start(subscriber, searchId, (chunk) => {
          publish(sender, search.files, chunk)
          if (chunk.done) done()
        })
      ),
    stop: files.stop,
    textStart: (input, sender) =>
      texts.start(sender, (service, subscriber, done) =>
        service.start(subscriber, input, (chunk) => {
          publish(sender, search.text, chunk)
          if (chunk.done) done()
        })
      ),
    textStop: texts.stop
  })
}
