import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { memoryAppData } from '@tests/fakes/app-data'
import { onTestFinished } from 'vitest'
import { routeAll, type RouteDependencies } from '@src/main/ipc/routes/all'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeHarness } from '@tests/support/route-harness'

/** Ungenutzte Abhängigkeiten sind Platzhalter, die Routen greifen erst beim Aufruf darauf zu. */
export function allRoutes(parts: Record<string, unknown> = {}) {
  return routeHarness<Page>((router) => {
    const appData = memoryAppData().appData
    const profile = jsonProfile(appData, { error: () => {} }, 'posix')
    const routes = routeAll(router, {
      platform: { id: 'linux' },
      cli: {},
      reviewProfile: profile.reviews,
      extensionProfile: profile.extensions,
      costProfile: profile.costs,
      inboxProfile: profile.inbox,
      studioProfile: profile.studio,
      editor: profile.editor,
      research: profile.research,
      workflows: profile.workflows,
      automations: profile.automations,
      sessionChoices: profile.sessionChoices,
      boardConfig: profile.boardConfig,
      recentItems: profile.recents.items,
      data: {},
      sessionIdOf: () => undefined,
      pty: {},
      preview: { studio: {} },
      // Inbox und Interaktionsseiten bauen ihre Dienste beim Start (erweiterungen/08): das Journal antwortet nicht,
      // der Speicher der Fragen ist leer.
      ports: {
        inboxJournal: () => async () => ({ reason: 'unavailable' }),
        interactionStore: () => ({}),
        canonicalPath: async (path: string) => path
      },
      agentProvider: {},
      policy: {},
      log: { error: () => {}, warn: () => {}, info: () => {} },
      sessions: {},
      // Mithören an nativen Sessions meldet sich beim Zusammenbau an (Ticket 62).
      nativeSessions: {
        mailProviders: [],
        overview: { onChanged: () => ({ dispose() {} }) },
        observe: () => ({ dispose() {} })
      },
      windows: {},
      // Git (`git.*`, architecture/131) und die Erweiterung Worktrees (architecture/127) hören beim Start auf die Listen der Wächter.
      worktrees: { onViewsChanged: () => ({ dispose() {} }) },
      // Das Innenleben der Erweiterung Git aus ihrer Zusammenbau-Datei (architecture/134), dieselben Platzhalter.
      gitInternals: { worktrees: { onViewsChanged: () => ({ dispose() {} }) } },
      files: {},
      scopes: createConnectionScopes(() => {}),
      system: {},
      appFiles: { file: (name: string) => `/profil/${name}` },
      claudeReady: {},
      opener: {},
      // Melden sich beim Zusammenbau an (Tickets 62, 58): Meldung neuer Fakten und erledigter Versände.
      workContexts: { onFacts: () => ({ dispose() {} }), onSettled: () => ({ dispose() {} }) },
      // Der Schalter der Liste (erweiterungen/07): keine Erweiterung aus.
      settings: { get: () => [], onSet: () => () => {} },
      ...parts
    } as unknown as RouteDependencies)
    onTestFinished(() => routes.dispose())
  })
}
