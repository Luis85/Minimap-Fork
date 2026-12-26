/**
 * Die Zeilen der Workflow-Läufe für die Suite über Minimaps Datenordner (`data-folder-operations.ts`, workflow-board/88).
 * Journal und Aktivierungen liegen im Profil und gehören zur Umgebung; nur Wirkungsplan und Belegbasis lesen die Bibliothek.
 */
import { librarySeenBy } from '../../src/main/workflow/runs/library-seen'
import type { AgentApiHandlerParts } from '../../src/main/agent-api'
import { servicesOf } from '../fakes/agent-board'
import { workflowProject } from '../support/workflow-project'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, type DataFolderWorld } from './data-folder-world'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
/** Der Bibliothek genügt schon ein Verweis zum Ablehnen; dort belegt die Lage nichts über den Datenordner. */
const NO_LINKS = ['inside'] as const
const head = 'a'.repeat(40)

type GateOver = (
  world: DataFolderWorld,
  more?: Partial<AgentApiHandlerParts>
) => {
  answer(operation: string, input: unknown, kind: (typeof GATE_CALLERS)[number]): Promise<{ answer: object }>
}

/** Ein Lauf, der eine Fassung des Projekts prüfte: Seine Belegbasis hinge ohne die Regel nur am Monitor. */
const measured = (id: string) => {
  const review = { path: '.scratch/a/issues/01-a.md', hash: 'h', index: 0, head, id, version: '1' }
  const measurement = {
    ...{ commit: head, complete: true, requirement: 'b'.repeat(64), environment: 'c'.repeat(64) },
    ...{ required: ['definition'], inputs: [{ id: 'definition', hash: 'd'.repeat(64) }] }
  }
  return {
    list: () => ({ items: [{ run: { runId: 'lauf', review }, usage: [] }] }) as never,
    basis: async () => ({ original: measurement, current: measurement }),
    preview: async () => ({ reason: 'changed' as const })
  }
}

export const workflowRunRows = (gateOver: GateOver) =>
  ({
    'workflows.watch-runs': { files: 'none', input: {} },
    'workflows.watch-triggers': { files: 'none', input: {} },
    'workflows.watch-stack': { files: 'none', input: {} },
    'workflows.startable-agents': { files: 'none', input: {} },
    'workflows.effect-plan': {
      files: 'rule',
      async probe() {
        const { id, published, files } = await workflowProject(SECRET_NAME)
        return {
          ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
          async call(world, caller) {
            const input = { id, version: '1', file: published }
            return gateOver(world).answer('workflows.effect-plan', input, caller as (typeof GATE_CALLERS)[number])
          }
        }
      }
    },
    'workflows.grant': { files: 'human' },
    'workflows.revoke': { files: 'none', input: { file: 'Review.bpmn' } },
    'workflows.save-secret': { files: 'none', input: { name: 'registry', value: 'geheim' } },
    'workflows.activate': { files: 'human' },
    'workflows.run-basis': {
      files: 'rule',
      async probe() {
        const { id, files } = await workflowProject(SECRET_NAME)
        return {
          ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
          async call(world, caller) {
            const services = servicesOf({
              workflowRuns: {
                create: (environment) => ({
                  for: (viewer) => librarySeenBy(world.files, viewer, environment, measured(id)) as never
                })
              }
            })
            const { answer } = await gateOver(world, { services }).answer(
              'workflows.run-basis',
              { runId: 'lauf', head },
              caller as (typeof GATE_CALLERS)[number]
            )
            const { basis } = (answer as { value: { basis: object | null } }).value
            // Die Belegbasis nennt nur Hashes; dass es eine gibt, sagt schon, dass er die Fassung las.
            return basis ? [answer, SECRET_NAME] : answer
          }
        }
      }
    }
  }) satisfies Readonly<Record<string, OperationRow>>
