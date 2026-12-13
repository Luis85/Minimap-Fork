import type { AbsolutePath } from '../../shared/brands'
import { createInboxBackground } from '../agent-inbox'
import type { AppFiles } from '../host'
import type { AutopilotQuestionRuns } from '../ports/autopilot-questions'
import type { InboxHost } from '../ports/inbox-host'
import type { OpenInboxJournal } from '../ports/inbox-journal'
import type { InboxTray } from '../ports/inbox-tray'
import type { AppWindows } from '../windows'
import type { createLifecycle } from './lifecycle'
import type { quitFlow } from './quit-flow'
import { createAppInbox } from './inbox-parts'

export interface InboxPorts {
  inboxTray?: InboxTray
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
  quitting(): ReturnType<typeof quitFlow>
}

export function composeInbox(ports: InboxPorts, parts: Parts, { own, sessions, windows, quitting }: Lifecycle) {
  const { file } = parts.appFiles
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
  const inboxBackground = own(
    createInboxBackground({
      tray: ports.inboxTray,
      data: parts.data,
      delivery: inboxDelivery,
      open: () => {
        if (!quitting().isQuitting()) windows().showStartWindow()
      },
      quit: () => quitting().request()
    })
  )
  function onEnvironmentOpen(root: AbsolutePath) {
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
  return { routes: { ...services, inboxBackground }, onEnvironmentOpen }
}
