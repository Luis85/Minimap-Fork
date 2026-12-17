// Für den Treiber (`host.interactions`, agent-driven-interactions/03): ein eigener Browser-Host mit der
// Policy der Interaktionsseiten, abgelegt unter `globalThis.__minimapInteractionGuests`, mit den
// Vorschlägen, die seine Gäste melden. Die App selbst verdrahtet ihn erst mit Ticket 04.
import { electronBrowserHost } from '../../../src/main/adapters/electron/browser-host'
import { createDenyProxy } from '../../../src/main/adapters/electron/guest-proxy'
import { createInteractionPolicy } from '../../../src/main/adapters/electron/interaction-policy'
import type { EnvironmentFiles } from '../../../src/main/ports/environment-files'

export function exposeInteractionGuests(files: EnvironmentFiles): void {
  const proposals: unknown[] = []
  const host = electronBrowserHost({
    log: { error: (operation, error) => console.error(operation, error) },
    policy: createInteractionPolicy({
      files,
      proxy: createDenyProxy(),
      proposals: (instance, proposal) => void proposals.push({ instance, proposal })
    })
  })
  ;(globalThis as { __minimapInteractionGuests?: unknown }).__minimapInteractionGuests = { host, proposals }
}
