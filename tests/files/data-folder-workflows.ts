/**
 * Die Zeilen der Operationen `workflows.*` für die Suite über Minimaps Datenordner (`data-folder-operations.ts`,
 * workflow-board/73): wie jede fragt und woran die Probe sieht, dass sie etwas aus dem Ordner nennt.
 */
import { workflow } from '../support/autopilot-world'
import { workflowProject } from '../support/workflow-project'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, type DataFolderWorld } from './data-folder-world'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
type GateCaller = (typeof GATE_CALLERS)[number]
/** Der Bibliothek genügt schon ein Verweis zum Ablehnen; dort belegt die Lage nichts über den Datenordner. */
const NO_LINKS = ['inside'] as const

type Project = Awaited<ReturnType<typeof workflowProject>>
type GateOver = (world: DataFolderWorld) => {
  answer(operation: string, input: unknown, kind: GateCaller): Promise<{ answer: object }>
}

/** `found`: Die Antwort nennt keinen Namen, sagt aber, dass sie etwas fand. */
const inLibrary = (
  gateOver: GateOver,
  operation: string,
  inputOf: (project: Project) => object,
  found: (value: Record<string, unknown>) => boolean
): OperationRow => ({
  files: 'rule',
  async probe() {
    const project = await workflowProject(SECRET_NAME)
    return {
      ...{ stored: project.files, callers: GATE_CALLERS, situations: NO_LINKS },
      async call(world, caller) {
        const { answer } = await gateOver(world).answer(operation, inputOf(project), caller as GateCaller)
        return 'value' in answer && found(answer.value as Record<string, unknown>) ? [answer, SECRET_NAME] : answer
      }
    }
  }
})

const { xml } = await workflowProject('Import')

const draftOf = ({ draft, revision }: Pick<Project, 'draft' | 'revision'>) => ({ file: draft, revision })

/** Je Verb eine schreibende Operation der Bibliothek mit ihrer Eingabe. */
const writes = <Verb extends string>(
  gateOver: GateOver,
  inputs: Readonly<Record<Verb, (project: Project) => object>>
) =>
  Object.fromEntries(
    Object.entries<(project: Project) => object>(inputs).map(([verb, inputOf]) => [
      `workflows.${verb}`,
      inLibrary(gateOver, `workflows.${verb}`, inputOf, () => true)
    ])
  ) as { [Id in `workflows.${Verb}`]: OperationRow }

export const workflowRows = (gateOver: GateOver) =>
  ({
    'workflows.list': inLibrary(
      gateOver,
      'workflows.list',
      () => ({}),
      ({ items }) => (items as object[]).length > 0
    ),
    'workflows.open': inLibrary(
      gateOver,
      'workflows.open',
      ({ draft }) => ({ file: draft }),
      () => true
    ),
    'workflows.version': inLibrary(
      gateOver,
      'workflows.version',
      ({ id }) => ({ id, version: '1' }),
      () => true
    ),
    'workflows.inspect': { files: 'none', input: { text: xml } },
    'workflows.export-file': inLibrary(
      gateOver,
      'workflows.export-file',
      ({ draft, revision }) => ({ file: draft, revision, personal: false, format: 'package' }),
      () => true
    ),
    'workflows.skill-state': inLibrary(
      gateOver,
      'workflows.skill-state',
      ({ id }) => ({ id, version: '1' }),
      ({ name, removable }) => name !== null || (removable as object[]).length > 0
    ),
    // Schreiben (workflow-board/85): Die Antwort gelingt nur, wenn die Bibliothek offen liegt.
    ...writes(gateOver, {
      create: () => ({ file: 'Neu.bpmn', definition: { ...workflow('Neu'), id: 'neu' } }),
      save: ({ definition, ...one }) => ({ ...draftOf(one), definition }),
      copy: (one) => ({ ...draftOf(one), next: 'Kopie.bpmn', id: 'kopie' }),
      rename: (one) => ({ ...draftOf(one), next: 'Anders.bpmn' }),
      archive: (one) => ({ ...draftOf(one), archived: true }),
      remove: (one) => draftOf(one),
      publish: (one) => ({ ...draftOf(one), version: '2' }),
      restore: (one) => ({ file: one.published, revision: one.publishedRevision, next: 'Wieder.bpmn', id: 'wieder' }),
      'import-draft': () => ({ text: xml, file: 'Neu.bpmn', id: 'neu', mappings: [] })
    }),
    'workflows.skill-write': { files: 'human' },
    'workflows.skill-rename': { files: 'human' },
    'workflows.skill-remove': { files: 'human' }
  }) satisfies Readonly<Record<string, OperationRow>>
