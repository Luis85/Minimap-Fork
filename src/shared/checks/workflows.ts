/**
 * Übersetzt Checkdefinitionen in Workflows (checks/04, ADR 0068): aus `run` oder `command` einer mit einem Schritt,
 * der es ausführt, aus `checks` einer mit einem Aufruf je Check, der Reihe nach, aus `confirm` und `document` einer mit einem Schritt
 * für einen Menschen. Jeder gibt genau einen Wert zurück, `passed` (checks/15). Nach einem durchgefallenen endet die Gruppe; ihr Ergebnis
 * ist das des letzten, der lief. Die Fassung ist der Hash der ganzen Definition samt Skript, bei einer Gruppe samt den
 * Fassungen ihrer Checks: Ändert sich etwas davon, ist es eine andere, und die Freigabe gilt nicht mehr. Rein.
 */
import { contributedFile } from '../workflows/contributed'
import type { WorkflowDefinition, WorkflowFlow, WorkflowNode } from '../workflows/model'
import { EXIT_CODE_FIELD, VERDICT_FIELD } from '../workflows/service'
import type { CheckStart } from '../pr-checks'
import type { CheckDefinition, CheckEvent } from './model'

/** Die Vorsilbe ist die Kennung der Erweiterung, die diese Workflows beiträgt. */
const PREFIX = 'checks:'
const STEP = 'step-'
/** Der Schritt eines Checks mit Skript oder Befehl. */
export const SCRIPT_STEP = 'script'
/** Der Schritt einer Sichtprüfung. */
export const CONFIRM_STEP = 'confirm'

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

type Body = Pick<WorkflowDefinition, 'nodes' | 'flows' | 'settings'>
/** Das eine Ergebnis des Workflows: `passed` des letzten erledigten dieser Schritte. */
const verdictFrom = (steps: readonly string[]) => ({
  result: [{ name: VERDICT_FIELD.name, from: steps.map((step) => `${step}.${VERDICT_FIELD.name}`) }]
})
const single = (step: WorkflowNode): Body => ({
  nodes: [event('start', 'start', 0), step, event('end', 'end', 320)],
  flows: [flow('start', step.id), flow(step.id, 'end')],
  settings: verdictFrom([step.id])
})

function confirmBody(title: string, confirm: string): Body {
  return single({
    ...{ id: CONFIRM_STEP, kind: 'human', name: title, ...task(100) },
    settings: { reason: confirm, outputs: [{ ...VERDICT_FIELD, verdict: true }], completion: 'confirmation' }
  })
}

/** `sha256` nur bei einem Skript: Ein Befehl steht ganz in der Definition. */
function launchBody(action: { kind: 'script' | 'command'; target: string; timeoutMs: number; sha256?: string }): Body {
  return single({
    ...{ id: SCRIPT_STEP, kind: 'service', name: action.target, ...task(100) },
    settings: {
      action: { ...action, exitCode: 'output' },
      outputs: [
        EXIT_CODE_FIELD,
        VERDICT_FIELD,
        { name: 'output', type: 'string' },
        { name: 'truncated', type: 'boolean' }
      ],
      completion: 'result',
      rights: 'full'
    }
  })
}

function groupBody(checks: readonly CheckWorkflow[]): Body {
  const nodes: WorkflowNode[] = [event('start', 'start', 0)]
  const flows: WorkflowFlow[] = []
  let before = 'start'
  for (const [index, { check, definition }] of checks.entries()) {
    const id = stepOfCheck(check.name)
    const { id: calledWorkflowId, version: calledVersion } = definition
    const x = 100 + index * 280
    nodes.push({
      ...{ id, kind: 'call', name: check.title, calledWorkflowId, calledVersion, ...task(x) },
      settings: { calledFile: contributedFile(definition), outputs: [VERDICT_FIELD], completion: 'result' }
    })
    flows.push(flow(before, id, index ? `${stepOfCheck(checks[index - 1]!.check.name)}.passed == true` : undefined))
    before = id
    if (index === checks.length - 1) continue
    before = `after-${check.name}`
    nodes.push(event(before, 'exclusive', x + 200))
    flows.push(flow(id, before), flow(before, 'end'))
  }
  flows.push(flow(before, 'end'))
  nodes.push(event('end', 'end', 100 + checks.length * 280))
  return { nodes, flows, settings: verdictFrom(checks.map(({ check }) => stepOfCheck(check.name))) }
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
  function bodyOf(check: CheckDefinition): Body {
    if ('command' in check) return launchBody({ kind: 'command', target: check.command, timeoutMs: check.timeoutMs })
    if ('run' in check) {
      const { run: target, timeoutMs } = check
      return launchBody({ kind: 'script', target, timeoutMs, sha256: scripts.get(target) ?? '' })
    }
    if ('confirm' in check) return confirmBody(check.title, check.confirm)
    if ('document' in check) return confirmBody(check.title, check.document)
    return groupBody(check.checks.map((name) => make(byName.get(name)!)))
  }
  function make(check: CheckDefinition): CheckWorkflow {
    const known = made.get(check.name)
    if (known) return known
    const body = bodyOf(check)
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
