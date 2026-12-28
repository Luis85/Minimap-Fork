// Was die Läufe den Interaktionsseiten über wartende Antworten melden, überlebt das Ende eines Laufmonitors und eine
// abgeschaltete Erweiterung (workflow-board/94). Den Weg bis zum Fenster prüft tests/unit/main/app/workflow-release-again.test.ts.
import { expect, it, vi } from 'vitest'
import type { WorkflowDecisions } from '@src/main/ports/workflow-decisions'
import { createAwaitedReport } from '@src/main/workflows/triggers/awaited-answers'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { ok, setup } from './decision-runs.testutil'

const environment = absolutePath('/projekt')

/** Ein Lauf wartet auf eine neue Antwort; `report` meldet wie ein Monitor, `stop` beendet den Lauf im Journal. */
async function oneWaiting() {
  const { decisions, journal, start, waits, ticks, last, status } = setup()
  const both = [await start(), await start()]
  for (const runId of both) await waits(runId)
  decisions.answer('yes')
  await ticks()
  const runId = both.find((one) => status(one) === 'waiting')!
  const awaited = vi.fn<WorkflowDecisions['awaited']>()
  const extension = { on: true }
  const awaiting = new Set<AbsolutePath>()
  const monitor = () =>
    createAwaitedReport(
      () => (extension.on ? { ...decisions.port, awaited } : undefined),
      environment,
      journal,
      awaiting
    )
  const stop = () => {
    const { state, sequence } = last(runId)!
    ok(journal.apply({ kind: 'stop', runId, revision: state.revision }, sequence))
  }
  return { monitor, stop, awaited, extension }
}

it('ein neuer Monitor nimmt zurück, was der vorige meldete, und danach bleibt die Erweiterung ungestört', async () => {
  const { monitor, stop, awaited } = await oneWaiting()
  monitor()()
  expect(awaited).toHaveBeenLastCalledWith(environment, [{ interactionId: 'release-1', eventId: 'e1' }], 'workflow')
  stop()
  const next = monitor()
  next()
  expect(awaited).toHaveBeenLastCalledWith(environment, [], 'workflow')
  next()
  monitor()()
  expect(awaited).toHaveBeenCalledTimes(2)
})

it('endet der Lauf, während die Erweiterung aus ist, holt die nächste Meldung es nach', async () => {
  const { monitor, stop, awaited, extension } = await oneWaiting()
  const report = monitor()
  report()
  extension.on = false
  stop()
  report()
  extension.on = true
  report()
  expect(awaited).toHaveBeenLastCalledWith(environment, [], 'workflow')
})
