/** Die Inbox für den Kern ohne Fenster, wo ein Test zur Prüfung eines Tickets liest oder schreibt (workflow-board/79, 82). */
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import type { AppParts } from '@src/main/app/app-parts'
import { parts } from './compose-fakes'

/**
 * Der Port der Inbox: ihre echte Zuordnung, unter welchem Ordner die Notizen liegen, ohne die Wahl eines Besitzers. Ohne
 * seinen Typ: Diese Tests gehören dem Board und übersetzen auch, wenn es die Inbox nicht gibt (Probe „Entfernen“).
 */
const inboxPort: object = {
  inboxHost: (file: Parameters<typeof inboxHost>[0]) => ({
    ...inboxHost(file),
    elect: async () => ({
      value: { owner: true, connect: async () => ({ reason: 'unavailable' }), dispose: async () => {} }
    })
  })
}

export function withReviewInbox(): Partial<AppParts> {
  const { pluginPorts } = parts()
  return { gitFiles: nodeGitFiles as never, pluginPorts: { ...pluginPorts, ...inboxPort } }
}
