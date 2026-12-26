/**
 * Die Zeilen der Workflow-Läufe für die Suite über Minimaps Datenordner (`data-folder-operations.ts`, workflow-board/88).
 * Journal und Aktivierungen liegen im Profil, nennen aber Fassungen und Tickets; Wirkungsplan und Belegbasis lesen die
 * Bibliothek.
 */
import type { ServiceViewer } from '../../src/main/ports/environment-services'
import { createRunFeeds } from '../../src/main/workflow/runs/feeds'
import { librarySeenBy, viewsSeenBy } from '../../src/main/workflow/runs/library-seen'
import { WORKFLOW_FOLDER } from '../../src/main/workflows'
import type { AbsolutePath } from '../../src/shared/brands'
import type { AgentApiHandlerParts } from '../../src/main/agent-api'
import { servicesOf } from '../fakes/agent-board'
import { workflowProject } from '../support/workflow-project'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, type DataFolderWorld } from './data-folder-world'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
/** Der Bibliothek genügt schon ein Verweis zum Ablehnen; dort belegt die Lage nichts über den Datenordner. */
const NO_LINKS = ['inside'] as const
const head = 'a'.repeat(40)
const TICKET = `.scratch/bereich/issues/01-${SECRET_NAME}.md`
const VERSION = `${SECRET_NAME}.bpmn`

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

/** Ein Strom über einen Prüflauf und einen Auslöser, deren Dateien im Datenordner liegen. */
const followed = (gateOver: GateOver, operation: string): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: '# 01: A\n', [`${WORKFLOW_FOLDER}/${VERSION}`]: '<a/>' },
    ...{ callers: GATE_CALLERS, situations: NO_LINKS },
    async call(world, caller) {
      const quiet = { dispose: () => {} }
      const entry = { id: 'a', version: '1', file: VERSION, status: 'active' as const }
      const create = (environment: AbsolutePath) => {
        const feeds = createRunFeeds({
          environment,
          registry: { environmentPages: () => [] },
          list: async () => ({ items: [], background: [{ path: TICKET, hash: 'h', index: 0, state: 'pending' }] }),
          triggers: async () => ({ actor: 'a', entries: [{ ...entry, parallel: 1, queued: 0, next: 0, missed: 0 }] }),
          watch: () => quiet,
          overview: () => ({ lane: undefined, works: [], haltedTickets: [] }),
          onTick: () => quiet,
          log: { error: () => {} }
        })
        return {
          for: (viewer: ServiceViewer) => {
            const seen = viewsSeenBy(world.files, viewer, environment)
            return { followRuns: () => feeds.runs(seen), followTriggers: () => feeds.triggers(seen) } as never
          },
          dispose: feeds.dispose
        }
      }
      const services = servicesOf({ workflowRuns: { create } })
      const kind = caller as (typeof GATE_CALLERS)[number]
      return (await gateOver(world, { services }).answer(operation, {}, kind)).answer
    }
  })
})

export const workflowRunRows = (gateOver: GateOver) =>
  ({
    'workflows.watch-runs': followed(gateOver, 'workflows.watch-runs'),
    'workflows.watch-triggers': followed(gateOver, 'workflows.watch-triggers'),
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
