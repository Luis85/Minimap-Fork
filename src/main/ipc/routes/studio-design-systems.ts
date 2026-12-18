/**
 * Anfragen der Designsysteme des Studios (design-systems/03). Es zählt nur
 * die Umgebung des Fensters (S8); geschrieben wird nur hier im Hauptprozess
 * (S2). Nach dem Schreiben liest der Wächter des Fensters gleich neu.
 */
import { studioDesignSystems } from '../../../shared/contract/studio-design-systems'
import { createDesignSystemsWatch, setDefaultDesignSystem } from '../../studio'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ScopeOf } from '../../page/connection-scope'
import type { AppRouter } from '../sender'

interface StudioDesignSystemsParts {
  files: EnvironmentFiles
  watcher: FileWatcher
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  /**
   * Der Worktree der Session eines Designsystems (D22). Die Zuordnung
   * Designsystem → Session kommt mit Ticket 04 (Prototyp der Art
   * `design-system`); bis dahin hat keines eine Session.
   */
  worktreeOf?: Parameters<typeof createDesignSystemsWatch>[0]['worktreeOf']
}

export function routeStudioDesignSystems(router: AppRouter, parts: StudioDesignSystemsParts): Disposable {
  const { files, registry } = parts
  const watch = createDesignSystemsWatch({
    files,
    watcher: parts.watcher,
    scopeOf: parts.scopeOf,
    log: parts.log,
    worktreeOf: parts.worktreeOf ?? (async () => undefined)
  })
  return router.area(studioDesignSystems, {
    show: (_input, sender) => {
      const environment = registry.environmentOf(sender)
      if (environment) watch.show(environment.path, sender)
    },
    setDefault: async ({ id, version }, sender) => {
      const environment = registry.environmentOf(sender)?.path
      if (!environment) return { reason: 'no-environment' }
      const result = await setDefaultDesignSystem(files, environment, id, version)
      await watch.refresh(sender)
      return result
    }
  })
}
