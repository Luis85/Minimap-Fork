/** Läufe in dem Zustand, in dem je eine Art des Steuerns greift, für die Tests von workflow-board/91. */
import { expect, vi } from 'vitest'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { Interceptors } from '@src/main/workflows/intercept/registry'
import { fakeWorkflowCipher } from '@tests/fakes/workflow-cipher'
import { ok, pending, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

export type World = Awaited<ReturnType<typeof runsWorld>>
type Given = Parameters<typeof runsWorld>[2]
/** Ein Lauf im gesuchten Zustand; `input` nennt ihn und seinen letzten Prüfpunkt. */
export interface Standing {
  world: World
  input: { runId: string; sequence: number }
}

export const servicesOf = (world: World) => world.app.services as unknown as EnvironmentServices
/** Laufjournal, Register und Aktivierungen: alles, was Steuern ändern könnte. */
export const stored = ({ workflows }: World) =>
  JSON.stringify([workflows.runs.read(), workflows.policy.read(), workflows.triggers.read()])
export const statusOf = (world: World, runId: string) =>
  world
    .runs()
    .find((run) => run.runId === runId)
    ?.checkpoints.at(-1)?.state.status

const steps = [service('eins'), service('zwei')]
/** `zurueck` nimmt `eins` zurück und steht hinter dem letzten Schritt. */
const undoing = {
  ...service('zurueck'),
  settings: { action: { kind: 'command', target: 'undo', compensates: 'eins' }, completion: 'result' }
}

const at = (world: World, runId: string): Standing => ({ world, input: { runId, sequence: world.last()!.sequence } })

async function reached(world: World, status: string): Promise<Standing> {
  const runId = await world.begin()
  await vi.waitFor(() => expect(world.last()?.state.status).toBe(status))
  return at(world, runId)
}

/** Der erste Schritt arbeitet und endet erst mit `finish`. */
export async function working(given?: Given, trigger?: Record<string, unknown>) {
  const world = await runsWorld(workflow([...steps, undoing], trigger), {}, given)
  const finish = pending(world.execute)
  const runId = await world.begin()
  await vi.waitFor(() => expect(world.execute).toHaveBeenCalledOnce())
  return { ...at(world, runId), finish }
}
export const finished = async (given?: Given, trigger?: Record<string, unknown>) =>
  reached(await runsWorld(workflow(steps, trigger), {}, given), 'completed')

/** Der erste Schritt antwortet so; der Lauf steht danach in `status`. */
async function answering(value: Awaited<ReturnType<World['execute']>>['value'], status: string, given?: Given) {
  const world = await runsWorld(workflow(steps), {}, given)
  world.execute.mockResolvedValueOnce({ value })
  const standing = await reached(world, status)
  const { invocationId } = world.last()!.state.pending[0]!
  return { ...standing, input: { ...standing.input, invocationId } }
}
export async function asking(given?: Given) {
  const { world, input } = await answering({ kind: 'ask', questionId: 'frage' }, 'waiting', given)
  return { world, input: { ...input, questionId: 'frage', answer: 'ja' } }
}
/** Ein Schritt für einen Menschen wartet auf seine Freigabe, danach folgt ein Dienst; `onError`: auch nach einem Fehler. */
export async function approving(onError?: string) {
  const settings = { completion: 'result', ...(onError && { onError }) }
  const approve = { ...service('freigabe'), kind: 'human' as const, settings }
  const definition = workflow([approve, service('danach')])
  if (onError) definition.flows.push({ id: onError, sourceId: 'freigabe', targetId: 'danach' })
  const world = await runsWorld(definition)
  world.execute.mockResolvedValueOnce({ value: { kind: 'ask', questionId: 'frage' } })
  return reached(world, 'waiting')
}
/** Dazu ein Geheimnis, das für Workflows hinterlegt ist. */
export async function askingWithSecret(value: string) {
  const standing = await asking(() => ({ workflowCipher: fakeWorkflowCipher() }))
  ok(await standing.world.app.ask(root, (runs) => runs.saveSecret('registry', value)))
  return standing
}
export const failed = () => answering({ kind: 'fail' }, 'failed')
export async function unclear() {
  const { world, input } = await answering({ kind: 'unknown' }, 'blocked')
  return { world, input: { ...input, outcome: 'completed' } }
}

const steer = async ({ world, input }: Standing, kind: 'pause' | 'cancel') => {
  ok(await world.app.ask(root, (runs) => runs.control({ ...input, kind })))
  return at(world, input.runId)
}
export async function paused() {
  const { finish, ...standing } = await working()
  const after = await steer(standing, 'pause')
  finish()
  await vi.waitFor(() => expect(after.world.last()?.state.pending[0]?.status).not.toBe('running'))
  return at(after.world, standing.input.runId)
}
/** Der erste Schritt ist erledigt, dann abgebrochen: Seine Wirkung lässt sich zurücknehmen. */
export async function cancelled() {
  const world = await runsWorld(workflow([...steps, undoing]))
  world.execute.mockResolvedValueOnce({ value: { kind: 'complete' } })
  world.execute.mockResolvedValueOnce({ value: { kind: 'fail' } })
  const after = await steer(await reached(world, 'failed'), 'cancel')
  return { world, input: { ...after.input, targetId: 'zurueck' } }
}
/** Ein Eingreifer fiel aus, der Lauf begann noch nicht. */
export async function held() {
  const failure = { failure: 'timeout' } as const
  const guard = { id: 'wache', level: 'run', reasons: [], handle: async () => failure } as const
  const interceptors = { list: (level: string) => (level === 'run' ? [guard] : []) } as unknown as Interceptors
  const world = await runsWorld(workflow(steps), {}, () => ({ interceptors }))
  const standing = at(world, await world.begin())
  return { world, input: { ...standing.input, skip: 'wache' } }
}
