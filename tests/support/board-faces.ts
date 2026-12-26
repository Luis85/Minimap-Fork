/**
 * Dieselbe Operation des Boards über Fenster und CLI (workflow-board/71): ein Tor mit echten Handlern und echtem Register
 * über einem Board im Speicher. Jede weitere Gruppe des Boards prüft ihre Operationen damit.
 */
import { onTestFinished } from 'vitest'
import { createAccessRegister, createClientTokens } from '@src/main/agent-api'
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

export async function boardFaces(services: EnvironmentServices, level?: GrantLevel, ticketCopies?: TicketCopyViews) {
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const gate = gateOfBoard(services, access, ticketCopies)
  const clients = createClientTokens({ file: memoryClientTokenFile(), endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const created = await clients.create('Skript', U)
  if ('reason' in created) throw new Error(created.reason)
  if (level) access.grant({ kind: 'client', clientId: created.entry.clientId }, U, level)
  const door = memoryAgentDoor()
  const known = { sessions: { recognize: () => undefined }, clients }
  const opened = await door.host.open(
    createAgentDoor({ gate, callerOf: (tokens) => callerOfTokens(known as never, tokens, 'cli') })
  )
  onTestFinished(() => void ('dispose' in opened && opened.dispose()))
  const streams = new Set<string>(gate.operations.filter(isStream).map(({ id }) => id))
  const images = new Set<string>(gate.operations.flatMap(({ id, image }) => (image ? [id] : [])))

  return {
    access,
    /** Der Wert oder Grund für den Nutzer am Fenster; bei einem Strom sein erster Stand. */
    async window(operation: string, input: object): Promise<unknown> {
      const call = { operation, caller: owner, input }
      if (streams.has(operation)) {
        const first = await firstOf((signal) => gate.forWindow.subscribe({ ...call, signal }))
        return 'snapshot' in first ? first.snapshot : first
      }
      const answer = await gate.forWindow.answer(call)
      return 'value' in answer ? answer.value : answer
    },
    /** Dasselbe über die CLI mit einem Client-Token. */
    async cli(operation: string, input: object): Promise<unknown> {
      const lines: string[] = []
      const signals = { on: () => signals, off: () => signals, once: () => signals, removeListener: () => signals }
      const said = await runMinimapCli({
        argv: [
          ...operation.split('.'),
          JSON.stringify(input),
          ...(images.has(operation) ? ['--out', 'b'] : []),
          '--json'
        ],
        ...{ env: { MINIMAP_CLIENT_TOKEN: created.token }, cwd: U, locale: 'de', door: door.client },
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
      const reply = JSON.parse(lines[0] ?? String(said.stdout)) as { ok: boolean; reason?: string; result?: object }
      if (!reply.ok) return { reason: reply.reason }
      return streams.has(operation) ? (reply.result as { snapshot: unknown }).snapshot : reply.result
    }
  }
}
