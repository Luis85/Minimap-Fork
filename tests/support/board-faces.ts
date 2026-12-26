/**
 * Dieselbe Operation des Boards über Fenster und CLI (workflow-board/71): ein Tor mit echten Handlern und echtem Register
 * über einem Board im Speicher. Jede weitere Gruppe des Boards prüft ihre Operationen damit.
 */
import { onTestFinished } from 'vitest'
import { createAccessRegister, createClientTokens, type AgentApiGate } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { createAgentDoor } from '@src/main/agent-api'
import { callerOfTokens } from '@src/main/agent-api'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { TicketCopyViews } from '@src/main/ports/ticket-copy-views'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { isStream } from '@src/shared/agent-api/define-operation'
import { memoryAgentDoor } from '../fakes/agent-door'
import { memoryClientTokenFile } from '../fakes/client-tokens'
import { recordingEvents } from '../fakes/event-sink'
import { owner, U } from './agent-api-example'
import { firstOf } from './stream-reader'
import { gateOfBoard } from './window-operations'

export const boardFaces = (
  services: EnvironmentServices,
  level?: GrantLevel,
  environment = U,
  ticketCopies?: TicketCopyViews
) => facesOf((access) => gateOfBoard(services, access, ticketCopies), level, environment)

/** Fenster und CLI über einem Tor mit echtem Register; `gateWith` baut es aus dem Register. */
export async function facesOf(
  gateWith: (access: ReturnType<typeof createAccessRegister>) => AgentApiGate,
  level?: GrantLevel,
  environment = U
) {
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const gate = gateWith(access)
  const clients = createClientTokens({ file: memoryClientTokenFile(), endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const created = await clients.create('Skript', environment)
  if ('reason' in created) throw new Error(created.reason)
  if (level) access.grant({ kind: 'client', clientId: created.entry.clientId }, environment, level)
  const door = memoryAgentDoor()
  const known = { sessions: { recognize: () => undefined }, clients }
  const opened = await door.host.open(
    createAgentDoor({ gate, callerOf: (tokens) => callerOfTokens(known as never, tokens, 'cli') })
  )
  onTestFinished(() => void ('dispose' in opened && opened.dispose()))
  const { token } = created
  const streams = new Set<string>(gate.operations.filter(isStream).map(({ id }) => id))
  const images = new Set<string>(gate.operations.flatMap(({ id, image }) => (image ? [id] : [])))

  interface Reply {
    ok: boolean
    reason?: string
    detail?: object
    result?: object
  }
  /** Die ganze Antwort der CLI mit einem Client-Token, bei einem Strom ihre erste Zeile. */
  async function reply(operation: string, input: object): Promise<Reply> {
    const lines: string[] = []
    const signals = { on: () => signals, off: () => signals, once: () => signals, removeListener: () => signals }
    const said = await runMinimapCli({
      argv: [
        ...operation.split('.'),
        JSON.stringify(input),
        ...(images.has(operation) ? ['--out', 'b'] : []),
        '--json'
      ],
      ...{ env: { MINIMAP_CLIENT_TOKEN: token }, cwd: environment, locale: 'de', door: door.client },
      writeFile: async () => {},
      outlet: {
        signals: signals as never,
        leave() {},
        // Eine Zeile genügt: Danach liest niemand mehr, und der Strom endet.
        async write(text) {
          lines.push(text)
          return false
        }
      }
    })
    return JSON.parse(lines[0] ?? String(said.stdout)) as Reply
  }

  return {
    access,
    /** Der Wert oder Grund für den Nutzer am Fenster; bei einem Strom sein erster Stand. */
    async window(operation: string, input: object): Promise<unknown> {
      const call = { operation, caller: { ...owner, environment }, input }
      if (streams.has(operation)) {
        const first = await firstOf((signal) => gate.forWindow.subscribe({ ...call, signal }))
        return 'snapshot' in first ? first.snapshot : first
      }
      const answer = await gate.forWindow.answer(call)
      return 'value' in answer ? answer.value : answer
    },
    /** Dasselbe über die CLI mit einem Client-Token. */
    async cli(operation: string, input: object): Promise<unknown> {
      const { ok, reason, result } = await reply(operation, input)
      if (!ok) return { reason }
      return streams.has(operation) ? (result as { snapshot: unknown }).snapshot : result
    },
    /** Eine Ablehnung über die CLI mit ihrer Einzelheit. */
    async cliRefusal(operation: string, input: object) {
      const { reason, detail } = await reply(operation, input)
      return { reason, detail }
    }
  }
}
