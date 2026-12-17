/**
 * Die Inbox im Zusammenbau, bis sie in Ticket erweiterungen/08 als Kern-Erweiterung umzieht. Sie baut ihre
 * Dienste und meldet ihre Beiträge zu Beenden, Hintergrund, Sessions, offenen Ordnern und Tray im Behälter an
 * (`PluginContributions`, erweiterungen/05); der Zusammenbau fragt nur den Behälter. In 08 wird daraus ihr
 * Haupt-Teil: `provides` baut die Dienste, `contributes` gibt die Beiträge.
 */
import type { AbsolutePath } from '../../shared/brands'
import { messages } from '../../shared/i18n/current'
import { createInboxBackground, type AppTrayInbox, type InboxTraySlot } from '../agent-inbox'
import type { AppFiles } from '../host'
import type { AutopilotQuestionRuns } from '../ports/autopilot-questions'
import type { InboxHost } from '../ports/inbox-host'
import type { OpenInboxJournal } from '../ports/inbox-journal'
import type { AppTraySection } from '../ports/app-tray'
import type { AppWindows } from '../windows'
import type { InboxThreadWriter } from '../agent-inbox'
import type { MainContributions, PluginContributions } from '../ipc/plugins/contributions'
import type { createLifecycle } from './lifecycle'
import { createAppInbox } from './inbox-parts'
import type { AppTrayParts } from './tray-parts'

export interface InboxPorts {
  notifyInbox?(count: number): void
  inboxHost?(file: AppFiles['file']): InboxHost
  inboxJournal(file: AppFiles['file']): OpenInboxJournal
  autopilotQuestions?: AutopilotQuestionRuns
}

type Parts = Omit<Parameters<typeof createAppInbox>[0], 'host' | 'notify' | 'focused'>
interface Lifecycle {
  own: ReturnType<typeof createLifecycle>['own']
  sessions: Parameters<typeof createAppInbox>[2]
  windows(): AppWindows
  /** Der eine Tray der App (ADR 0025); die Inbox liefert ihm ihren Abschnitt zu. */
  tray: Pick<AppTrayParts, 'available' | 'refresh'>
  contributions: Pick<PluginContributions, 'add'>
}

type TrayEntries = AppTrayInbox & { emergency(): Promise<boolean> }

/** Der Abschnitt der Inbox im Tray: Status und Notstopp mit Rückfrage, wie bisher (agent-inbox/48). */
function traySection(entries: TrayEntries): AppTraySection {
  const t = messages().inboxBackground
  return {
    status: t.status(entries.roots, entries.running, entries.paused),
    action: {
      label: t.stop,
      confirm: { message: t.confirm, cancel: t.cancel, confirm: t.emergency },
      failure: { title: t.emergency, message: t.failure },
      run: entries.emergency
    }
  }
}

/**
 * Die Zustellung einer Nachricht des Workflows als neues Gespräch der Inbox (erweiterungen/18): Der Kern fragt sie
 * über den Behälter (`agentDelivery`), nicht über `inboxWriter`.
 */
export function inboxAgentDelivery(
  writer: Pick<InboxThreadWriter, 'create'>
): NonNullable<MainContributions['agentDelivery']> {
  return async (environment, { text, target }) => {
    const chat = await writer.create(environment, {
      kind: 'message',
      body: text,
      to: [target],
      mode: 'addressed',
      expectsResponse: false,
      references: []
    })
    return 'reason' in chat ? { ok: false, failure: 'uncertain' } : { ok: true, threadId: chat.id }
  }
}

export function composeInbox(ports: InboxPorts, parts: Parts, lifecycle: Lifecycle) {
  const { own, sessions, windows, tray } = lifecycle
  const { file } = parts.appFiles
  let entries: TrayEntries | undefined
  const slot: InboxTraySlot = {
    available: tray.available,
    inbox(next) {
      entries = next
      tray.refresh()
    }
  }
  const { watchInbox, ...services } = createAppInbox(
    {
      ...parts,
      host: ports.inboxHost?.(file),
      notify: ports.notifyInbox,
      focused: () => {
        const { registry } = windows()
        const page = registry.focusedPage()
        return page ? registry.environmentOf(page)?.path : undefined
      }
    },
    ports.inboxJournal(file),
    sessions,
    ports.autopilotQuestions
  )
  const { inboxCoordinator, inboxDelivery } = services
  if (inboxCoordinator) own(inboxCoordinator)
  own(services.inbox)
  own(inboxDelivery)
  const inboxBackground = own(createInboxBackground({ tray: slot, data: parts.data, delivery: inboxDelivery }))
  function environmentOpened(root: AbsolutePath) {
    let active = true
    const attention = watchInbox(root, (ids) => windows().registry.showInboxAttention?.(root, ids))
    if (inboxCoordinator) void inboxBackground.change(inboxCoordinator, root, () => active)
    return {
      dispose() {
        active = false
        attention.dispose()
      }
    }
  }
  own(
    lifecycle.contributions.add('inbox', {
      running: () => inboxDelivery.runningCount(),
      keepsAlive: () => inboxBackground.active(),
      ownSessions: () => inboxDelivery.knownSessionIds(),
      environmentOpened,
      tray: () => entries && traySection(entries),
      trayArrived: () => inboxBackground.trayArrived(),
      agentDelivery: inboxAgentDelivery(services.inboxWriter)
    })
  )
  return { routes: { ...services, inboxBackground } }
}
