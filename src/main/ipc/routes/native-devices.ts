/**
 * Was die nativen Chats den gekoppelten Geräten anbieten (Remote Control): die Freigabe, Nachrichten und Antworten, die
 * noch hinausgehen, und die Wege der Agenten dazu. Ohne `remote` gibt es nur eine leere Freigabe.
 */
import {
  answerDelivery,
  forgetMessages,
  offerToAgents,
  serveShare,
  shareSources,
  type RemoteSources
} from '../../device-sessions'
import { remoteShares, type DeviceAdmin } from '../../remote-control'
import type { NativeSessions } from '../../sessions'
import type { ContextGate } from '../../work-contexts'

type Remote = RemoteSources & { terminalAdmin?: DeviceAdmin | undefined }

export function nativeDevices(sessions: NativeSessions, remote: Remote | undefined, gate: ContextGate | undefined) {
  const sharing = remote && shareSources(sessions, remote, gate)
  const shares = remoteShares(sharing)
  const forgetting = remote && forgetMessages(remote)
  const answering = sharing && answerDelivery({ sessions, sources: remote, gate, share: sharing.answers })
  offerToAgents(sessions, remote, (root) => sharing?.wakesOf(root), gate)
  remote?.serveShare?.(
    serveShare({ shares, sessions, sources: remote, admin: remote.terminalAdmin, allowances: sharing?.allowances })
  )
  if (remote?.autoStart) void shares.launch()
  return {
    change: shares.change,
    dispose() {
      shares.dispose()
      sharing?.dispose()
      forgetting?.dispose()
      answering?.dispose()
    }
  }
}
