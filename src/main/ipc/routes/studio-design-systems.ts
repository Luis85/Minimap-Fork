/**
 * Anfragen der Designsysteme des Studios (design-systems/03). Es zählt nur
 * die Umgebung des Fensters (S8); geschrieben wird nur hier im Hauptprozess
 * (S2). Nach dem Schreiben liest der Wächter des Fensters gleich neu. Die
 * Token-Blöcke der verknüpften Prototypen (design-systems/08) leben so lange
 * wie die Routen.
 */
import { studioDesignSystems } from '../../../shared/contract/studio-design-systems'
import {
  createDesignSystemWorktrees,
  createDesignSystemsWatch,
  createStudioAssignments,
  createStudioSources,
  createTokenBlocks,
  setDefaultDesignSystem
} from '../../studio'
import type { Sessions } from '../../sessions'
import type { Terminals } from '../../terminal'
import type { AppData } from '../../ports/app-data'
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
  /** Die Zuordnung Prototyp → Session (N14): Die Session eines Designsystems ist die seiner Datei (D9). */
  appData: AppData
  /** Die Sessions der Umgebung, für den Worktree der Session eines Designsystems (D22, S12). */
  sessionsOf: Pick<Sessions, 'environmentSessions'>['environmentSessions']
  /** Ob die Session eines Prototyps *frei* ist, bevor Minimap seinen Token-Block schreibt (D23). */
  sessions: Pick<Sessions, 'listedNow' | 'listedAfresh'>
  terminals: Pick<Terminals, 'isChanging'>
  /** Abstand des Nachsehens, solange Token-Blöcke warten; im Test klein. */
  pollMs?: number
}

export function routeStudioDesignSystems(router: AppRouter, parts: StudioDesignSystemsParts): Disposable {
  const { files, registry } = parts
  const assignments = createStudioAssignments(parts.appData)
  const sources = createStudioSources({
    files,
    assignments,
    sessionsOf: (environment) => parts.sessionsOf(environment)
  })
  const tokenBlocks = createTokenBlocks({
    files,
    assignments,
    sessionsOf: (environment) => parts.sessionsOf(environment),
    listedNow: (id) => parts.sessions.listedNow(id),
    listedAfresh: (id) => parts.sessions.listedAfresh(id),
    isChanging: (id) => parts.terminals.isChanging(id),
    changed: (environment) => watch.touch(environment),
    log: parts.log,
    ...(parts.pollMs !== undefined && { pollMs: parts.pollMs })
  })
  const watch = createDesignSystemsWatch({
    files,
    watcher: parts.watcher,
    scopeOf: parts.scopeOf,
    log: parts.log,
    worktreeOf: createDesignSystemWorktrees({ files, sources }),
    tokenBlocks
  })
  const area = router.area(studioDesignSystems, {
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
  return {
    dispose() {
      area.dispose()
      tokenBlocks.dispose()
    }
  }
}
