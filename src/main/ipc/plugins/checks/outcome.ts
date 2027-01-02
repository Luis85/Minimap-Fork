/**
 * Was ein Lauf eines Checks ergab (checks/06), für die Ansicht am Pull Request: jedes Skript mit Zustand, Dauer und dem Ende
 * seiner Ausgabe, bei einer Gruppe auch die der Gruppen darin. Gelesen am Tor, als die Erweiterung selbst.
 */
import { workflowsListRuns, workflowsShowRun } from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { checkResult, partsWith, type CheckReport } from '../../../../shared/checks/results'
import type { CheckOutcome } from '../../../../shared/pr-checks'
import type { AskWorkflows } from './ask-workflows'

type Part = CheckOutcome['parts'][number]
/** So viele Läufe liest eine Antwort höchstens: Gruppen können tief und breit sein. */
const MOST = 60
const RECENT = 100

/** Bei einer Sichtprüfung steht statt der Ausgabe, was der Mensch schrieb. */
function partOf({ title, state, durationMs, note, output = note, shortened }: CheckReport): Part {
  return { title, state, durationMs, ...(output !== undefined && { output }), ...(shortened && { cut: true }) }
}

export function checkOutcome(
  asking: (environment: AbsolutePath) => AskWorkflows
): ImplOf<'project-checks', 'main'>['outcome'] {
  /** `undefined`: Diesen Lauf eines Checks gibt es hier nicht. */
  async function partsIn(folder: AbsolutePath, run: string): Promise<Part[] | undefined> {
    const ask = asking(folder)
    let left = MOST
    async function read(id: string): Promise<CheckReport | undefined> {
      if (left-- <= 0) return undefined
      const shown = await ask(workflowsShowRun, { run: id })
      return 'value' in shown ? checkResult(shown.value, [], true) : undefined
    }
    const first = await read(run)
    if (!first) return undefined
    if (!first.steps) return [partOf(first)]
    const listed = await ask(workflowsListRuns, { limit: RECENT })
    const recent = 'value' in listed ? listed.value.runs : []
    async function below(group: CheckReport): Promise<Part[]> {
      const parts: Part[] = []
      for (const { name, state, durationMs, run: called } of partsWith(group, recent).steps ?? []) {
        const inner = called === undefined ? undefined : await read(called)
        if (inner?.steps) parts.push(...(await below(inner)))
        else if (inner) parts.push(partOf(inner))
        else parts.push({ title: name, state, ...(durationMs !== undefined && { durationMs }) })
      }
      return parts
    }
    return below(first)
  }

  return async ({ environment, checkout, run }) => {
    for (const folder of new Set(checkout ? [environment, checkout] : [environment])) {
      const parts = await partsIn(folder, run)
      if (parts) return { value: { here: folder === environment, parts } }
    }
    return { reason: 'missing' }
  }
}
