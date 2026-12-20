/**
 * Ersatz für den Port `AutopilotDecisionRuns` (agent-driven-interactions/22): Entscheidungsläufe im Speicher, je
 * Umgebung. `update` schreibt nacheinander und nur, wenn der gespeicherte Lauf noch genau dem erwarteten gleicht;
 * ein zweiter Koordinator (zweites Fenster, Neustart) mit veraltetem Stand schreibt darum nichts.
 */
import type { AutopilotDecisionRun, AutopilotDecisionRuns } from '@src/main/ports/autopilot-decisions'

export interface FakeAutopilotDecisionRuns extends AutopilotDecisionRuns {
  add(root: string, run: AutopilotDecisionRun): void
  all(root: string): readonly AutopilotDecisionRun[]
}

export function fakeAutopilotDecisionRuns(): FakeAutopilotDecisionRuns {
  const stored = new Map<string, AutopilotDecisionRun[]>()
  let queue: Promise<unknown> = Promise.resolve()
  const of = (root: string) => stored.get(root) ?? []
  return {
    add: (root, run) => void stored.set(root, [...of(root), structuredClone(run)]),
    all: (root) => of(root),
    list: async (root) => structuredClone(of(root)),
    update(root, expected, change) {
      const next = queue.then(() => {
        const runs = of(root)
        const index = runs.findIndex((run) => JSON.stringify(run) === JSON.stringify(expected))
        if (index < 0) return false
        runs[index] = { ...runs[index]!, ...change }
        return true
      })
      queue = next.catch(() => undefined)
      return next
    }
  }
}
