/**
 * Das Programm `minimap` (agenten-zugriff/16): über die Tür zum Tor der App, ohne App sofort `app-not-running`,
 * Tokens aus der Umgebung, Ordner aus `--folder` oder dem Arbeitsordner, Ausgabe und Exitcode.
 */
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  callerScope,
  createAgentApiGate,
  createAgentDoor,
  type DoorCallerOf,
  type OperationHandlers
} from '@src/main/agent-api'
import type { AccessVerdict } from '@src/shared/agent-api/access'
import { runMinimapCli, type MinimapCliRun } from '@src/main/app/minimap-cli'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import * as v from 'valibot'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { codex, EXAMPLE_OPERATIONS, ownAgent } from '@tests/support/agent-api-example'

type Example = typeof EXAMPLE_OPERATIONS

const handlers: OperationHandlers<Example> = {
  'demo.echo': {
    scope: callerScope,
    run: async ({ input }) => ({ ok: true, value: { said: input.text.repeat(input.times ?? 1) }, text: input.text })
  },
  'demo.peek': { scope: async () => ({ reason: 'no-window' }), run: async () => ({ ok: true, value: { width: 1 } }) }
}

async function withApp(verdict: 'ok' | 'pending' = 'ok') {
  const door = memoryAgentDoor()
  const gate = createAgentApiGate({
    operations: EXAMPLE_OPERATIONS,
    handlers,
    access: {
      check: (): AccessVerdict =>
        verdict === 'ok' ? { ok: true, level: 'see' } : { reason: 'access-pending', askable: true }
    }
  })
  const callerOf = vi.fn<DoorCallerOf>(({ agentToken, clientToken }) =>
    agentToken === 'mma_gut' ? ownAgent : clientToken === 'mmc_gut' ? codex : { reason: 'no-caller' }
  )
  const asked: object[] = []
  const answer = createAgentDoor({ gate, callerOf })
  await door.host.open(async (frame) => {
    asked.push(frame as object)
    return answer(frame)
  })
  return { door: door.client, asked, callerOf }
}

const run = (door: AgentDoorClient, argv: string[], over: Partial<MinimapCliRun> = {}) =>
  runMinimapCli({
    argv,
    env: { MINIMAP_AGENT_TOKEN: 'mma_gut', LANG: 'de_DE.UTF-8' },
    cwd: resolve('/arbeit'),
    locale: 'en-US',
    door,
    operations: EXAMPLE_OPERATIONS,
    ...over
  })

describe('minimap', () => {
  it('fragt die App über die Tür und gibt die Hülle als eine Zeile aus', async () => {
    const { door, asked } = await withApp()
    expect(await run(door, ['demo', 'echo', '--text', 'ab', '--times', '2', '--json'])).toEqual({
      stdout: '{"apiVersion":"1.0","ok":true,"result":{"said":"abab"}}\n',
      stderr: '',
      exitCode: 0
    })
    expect(asked).toEqual([
      {
        apiVersion: '1.0',
        operation: 'demo.echo',
        input: { text: 'ab', times: 2 },
        tokens: { agent: 'mma_gut' },
        folder: resolve('/arbeit')
      }
    ])
  })

  it('ohne --json die Textfassung', async () => {
    const { door } = await withApp()
    expect(await run(door, ['demo', 'echo', '--text', 'hallo'])).toEqual({ stdout: 'hallo\n', stderr: '', exitCode: 0 })
  })

  it('ohne laufende App sofort app-not-running, Exitcode 5', async () => {
    const door = memoryAgentDoor().client
    expect(await run(door, ['demo', 'echo', '--text', 'a'])).toEqual({
      stdout: '',
      stderr: 'Minimap läuft nicht (app-not-running)\n',
      exitCode: 5
    })
    expect((await run(door, ['demo', 'echo', '--text', 'a', '--json'])).stdout).toBe(
      '{"apiVersion":"1.0","ok":false,"reason":"app-not-running"}\n'
    )
  })

  it('ohne Gegenstelle an MINIMAP_AGENT_DOOR auch app-not-running, ohne die App zu starten', async () => {
    const result = await runMinimapCli({
      argv: ['demo', 'echo', '--text', 'a'],
      env: { MINIMAP_AGENT_DOOR: resolve('/gibt-es-nicht/door.sock') },
      cwd: resolve('/arbeit'),
      locale: 'en-US',
      operations: EXAMPLE_OPERATIONS
    })
    expect(result).toMatchObject({ exitCode: 5, stderr: 'Minimap is not running (app-not-running)\n' })
  })

  it('Exitcode je Klasse: Eingabe 2, Zugriff 3, nicht da 4', async () => {
    const { door, asked } = await withApp('pending')
    expect((await run(door, ['demo', 'weg'])).exitCode).toBe(2)
    expect((await run(door, ['demo', 'echo'])).exitCode).toBe(2)
    expect(asked).toEqual([])
    expect(await run(door, ['demo', 'echo', '--text', 'a'])).toMatchObject({
      exitCode: 3,
      stderr: 'Zugriff angefragt (access-pending)\n'
    })
    expect((await run(door, ['demo', 'peek'])).exitCode).toBe(4)
  })

  it('ohne Token no-caller, mit Client-Token der fremde Client', async () => {
    const { door, callerOf } = await withApp()
    expect((await run(door, ['demo', 'echo', '--text', 'a'], { env: {} })).exitCode).toBe(3)
    await run(door, ['demo', 'echo', '--text', 'a'], { env: { MINIMAP_CLIENT_TOKEN: 'mmc_gut' } })
    expect(callerOf).toHaveBeenLastCalledWith({ agentToken: undefined, clientToken: 'mmc_gut' })
  })

  it('--folder gilt relativ zum Arbeitsordner', async () => {
    const { door, asked } = await withApp()
    await run(door, ['demo', 'echo', '--text', 'a', '--folder', 'sub'])
    expect(asked[0]).toMatchObject({ folder: resolve('/arbeit', 'sub') })
  })

  it('eine Antwort, die nicht zur Hülle passt, ist operation-failed', async () => {
    const door: AgentDoorClient = { ask: async () => ({ reply: { kaputt: true } }) }
    expect((await run(door, ['demo', 'echo', '--text', 'a', '--json'])).stdout).toBe(
      '{"apiVersion":"1.0","ok":false,"reason":"operation-failed"}\n'
    )
  })

  it('antwortet die App nicht, ist es operation-failed, Exitcode 1', async () => {
    const door: AgentDoorClient = { ask: async () => ({ reason: 'no-answer' }) }
    expect((await run(door, ['demo', 'echo', '--text', 'a'])).exitCode).toBe(1)
  })

  it('--out ist bis Ticket 09 invalid-input', async () => {
    const { door, asked } = await withApp()
    expect((await run(door, ['demo', 'peek', '--out', 'blick.png'])).exitCode).toBe(2)
    expect(asked).toEqual([])
  })

  it('eine Operation ohne App beantwortet das Programm selbst, wenn es sie kennt', async () => {
    const door = memoryAgentDoor().client
    const local = { 'demo.peek': vi.fn(async () => ({ ok: true as const, value: { width: 3 } })) }
    expect((await run(door, ['demo', 'peek', '--json'], { local })).stdout).toBe(
      '{"apiVersion":"1.0","ok":true,"result":{"width":3}}\n'
    )
    expect(local['demo.peek']).toHaveBeenCalledWith({}, resolve('/arbeit'))
  })

  it('die Hilfe ohne Befehl, in der Sprache des Systems', async () => {
    const result = await run(memoryAgentDoor().client, [], { env: { LANG: 'en_US.UTF-8' } })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('Commands:\n  demo echo  Echoes the text.')
  })

  it('ein eigener Grund der Operation, revision-changed, kommt als Konflikt mit Exitcode 6 an', async () => {
    const draft = defineOperation({
      id: 'demo.save',
      useCase: 'test',
      access: 'view',
      effect: 'write',
      needsApp: true,
      input: v.object({}),
      output: v.object({}),
      reasons: ['revision-changed'],
      description: 'Saves a draft.'
    })
    const operations = [draft] as const
    const gate = createAgentApiGate({
      operations,
      handlers: { 'demo.save': { scope: callerScope, run: async () => ({ reason: 'revision-changed' }) } },
      access: { check: () => ({ ok: true, level: 'see' }) }
    })
    const door = memoryAgentDoor()
    await door.host.open(createAgentDoor({ gate, callerOf: () => ownAgent }))
    expect(await run(door.client, ['demo', 'save'], { operations })).toEqual({
      stdout: '',
      stderr: 'Konflikt (revision-changed)\n',
      exitCode: 6
    })
  })
})
