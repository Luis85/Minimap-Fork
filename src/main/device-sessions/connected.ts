/**
 * Dieselbe Freigabe, wie sie ein Gerät sieht: Was eine Operation hat, geht mit seinem Token über das Tor, der Rest durch
 * `deviceWays`. Ohne Token erkennt sie niemanden und gibt nichts heraus.
 */
import * as v from 'valibot'
import type { RemoteAction, RemoteReceipt } from '../../shared/remote'
import { roadmapRead } from '../../shared/agent-api/operations/read-the-roadmap'
import { remoteRoadmap } from '../../shared/remote/roadmap'
import { routineReply } from '../../shared/remote/routines'
import { remoteAssigned } from '../../shared/remote/agent-sessions'
import { remoteAnswered } from '../../shared/remote/question'
import type { DeviceConnection, DeviceGate, DeviceTargets } from '../ports/device-gate'
import type { DevicePulls } from '../ports/device-pulls'
import type { PairedDevice, PairedDevices, RemoteChat } from '../ports/remote-control'
import { checkClient, grantClient, pullClient, sessionClient, startClient, writeClient } from '../agent-api'
import { deviceWays, isBesideGate, type BesideGate } from './ways'

interface Shared {
  /** Die Kennung der Freigabe. */
  id: string
  current: () => boolean
  gate: DeviceGate | undefined
  devices: Pick<PairedDevices, 'recognize'> | undefined
  /** Was das Tor über Sessions und Projekte erfährt; Projekte nennt es nur, solange die Freigabe läuft. */
  targets: Omit<DeviceTargets, 'pulls' | 'sessions'>
  backend: Pick<RemoteChat, 'list' | 'read' | 'earlier' | 'watch'>
  beside: BesideGate
  /** Führt eine Aktion ohne Operation aus; `device` nennt das Gerät neu. */
  actBeside: (
    input: RemoteAction,
    authorized: () => boolean,
    device: () => PairedDevice | undefined
  ) => Promise<RemoteReceipt>
  pulls: { backend: DevicePulls; available: () => boolean }
  kind: Parameters<typeof sessionClient>[2]
  /** Ob der Autopilot den Pull Request dieser Session hat. */
  isHeld: (id: string) => Promise<boolean>
  /** Ob in den laufenden Auftrag dieses Chats noch etwas hineingeht. */
  canSteer: (id: string) => boolean
}

/** Was das Tor selbst ablehnt: Sein Projekt ging gerade zu, sonst ist für das Gerät etwas weg. */
const gateRefusal = (reason?: string) => (reason === 'no-window' ? ('closed' as const) : ('gone' as const))

export function connectedChats(shared: Shared): RemoteChat {
  const { current, targets, backend, pulls } = shared
  function withToken(token: string): RemoteChat {
    return connected(shared.gate?.(token, { ...targets, pulls: pulls.backend, sessions: backend }), token)
  }
  function connected(connection?: DeviceConnection, token = ''): RemoteChat {
    const device = () => (current() ? shared.devices?.recognize(token) : undefined)
    const ways = deviceWays(shared.beside, device)
    const atGate = writeClient(connection, (id) => {
      if (targets.isTerminal?.(id)) return 'remote.input'
      return shared.canSteer(id) ? 'sessions.steer' : 'sessions.send'
    })
    return sessionClient(
      connection,
      {
        ...backend,
        ...ways,
        withToken,
        id: shared.id,
        current,
        starts: startClient(connection),
        grants: grantClient(connection),
        checks: checkClient(connection),
        pulls: { ...pullClient(connection, pulls.available, pulls.backend), ...ways.pulls },
        show: async (sight) => {
          const reply = await connection?.call('remote.report-view', sight)
          return !!reply && !('reason' in reply)
        },
        markRead: async (seen) => {
          const reply = await connection?.call('remote.mark-read', seen)
          return !!reply && !('reason' in reply)
        },
        answer: async (order) => {
          const reply = await connection?.call('remote.answer-question', order)
          if (reply && !('reason' in reply)) return v.parse(remoteAnswered, reply.value)
          // Was das Tor selbst ablehnt, etwa nach einem Entzug, ist für das Gerät weg.
          const refused = v.safeParse(remoteAnswered, reply)
          return refused.success ? refused.output : { reason: 'gone' }
        },
        roadmap: async (project) => {
          const answer = await connection?.call(roadmapRead.id, { project })
          if (!answer) return undefined
          const read = v.safeParse(remoteRoadmap, 'reason' in answer ? answer : answer.value)
          return read.success ? read.output : undefined
        },
        routines: async (order) => {
          const reply = await connection?.call('remote.routines', order)
          return reply && !('reason' in reply) ? v.parse(routineReply, reply.value) : { reason: 'unavailable' }
        },
        assign: async (order) => {
          const reply = await connection?.call('remote.assign-agent', order)
          if (reply && !('reason' in reply)) return {}
          const refused = v.safeParse(remoteAssigned, reply)
          return refused.success && refused.output.reason ? refused.output : { reason: gateRefusal(reply?.reason) }
        },
        // Dem Autopiloten in seinem Pull Request redet niemand dazwischen; für Chats fragt das ihr Schreibweg am Tor.
        send: async (id, ...message) =>
          targets.isTerminal?.(id) && device() && (await shared.isHeld(id))
            ? { reason: 'handed' }
            : atGate.send(id, ...message),
        act: (input, authorized) =>
          isBesideGate(input.decision)
            ? ways.act(input, input.decision, authorized, (allowed) => shared.actBeside(input, allowed, device))
            : atGate.act(input, authorized)
      },
      shared.kind
    )
  }
  return connected()
}
