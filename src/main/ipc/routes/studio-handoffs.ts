/**
 * Anfragen der Aufträge des Studios (design-studio/17). Quelle ist die Ablage
 * im Ordner des Fensters (S8); der Auftrag entsteht im Arbeitsordner der
 * empfangenden Session. Die Warteschlange lebt so lange wie die Routen; jedes
 * Fenster, das die Aufträge zeigt, bekommt nach jeder Änderung den Stand.
 */
import { setTimeout as pause } from 'node:timers/promises'
import type { AbsolutePath } from '../../../shared/brands'
import { studioHandoffs, type HandoffResult } from '../../../shared/contract/studio-handoffs'
import { messages } from '../../../shared/i18n/current'
import type { PathPlatform } from '../../../shared/path-containment'
import { createHandoffJournal, createHandoffQueue } from '../../studio'
import type { Sessions } from '../../sessions'
import type { Terminals } from '../../terminal'
import { publish } from '../../page/publish'
import type { AppData } from '../../ports/app-data'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { Logger } from '../../ports/logger'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

export interface StudioHandoffsParts {
  files: EnvironmentFiles
  appData: AppData
  registry: Pick<WindowRegistry, 'environmentOf'>
  sessions: Pick<Sessions, 'environmentSessions' | 'listedNow' | 'listedAfresh'>
  terminals: Pick<Terminals, 'terminalForRenaming' | 'isChanging' | 'beginRename' | 'endRename'>
  platform: PathPlatform
  log: Pick<Logger, 'error'>
  /** Die Uhr beim Anlegen; im Test fest. */
  now?: () => Date
  /** Wartet zwischen zwei Blicken auf den Bildschirm; im Test sofort. */
  pause?: (ms: number) => Promise<void>
}

const noEnvironment: HandoffResult = { reason: 'no-environment' }

export function routeStudioHandoffs(router: AppRouter, parts: StudioHandoffsParts): Disposable {
  const { registry, sessions, terminals } = parts
  /** Die Fenster, die die Aufträge zeigen, nach ihrer `id`. */
  const shown = new Map<number, { page: Page; environment: AbsolutePath }>()
  let revision = 0

  function publishTo(page: Page, environment: AbsolutePath): void {
    revision += 1
    publish(page, studioHandoffs.snapshot, { revision, handoffs: queue.of(environment) })
  }

  const queue = createHandoffQueue({
    files: parts.files,
    journal: createHandoffJournal(parts.appData),
    sessionsOf: (environment) => sessions.environmentSessions(environment),
    listedNow: (id) => sessions.listedNow(id),
    listedAfresh: (id) => sessions.listedAfresh(id),
    terminalOf: (id) => terminals.terminalForRenaming(id),
    isChanging: (id) => terminals.isChanging(id),
    beginTyping: (id) => terminals.beginRename(id),
    endTyping: (id) => terminals.endRename(id),
    platform: parts.platform,
    words: () => messages().studio.handoff.document,
    now: parts.now ?? (() => new Date()),
    pause: parts.pause ?? ((ms) => pause(ms)),
    changed(environment) {
      for (const [id, { page, environment: of }] of shown) {
        if (page.isDestroyed()) shown.delete(id)
        else if (of === environment) publishTo(page, of)
      }
    },
    log: parts.log
  })

  /** Führt eine Aktion in der Umgebung des Fensters aus. */
  async function inEnvironment(
    sender: Page,
    action: (environment: AbsolutePath) => HandoffResult | Promise<HandoffResult>
  ): Promise<HandoffResult> {
    const environment = registry.environmentOf(sender)?.path
    return environment ? action(environment) : noEnvironment
  }

  const area = router.area(studioHandoffs, {
    show: (_input, sender) => {
      const environment = registry.environmentOf(sender)?.path
      if (!environment) return
      shown.set(sender.id, { page: sender, environment })
      publishTo(sender, environment)
    },
    send: ({ session, ...request }, sender) =>
      inEnvironment(sender, (environment) => queue.send(environment, request, session)),
    deliver: ({ id }, sender) => inEnvironment(sender, (environment) => queue.deliver(environment, id)),
    hold: ({ id }, sender) => inEnvironment(sender, (environment) => queue.hold(environment, id)),
    discard: ({ id }, sender) => inEnvironment(sender, (environment) => queue.discard(environment, id))
  })

  return {
    dispose() {
      area.dispose()
      queue.dispose()
      shown.clear()
    }
  }
}
