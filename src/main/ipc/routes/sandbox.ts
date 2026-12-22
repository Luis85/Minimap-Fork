/** Anfragen der Sandbox-Projekte (ADR 0045): anlegen und wie jeden Ordner öffnen, Änderungen lesen, verwaiste behalten oder löschen, Umzug beim Beenden. */
import { sandbox } from '../../../shared/contract/sandbox'
import type { SandboxReply } from '../../../shared/sandbox/model'
import type { EnvironmentOpener } from '../../environment'
import type { Disposable } from '../../ports/disposable'
import type { SandboxChangesOf, Sandboxes, SandboxOrphans } from '../../sandbox'
import type { WindowConnection } from '../../ports/connection'
import type { AppRouter } from '../sender'

export function routeSandbox(
  router: AppRouter,
  sandboxes: Pick<Sandboxes, 'create'> & {
    changesOf: SandboxChangesOf
    moving(): string[]
    orphans: Pick<SandboxOrphans, 'list' | 'find' | 'hasForeignWriter' | 'keep' | 'remove'>
  },
  opener: Pick<EnvironmentOpener, 'openEnvironment' | 'recentEnvironments'>
): Disposable {
  async function create(origin: WindowConnection, keepOrigin: boolean): Promise<SandboxReply> {
    const created = await sandboxes.create()
    if ('reason' in created) return created
    await opener.openEnvironment(created.path, origin, { keepOrigin })
    return { created: true }
  }
  return router.area(sandbox, {
    create: (_input, sender) => create(sender, false),
    createBeside: (_input, sender) => create(sender, true),
    moving: () => sandboxes.moving(),
    // Nur für Einträge der Liste: Ein fremder Pfad startet kein Git.
    changes: async (path) => {
      const entry = opener.recentEnvironments().find((recent) => recent.path === path)
      const known = entry?.sandbox ? entry.path : sandboxes.orphans.find(path)
      return known ? sandboxes.changesOf(known) : { reason: 'unknown' }
    },
    // Ein Pfad gilt nur, wenn das Aufräumen ihn selbst gefunden hat; das prüft `orphans` je Aufruf.
    orphans: () => sandboxes.orphans.list(),
    foreignWriter: (path) => sandboxes.orphans.hasForeignWriter(path),
    keepOrphan: async (path, sender) => {
      const result = await sandboxes.orphans.keep(path, sender)
      return 'kept' in result ? { ...result, gaps: [...result.gaps] } : result
    },
    removeOrphan: async (path) => {
      const result = await sandboxes.orphans.remove(path)
      return 'reason' in result ? result : { deleted: true }
    }
  })
}
