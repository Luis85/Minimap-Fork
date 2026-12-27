/**
 * Der Dienst der Workflow-Läufe über den Dateien eines Tests (workflow-board/88), mit Laufjournal und Register der
 * Freigaben im Speicher: jeder Schritt darf hier laufen, und jeder Auftrag gelingt sofort.
 */
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { ServiceDefinitions, KernelServices } from '@src/main/ports/environment-services'
import { createEnvironmentRuns } from '@src/main/workflow'
import type { AbsolutePath } from '@src/shared/brands'
import { targets } from '@src/shared/provider-settings'
import { fakeWorkflowCipher } from '../fakes/workflow-cipher'
import { freeTickets } from '../fakes/ticket-claims'
import { workflowStores } from '../fakes/workflow-profile'

/** `open`: die offenen Umgebungen; ohne sie lebt der Dienst nur für den Aufruf. `stores`: das Profil. */
export function runServiceOver(
  files: EnvironmentFiles,
  open: () => readonly AbsolutePath[] = () => [],
  stores = workflowStores()
): ServiceDefinitions<Pick<KernelServices, 'workflowRuns'>> {
  const { create } = createEnvironmentRuns({
    ...stores,
    files,
    registry: { environmentPages: () => [] },
    opener: { openEnvironments: open },
    git: { workflow: { head: async () => ({ reason: 'failed' }) } },
    claimTicket: freeTickets,
    workflowCipher: fakeWorkflowCipher(),
    closedEvent: async () => false,
    log: { error: () => {} },
    workflowActors: {
      executors: [{ available: () => true, execute: async () => ({ value: { kind: 'complete' } }) }],
      authority: () => ({ allowed: true, connected: true, level: 'full' }),
      agents: () => [{ ...targets.background, unattended: true }],
      unattended: () => true
    }
  })
  return { workflowRuns: { fromOpening: true, create } }
}

/** Derselbe Dienst nur für den Aufruf, der sich trotzdem offen nennt: Er nimmt jeden Auftrag an, und nichts tickt. */
export function readyRunServiceOver(files: EnvironmentFiles): ReturnType<typeof runServiceOver> {
  const { workflowRuns } = runServiceOver(files)
  if (workflowRuns.wholeProfile) throw new Error('Die Läufe gehören einer Umgebung.')
  const create = workflowRuns.create
  return {
    workflowRuns: {
      create(environment) {
        const shared = create(environment)
        return { ...shared, for: (caller) => ({ ...shared.for(caller), isOpen: () => true }) }
      }
    }
  }
}
