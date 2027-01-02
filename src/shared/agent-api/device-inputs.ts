/** Die Geräteansichten von E200. Der Aufrufer kennt nur Kennungen der Freigabe, keine lokalen Ordner. */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { decidedRequest } from '../workflows/grant-requests'
import { remoteAction, remoteCommand, remoteStart, remoteTerminalKey, remoteTerminalText } from '../remote'
import { pastFrom, remoteArrangement } from '../remote/pulls'
import { remoteRanking } from '../remote/ranking'
import {
  checkOrderEntries,
  commitHash,
  remoteAccessDecision,
  remoteCheckOrder,
  remoteCheckGroupOrder
} from '../remote/checks'
import { remotePullCheckOrder } from '../remote/pull-checks'
import { remotePullTicketsOrder } from '../remote/pull-tickets'
import { remoteAssignment } from '../remote/agent-sessions'
import { remoteAnswer } from '../remote/question'
import { remoteSeen } from '../remote/seen'
import { routineOrder } from '../remote/routines'
import { remoteSight } from '../remote/sight'

const profile = v.strictObject({})
const session = sessionIdSchema
const one = v.strictObject({ session })
const before = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(999_999_999))
const { id: _id, ...command } = remoteCommand.entries
const { sequence, prompt } = command
const message = v.strictObject({ session, ...command })
const action = v.pipe(
  v.strictObject({ session, action: remoteAction }),
  v.check((input) => input.action.id === input.session)
)
const project = remoteStart.entries.project
const inProject = v.strictObject({ project })

// Dieselben Tasten und derselbe wörtliche Text wie auf der Handyseite.
const terminalInput = v.pipe(
  v.strictObject({
    session,
    sequence,
    kind: v.picklist(['prompt', 'key', 'text']),
    prompt: v.optional(prompt),
    key: v.optional(remoteTerminalKey),
    text: v.optional(remoteTerminalText)
  }),
  v.check(
    (input) =>
      input[input.kind] !== undefined &&
      ['prompt', 'key', 'text'].filter((key) => Object.hasOwn(input, key)).length === 1
  ),
  v.transform(({ session, sequence, kind, prompt, key, text }) => {
    if (kind === 'prompt') return { session, sequence, kind, prompt: prompt! } as const
    if (kind === 'key') return { session, sequence, kind, key: key! } as const
    return { session, sequence, kind, text: text! } as const
  })
)

export const deviceInputs = Object.freeze({
  'sessions.list': profile,
  'sessions.watch': profile,
  'remote.projects': profile,
  'sessions.get': one,
  'sessions.read': v.strictObject({ session, before }),
  'sessions.timeline': one,
  'sessions.send': message,
  'sessions.steer': message,
  'remote.grants': inProject,
  'remote.decide-grant': v.strictObject({ ...decidedRequest, project, confirmed: v.literal(true) }),
  'remote.checks': v.strictObject({ project, pull: checkOrderEntries.pull }),
  'remote.check-content': v.strictObject({ project, name: checkOrderEntries.name, pull: checkOrderEntries.pull }),
  'remote.check-document': v.strictObject({
    project,
    name: checkOrderEntries.name,
    pull: checkOrderEntries.pull,
    commit: commitHash
  }),
  'remote.order-check': remoteCheckOrder,
  'remote.save-check-group': remoteCheckGroupOrder,
  'remote.access-requests': inProject,
  'remote.decide-access': remoteAccessDecision,
  // `past`: statt der offenen eine Seite der erledigten, ab dieser Stelle. `features`: dazu Epics und Features.
  'pull-requests.list': v.strictObject({
    project,
    past: v.exactOptional(pastFrom),
    features: v.exactOptional(v.literal(true))
  }),
  'pull-requests.inspect': v.strictObject({
    project,
    id: project,
    /** Nur dieser Teil; ohne Angabe beides. */
    part: v.exactOptional(v.picklist(['details', 'sessions'])),
    /** Statt dessen nur dieses seiner Tickets, mit seinem Pfad im Projekt. */
    ticket: v.exactOptional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(1024)))
  }),
  'remote.arrange-pull': v.strictObject({ project, ...remoteArrangement.entries }),
  'remote.change-pull-check': v.strictObject({ project, order: remotePullCheckOrder }),
  'remote.link-pull-tickets': v.strictObject({ project, order: remotePullTicketsOrder }),
  'remote.rank-backlog': remoteRanking,
  'remote.report-view': remoteSight,
  'remote.mark-read': remoteSeen,
  'remote.answer-question': remoteAnswer,
  'remote.routines': routineOrder,
  'roadmap.read': inProject,
  'remote.assign-agent': remoteAssignment,
  'remote.screen': one,
  'remote.input': terminalInput,
  'sessions.answer': v.pipe(
    action,
    v.check(({ action: { decision } }) => ['approve', 'approve-session', 'deny', 'reply'].includes(decision))
  ),
  'sessions.interrupt': v.pipe(
    action,
    v.check(({ action: { decision } }) => decision === 'interrupt')
  ),
  'sessions.start': v.strictObject({ ...remoteStart.entries, kind: v.literal('native') }),
  'providers.connection': inProject,
  'providers.capabilities': inProject
})

type DeviceOperationId = keyof typeof deviceInputs

export function deviceInput(id: string): v.GenericSchema | undefined {
  return Object.hasOwn(deviceInputs, id) ? deviceInputs[id as DeviceOperationId] : undefined
}
