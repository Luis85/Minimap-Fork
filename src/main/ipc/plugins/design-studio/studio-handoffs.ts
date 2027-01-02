/**
 * Anfragen der Aufträge des Studios (design-studio/17). Quelle ist die Ablage
 * im Ordner des Fensters (S8); der Auftrag entsteht im Arbeitsordner der
 * empfangenden Session. Die Warteschlange lebt so lange wie die Routen; jedes
 * Fenster, das die Aufträge zeigt, bekommt nach jeder Änderung den Stand.
 */
import { setTimeout as pause } from 'node:timers/promises'
import type { AbsolutePath } from '../../../../shared/brands'
import { studioHandoffs, type HandoffResult } from '../../../../shared/contract/studio-handoffs'
import { messages } from '../../../../shared/i18n/current'
import { LANGUAGES, messagesFor } from '../../../../shared/i18n'
import type { PathPlatform } from '../../../../shared/path-containment'
import {
  applyFor,
  createHandoffQueue,
  createHandoffResults,
  type HandoffsPending,
  type StudioTool
} from '../../../studio'
import type { Sessions } from '../../../sessions'
import type { Terminals } from '../../../terminal'
import type { StudioProfile } from '../../../ports/studio-profile'
import type { Disposable } from '../../../ports/disposable'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { FileWatcher } from '../../../ports/file-watcher'
import type { Logger } from '../../../ports/logger'
import type { WindowConnection } from '../../../ports/connection'
import type { AppRouter } from '../../sender'

import { studioHandoffsStream as operation } from '../../../../shared/plugins/design-studio/operations'
import { followWindow } from '../../routes/agent-operations'
import { publish } from '../../../page/publish'
import { showStudio, type ReadParts } from './read-streams'

interface StudioHandoffsParts extends ReadParts {
  files: EnvironmentFiles
  /** Beobachtet `handoffs/` im Ordner des Fensters und in aktiven Worktrees (design-studio/18). */
  watcher: FileWatcher
  studioProfile: StudioProfile
  sessions: Pick<Sessions, 'environmentSessions' | 'listedNow' | 'listedAfresh' | 'lastTurnInterrupted'>
  terminals: Pick<Terminals, 'terminalForInput' | 'isChanging' | 'beginPrompt' | 'endPrompt'>
  platform: PathPlatform
  /** Das Studio-Werkzeug (design-studio/24): Weg des Ergebnisses je Session, Abweisungen im Verlauf. */
  tool?: Pick<StudioTool, 'resultWay' | 'onChanged'> | undefined
  /** Hier meldet die Warteschlange, was aussteht, für die Token-Blöcke der Designsysteme (D23). */
  handoffs?: Pick<HandoffsPending, 'provide'> | undefined
  log: Pick<Logger, 'error'>
  /** Die Uhr beim Anlegen; im Test fest. */
  now?: () => Date
  /** Wartet zwischen zwei Blicken auf den Bildschirm; im Test sofort. */
  pause?: (ms: number) => Promise<void>
  /** Abstand des Nachsehens nach dem Ausgang eines Laufs; im Test klein. */
  pollMs?: number
}

const noEnvironment: HandoffResult = { reason: 'no-environment' }

export function routeStudioHandoffs(router: AppRouter, parts: StudioHandoffsParts): Disposable {
  const { registry, sessions, terminals } = parts

  const shown = new Map<AbsolutePath, number>()
  function publishAll(environment: AbsolutePath) {
    void parts.reads.refresh(environment, 'handoffs')
  }
  const journal = parts.studioProfile.journal
  const results = createHandoffResults({
    files: parts.files,
    watcher: parts.watcher,
    journal,
    sessionsOf: (environment) => sessions.environmentSessions(environment),
    interruptedNow: (session) => sessions.lastTurnInterrupted(session),
    words: () => LANGUAGES.map((language) => messagesFor(language).studio.handoff.document),
    changed: publishAll,
    log: parts.log,
    ...(parts.pause && { wait: parts.pause }),
    ...(parts.pollMs !== undefined && { pollMs: parts.pollMs })
  })

  const queue = createHandoffQueue({
    files: parts.files,
    journal,
    sessionsOf: (environment) => sessions.environmentSessions(environment),
    listedNow: (id) => sessions.listedNow(id),
    listedAfresh: (id) => sessions.listedAfresh(id),
    terminalOf: (id) => terminals.terminalForInput(id),
    isChanging: (id) => terminals.isChanging(id),
    beginTyping: (id) => terminals.beginPrompt(id),
    endTyping: (id) => terminals.endPrompt(id),
    platform: parts.platform,
    words: () => messages().studio.handoff.document,
    ...(parts.tool && { resultWay: parts.tool.resultWay }),
    now: parts.now ?? (() => new Date()),
    pause: parts.pause ?? ((ms) => pause(ms)),
    changed(environment) {
      publishAll(environment)
      results.touch(environment)
    },
    log: parts.log
  })

  // Nur sichtbare Fenster halten die Ergebnisverarbeitung am Leben.
  const projection = parts.reads.provide(queue.of, (root, send) => {
    shown.set(root, (shown.get(root) ?? 0) + 1)
    results.show(root)
    let revision = 0
    const refresh = async () => {
      if (results.ready(root)) send({ revision: ++revision, handoffs: queue.of(root), files: results.views(root) })
    }
    void refresh()
    return {
      refresh,
      dispose() {
        const remaining = (shown.get(root) ?? 1) - 1
        if (remaining) shown.set(root, remaining)
        else shown.delete(root)
        results.keep(new Set(shown.keys()))
      }
    }
  })

  /** Führt eine Aktion in der Umgebung des Fensters aus. */
  async function inEnvironment(
    sender: WindowConnection,
    action: (environment: AbsolutePath) => HandoffResult | Promise<HandoffResult>
  ): Promise<HandoffResult> {
    const environment = registry.environmentOf(sender)?.path
    return environment ? action(environment) : noEnvironment
  }

  const area = router.area(studioHandoffs, {
    show: showStudio(
      parts,
      followWindow(parts, operation),
      (sender, value) => publish(sender, studioHandoffs.snapshot, value),
      'handoffs'
    ),
    send: ({ session, ...request }, sender) =>
      inEnvironment(sender, (environment) => queue.send(environment, request, session)),
    // „Übernehmen“ (design-systems/09): Designsystem und Hash liest der Hauptprozess, die Anweisung kommt aus dem Katalog.
    apply: ({ id, prototype, session }, sender) =>
      inEnvironment(sender, async (environment) => {
        const apply = await applyFor(parts.files, environment, prototype)
        if ('reason' in apply) return apply
        return queue.send(environment, { id, prototype, instruction: '', items: [], apply }, session)
      }),
    deliver: ({ id }, sender) => inEnvironment(sender, (environment) => queue.deliver(environment, id)),
    hold: ({ id }, sender) => inEnvironment(sender, (environment) => queue.hold(environment, id)),
    discard: ({ id }, sender) => inEnvironment(sender, (environment) => queue.discard(environment, id))
  })

  const refusals = parts.tool?.onChanged(publishAll)
  const provided = parts.handoffs?.provide(queue)

  return {
    dispose() {
      refusals?.dispose()
      provided?.dispose()
      projection.dispose()
      area.dispose()
      queue.dispose()
      results.dispose()
      shown.clear()
    }
  }
}
