import type { WorkflowListing, LibraryProblem } from '../../../shared/contract/workflows'
import type { Messages } from '../../../shared/i18n'
import type { WorkflowDefinition, WorkflowNode } from '../../../shared/workflows/model'
import { isFolderName } from '../../../shared/workflow/write-plan'
import { fileProblemMessage } from '../errors/readable-error'

export type Entry = WorkflowListing['items'][number]
export type LibraryFilter = 'active' | 'published' | 'draft' | 'archived'
export type LibraryAction =
  | 'menu'
  | 'create'
  | 'rename'
  | 'copy'
  | 'restore'
  | 'publish'
  | 'compare'
  | 'archive'
  | 'remove'
type Labels = Messages['workflows']['library']

export function filteredEntries(items: Entry[], query: string, filter: LibraryFilter) {
  const q = query.trim().toLowerCase()
  return items.filter((item) => {
    if (item.archived !== (filter === 'archived')) return false
    if (filter === 'draft' && item.version) return false
    if (filter === 'published' && !item.version) return false
    return [item.name, item.file, item.version].some((s) => s?.toLowerCase().includes(q))
  })
}

export function workflowFile(title: string) {
  const name = title.trim()
  const file = name + '.bpmn'
  return name && isFolderName(file) && !file.toLowerCase().endsWith('.published.bpmn') ? file : undefined
}

const line = (from: string, to: string) => ({ id: from + '-' + to, sourceId: from, targetId: to })
function event(kind: 'start' | 'end', x: number): WorkflowNode {
  return { kind, id: kind, x, y: 17, width: 52, height: 52 }
}

function task(id: string, title: string, x: number, y: number, human: boolean): WorkflowNode {
  return {
    id,
    kind: human ? 'human' : 'prompt',
    x,
    y,
    width: 168,
    height: 86,
    name: title,
    settings: { completion: 'confirmation', ...(!human && { prompt: title }) }
  }
}

function humanStep(index: number, i: number, count: number) {
  return i === count - 1 || (index === 0 && i === 1) || (index === 4 && i === 2)
}

/** Jede Vorlage beginnt manuell. Auch eine Promptaufgabe wartet auf die Bestätigung. */
function example(name: string, steps: string[], index: number): WorkflowDefinition {
  const nodes: WorkflowNode[] = [event('start', 0)]
  const flows: WorkflowDefinition['flows'] = []
  const review = index === 2
  let x = 108
  let previous = 'start'
  for (const [i, title] of steps.entries()) {
    const id = 'task-' + i
    const human = humanStep(index, i, steps.length)
    if (review && i === 1) {
      nodes.push({ id: 'split', kind: 'parallel', x, y: 11, width: 64, height: 64 })
      flows.push(line(previous, 'split'))
      previous = 'split'
      x += 116
    }
    const parallel = review && (i === 1 || i === 2)
    const y = parallel ? (i === 1 ? -76 : 76) : 0
    nodes.push(task(id, title, x, y, human))
    flows.push(line(previous, id))
    if (parallel && i === 1) continue
    x += 216
    previous = id
    if (parallel) {
      nodes.push({ id: 'join', kind: 'parallel', x, y: 11, width: 64, height: 64 })
      flows.push(line('task-1', 'join'), line(id, 'join'))
      previous = 'join'
      x += 116
    }
  }
  nodes.push(event('end', x))
  flows.push(line(previous, 'end'))
  return { id: 'template-' + index, name, nodes, flows, lanes: [] }
}

export function libraryTemplates(labels: Labels) {
  return labels.examples.map(({ name, steps }, index) => example(name, steps, index))
}

export function comparison(doc: WorkflowDefinition) {
  return {
    settings: JSON.stringify(doc.settings ?? {}, null, 2),
    nodes: doc.nodes.map((n) => JSON.stringify(n, null, 2)).join('\n'),
    flows: doc.flows.map((f) => f.sourceId + ' → ' + f.targetId + (f.condition ? ' · ' + f.condition : '')).join('\n')
  }
}

export function libraryError(problem: LibraryProblem, t: Labels) {
  const { reason, entry } = problem
  switch (reason) {
    case 'exists':
    case 'binding':
    case 'referenced':
      return t[reason]
    case 'invalid':
    case 'xml':
    case 'unsupported':
    case 'integrity':
      return t.invalid
    case 'conflict':
    case 'changed':
      return t.change
    case 'immutable':
    case 'archived':
      return t.failed
    default:
      return fileProblemMessage({ reason, entry })
  }
}
