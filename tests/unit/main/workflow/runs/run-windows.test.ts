/** Start und Steuerung der Läufe ohne Fenster; ein Auftrag, der eines braucht, nimmt eines der Umgebung (workflow-board/78). */
import { activateGranted } from '@tests/support/granted-runs'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { WindowConnection } from '@src/main/ports/connection'
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import { createInteractiveExecutor, type createRunMonitor, type PromptRequest } from '@src/main/workflows'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { targets } from '@src/shared/provider-settings'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { ok, root, runsWorld, workflow } from './runs-harness'

type Sent = Awaited<ReturnType<Parameters<typeof createInteractiveExecutor>[0]['send']>>

const prompt: WorkflowNode = {
  ...{ x: 0, y: 0, width: 40, height: 30 },
  id: 'auftrag',
  kind: 'prompt',
  settings: { prompt: 'Prüfe', rights: 'read-only', completion: 'confirmation' }
}

/** Ein Lauf mit einem Prompt, gesendet vom echten Ausführer. */
async function prompting(steps: WorkflowNode[] = [prompt], trigger?: Record<string, unknown>) {
  const send = vi.fn(async (_request: PromptRequest): Promise<Sent> => ({ sessionId: sid('abc') }))
  const interactive = createInteractiveExecutor({
    send,
    text: catalogueTexts('de'),
    agentFor: () => targets.background
  })
  const world = await runsWorld(workflow(steps, trigger), {}, () => ({
    workflowActors: {
      executors: [
        interactive,
        { available: () => true, execute: async () => ({ value: { kind: 'complete' as const } }) }
      ],
      authority: () => ({ allowed: true, connected: true, level: 'full' }),
      unattended: () => true
    }
  }))
  /** Wiederholt den angehaltenen Auftrag, wie ein Mensch es täte. */
  async function retry() {
    const point = world.last()!
    const { runId } = world.runs().at(-1)!
    const { invocationId } = point.state.pending[0]!
    return world.app.ask(root, (runs) => runs.control({ kind: 'retry', runId, sequence: point.sequence, invocationId }))
  }
  const status = () => world.last()?.state.status
  return { world, send, retry, status }
}

/** Alles, was eine Funktion der Schnittstelle als Argument nimmt, auch eine Ebene tiefer. */
type Taken<T> = {
  [K in keyof T]: T[K] extends (...args: infer Given) => unknown
    ? Given[number]
    : T[K] extends object
      ? { [L in keyof T[K]]: T[K][L] extends (...args: infer Given) => unknown ? Given[number] : never }[keyof T[K]]
      : never
}[keyof T]

it('keine Funktion des Monitors und seines Dienstes nimmt ein Fenster', () => {
  expectTypeOf<Extract<Taken<{ page(page?: WindowConnection): void }>, WindowConnection>>().not.toBeNever()
  expectTypeOf<Extract<Taken<ReturnType<typeof createRunMonitor>>, WindowConnection>>().toBeNever()
  expectTypeOf<Extract<Taken<WorkflowRuns>, WindowConnection>>().toBeNever()
})

describe('ein Auftrag, der ein Fenster braucht', () => {
  it('nimmt eines der Umgebung, auch wenn ein Aufrufer ohne Fenster den Lauf startete; am liebsten ein geladenes', async () => {
    const { world, send, status } = await prompting()
    const loading = { ...fakePage(1), isLoading: () => true }
    const page = fakePage(2)
    world.show(loading)
    world.show(page)
    await world.begin()
    await vi.waitFor(() => expect(status()).toBe('waiting'))
    expect(send).toHaveBeenCalledOnce()
    expect(send.mock.calls[0]?.[0].page).toBe(page)
  })

  it('hält ohne Fenster mit „window“ an, weder gescheitert noch unklar; mit Fenster beginnt er erst auf Wunsch', async () => {
    const { world, send, retry, status } = await prompting()
    await world.begin()
    await vi.waitFor(() => expect(world.last()).toMatchObject({ kind: 'blocked', blockedBy: 'window' }))
    expect(status()).toBe('blocked')
    expect(world.last()?.state.pending.map((entry) => entry.status)).not.toContain('unknown')
    world.show(fakePage(1))
    const count = world.last()?.sequence
    vi.useFakeTimers()
    try {
      world.closeEnvironment()
      world.show(fakePage(1))
      world.openEnvironment()
      await vi.advanceTimersByTimeAsync(20_000)
    } finally {
      vi.useRealTimers()
    }
    expect(world.last()?.sequence).toBe(count)
    expect(send).not.toHaveBeenCalled()
    ok(await retry())
    await vi.waitFor(() => expect(status()).toBe('waiting'))
    expect(send).toHaveBeenCalledOnce()
  })

  it('schließt es mitten im Auftrag, ist er unklar, nie erledigt, auch wenn die Umgebung offen bleibt', async () => {
    const { world, send, status } = await prompting()
    const page = fakePage(1)
    let answer: (sent: Sent) => void = () => undefined
    send.mockImplementationOnce(() => new Promise((done) => (answer = done)))
    world.show(page)
    await world.begin()
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce())
    page.close()
    world.hide(page)
    world.show(fakePage(2))
    expect(await send.mock.calls[0]?.[0].stillAllowed()).toBe(false)
    // Der Weg zur Session meldet, dass nichts mehr sicher ist; auch ein „nichts gesendet“ zählt hier nicht als gescheitert.
    answer({ reason: 'fail' })
    await vi.waitFor(() => expect(world.last()?.state.pending).toMatchObject([{ status: 'unknown' }]))
    expect(status()).toBe('blocked')
    expect(send).toHaveBeenCalledOnce()
  })
})

it('ein Lauf ohne Klick hält ohne Fenster an und geht von selbst weiter, sobald eines da ist (workflows/74)', async () => {
  vi.useFakeTimers()
  try {
    const { world, send, status } = await prompting([prompt], {
      kind: 'schedule',
      minutes: 1,
      missed: 'latest',
      limit: 1
    })
    const { plan } = ok(await world.app.ask(root, (runs) => runs.preview(world.version)))
    const keys = plan.permissions.map(({ key }) => key)
    ok(
      await world.app.ask(root, (runs) =>
        activateGranted({ grant: runs.grant, triggers: runs }, { plan, keys, values: {} })
      )
    )
    await vi.advanceTimersByTimeAsync(65_000)
    expect(world.last()).toMatchObject({ kind: 'blocked', blockedBy: 'window' })
    const held = world.last()?.sequence
    // Ohne Fenster versucht es der Takt nicht immer wieder.
    await vi.advanceTimersByTimeAsync(20_000)
    expect(world.last()?.sequence).toBe(held)
    expect(send).not.toHaveBeenCalled()
    world.show(fakePage(1))
    await vi.advanceTimersByTimeAsync(5000)
    expect(status()).toBe('waiting')
    expect(send).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
