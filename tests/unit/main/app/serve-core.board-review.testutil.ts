/** Die Inbox für den Kern ohne Fenster, wo ein Test zur Prüfung eines Tickets liest oder schreibt (workflow-board/79, 82). */
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import type { AppParts } from '@src/main/app/app-parts'
import { parts } from './compose-fakes'

/** Unter welchem Ordner die Notizen liegen, sagt die Inbox: ihre echte Zuordnung, ohne die Wahl eines Besitzers. */
export function withReviewInbox(): Partial<AppParts> {
  const { pluginPorts } = parts()
  return {
    gitFiles: nodeGitFiles as never,
    pluginPorts: {
      ...pluginPorts,
      inboxHost: (file) => ({
        ...inboxHost(file),
        elect: async () => ({
          value: { owner: true, connect: async () => ({ reason: 'unavailable' }), dispose: async () => {} }
        })
      })
    }
  }
}
