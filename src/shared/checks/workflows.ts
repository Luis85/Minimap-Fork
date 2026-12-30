/**
 * Übersetzt Checkdefinitionen in Workflows (checks/04, ADR 0068): aus `run` einer mit einem Skriptschritt, aus `checks`
 * einer mit einem Aufruf je Check, der Reihe nach. Nach einem durchgefallenen endet die Gruppe; ihr benanntes Ergebnis ist
 * der Exit-Code des letzten, der lief. Die Fassung ist der Hash der ganzen Definition samt Skript, bei einer Gruppe samt den
 * Fassungen ihrer Checks: Ändert sich etwas davon, ist es eine andere, und die Freigabe gilt nicht mehr. Rein.
 */
import { contributedFile } from '../workflows/contributed'
import type { WorkflowDefinition, WorkflowFlow, WorkflowNode } from '../workflows/model'
import { EXIT_CODE_FIELD } from '../workflows/service'
import type { CheckStart } from '../pr-checks'
import type { CheckDefinition, CheckEvent } from './model'

/** Die Vorsilbe ist die Kennung der Erweiterung, die diese Workflows beiträgt. */
const PREFIX = 'checks:'
const STEP = 'step-'
/** Der Schritt eines Checks mit Skript. */
export const SCRIPT_STEP = 'script'

export const workflowOfCheck = (name: string) => PREFIX + name
export const checkOfWorkflow = (id: string) => (id.startsWith(PREFIX) ? id.slice(PREFIX.length) : undefined)
/** Der Schritt einer Gruppe, der diesen Check aufruft. */
export const stepOfCheck = (name: string) => STEP + name
export const checkOfStep = (nodeId: string) => (nodeId.startsWith(STEP) ? nodeId.slice(STEP.length) : undefined)

type Definition = WorkflowDefinition & { version: string }
export interface CheckWorkflow {
  check: CheckDefinition
  definition: Definition
}

const EVENTS = {
  opened: 'pull-requests.opened',
  'commit-pushed': 'pull-requests.commit-pushed',
  'ready-for-review': 'pull-requests.ready-for-review'
} as const satisfies Record<CheckEvent, CheckStart>
/** Bei diesen Ereignissen des Katalogs startet ein Check. */
export const startsOn = (on: readonly CheckEvent[]): CheckStart[] => on.map((name) => EVENTS[name])

/** Der Auslöser am Startknoten: jedes Ereignis aus `on`, geprüft wird der Commit, den es nennt. */
function triggered(nodes: WorkflowNode[], on: readonly CheckEvent[]): WorkflowNode[] {
  const [event, ...also] = startsOn(on)
  if (!event) return nodes
  const trigger = { kind: 'event', event, ...(also.length && { also }), pullCommit: true }
  return nodes.map((node) => (node.kind === 'start' ? { ...node, settings: { trigger } } : node))
}

const ROW = 60
const event = (id: string, kind: 'start' | 'end' | 'exclusive', x: number): WorkflowNode => ({
  ...{ id, kind, x, y: ROW + 20 },
  ...{ width: 40, height: 40 }
})
const task = (x: number) => ({ x, y: ROW, width: 160, height: 80 })
const flow = (sourceId: string, targetId: string, condition?: string): WorkflowFlow => ({
  ...{ id: `${sourceId}-to-${targetId}`, sourceId, targetId },
  ...(condition && { condition })
})

function scriptBody(run: string, timeoutMs: number, sha256: string): Pick<Definition, 'nodes' | 'flows'> {
  const step: WorkflowNode = {
    ...{ id: SCRIPT_STEP, kind: 'service', name: run, ...task(100) },
    settings: {
      action: { kind: 'script', target: run, exitCode: 'output', timeoutMs, sha256 },
      outputs: [EXIT_CODE_FIELD, { name: 'output', type: 'string' }, { name: 'truncated', type: 'boolean' }],
      completion: 'result',
      rights: 'full'
    }
  }
  return {
    nodes: [event('start', 'start', 0), step, event('end', 'end', 320)],
    flows: [flow('start', SCRIPT_STEP), flow(SCRIPT_STEP, 'end')]
  }
}

function groupBody(checks: readonly CheckWorkflow[]): Pick<Definition, 'nodes' | 'flows' | 'settings'> {
  const nodes: WorkflowNode[] = [event('start', 'start', 0)]
  const flows: WorkflowFlow[] = []
  let before = 'start'
  for (const [index, { check, definition }] of checks.entries()) {
    const id = stepOfCheck(check.name)
    const { id: calledWorkflowId, version: calledVersion } = definition
    const x = 100 + index * 280
    nodes.push({
      ...{ id, kind: 'call', name: check.title, calledWorkflowId, calledVersion, ...task(x) },
      settings: { calledFile: contributedFile(definition), outputs: [EXIT_CODE_FIELD], completion: 'result' }
    })
    flows.push(flow(before, id, index ? `${stepOfCheck(checks[index - 1]!.check.name)}.exitCode == 0` : undefined))
    before = id
    if (index === checks.length - 1) continue
    before = `after-${check.name}`
    nodes.push(event(before, 'exclusive', x + 200))
    flows.push(flow(id, before), flow(before, 'end'))
  }
  flows.push(flow(before, 'end'))
  nodes.push(event('end', 'end', 100 + checks.length * 280))
  const from = checks.map(({ check }) => `${stepOfCheck(check.name)}.exitCode`)
  return { nodes, flows, settings: { result: [{ name: EXIT_CODE_FIELD.name, from }] } }
}

/**
 * `checks` sind geprüft (`readChecks`): Jeder genannte Check steht in der Liste, und keiner enthält sich selbst. `scripts`
 * nennt je Skript seinen SHA-256, `sha256` rechnet den eines Texts.
 */
export function checkWorkflows(
  checks: readonly CheckDefinition[],
  scripts: ReadonlyMap<string, string>,
  sha256: (text: string) => string
): CheckWorkflow[] {
  const byName = new Map(checks.map((check) => [check.name, check]))
  const made = new Map<string, CheckWorkflow>()
  function make(check: CheckDefinition): CheckWorkflow {
    const known = made.get(check.name)
    if (known) return known
    const body: Pick<WorkflowDefinition, 'nodes' | 'flows' | 'settings'> =
      'run' in check
        ? scriptBody(check.run, check.timeoutMs, scripts.get(check.run) ?? '')
        : groupBody(check.checks.map((name) => make(byName.get(name)!)))
    const { name, title, on, required } = check
    // Von Hand gestartet prüft ein Check den Ordner, wie er ist, mit allem, was noch nicht committet ist.
    const settings = { ...body.settings, isolation: 'workspace', check: { on, required } }
    const content = {
      ...{ id: workflowOfCheck(name), name: title, lanes: [] },
      ...body,
      nodes: triggered(body.nodes, on),
      settings
    }
    const one = { check, definition: { ...content, version: sha256(JSON.stringify(content)) } }
    made.set(name, one)
    return one
  }
  return checks.map(make)
}
