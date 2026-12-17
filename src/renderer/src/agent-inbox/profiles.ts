import * as v from 'valibot'
import { agentSymbols, type InboxMark } from '../../../shared/agent-inbox/view-memory'
import { type InboxDiagnostic } from '../../../shared/agent-inbox/model'
import { profileIdSchema, type AgentProfile } from '../../../shared/agent-profiles/model'
import {
  inboxProfileEfforts,
  inboxProfileId,
  inboxProfileModels,
  type InboxProfileFields
} from '../../../shared/agent-inbox/profile-edit'
import { modelAliases, models } from '../../../shared/new-session'
import { FILE_REASONS, fileReasonText } from '../../../shared/file-problem'
import type { Messages } from '../../../shared/i18n'

const fileReason = v.picklist(FILE_REASONS)

export type ProfileDialog = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string; version: string }

export function modelChoice(value: string | undefined): (typeof inboxProfileModels)[number] {
  return (
    inboxProfileModels.find((model) => model === value) ??
    models.find((model) => modelAliases[model].model === value) ??
    'default'
  )
}

export function editableProfile(profile?: AgentProfile, repairId?: string): InboxProfileFields {
  if (!profile)
    return {
      provider: 'claude-code',
      capabilities: [],
      name: repairId ?? '',
      description: '',
      body: '',
      model: 'default',
      effort: 'default',
      activation: repairId ? 'disabled' : 'manual',
      capabilityProfile: 'read-only',
      allowedTargets: ['human:owner']
    }
  return {
    provider: profile.provider ?? 'claude-code',
    capabilities: profile.capabilities ?? [],
    name: profile.name,
    description: profile.description ?? '',
    body: profile.body ?? '',
    model: profile.provider === 'gemini' ? (profile.model ?? 'default') : modelChoice(profile.model),
    effort: inboxProfileEfforts.find((e) => e === profile.effort) ?? 'default',
    template: profile.template,
    activation: profile.activation,
    capabilityProfile: profile.capabilityProfile,
    allowedTargets: profile.allowedTargets.filter((target) => target !== 'agent:' + profile.id)
  }
}

export function profileProblem(reason: InboxDiagnostic['reason'], texts: Messages): string {
  return v.is(fileReason, reason) ? fileReasonText(reason, texts.failures.file) : texts.inboxProfile.diagnostics[reason]
}

export function invalidProfileName(entry: string): string {
  return entry.slice(entry.lastIndexOf('/') + 1).replace(/\.md$/, '')
}

export function repairableProfile(diagnostic: InboxDiagnostic): string | undefined {
  const name = invalidProfileName(diagnostic.entry)
  return v.is(profileIdSchema, name) && diagnostic.reason !== 'outside' ? name : undefined
}

export function profileTargets(
  id: string | undefined,
  fields: InboxProfileFields,
  profiles: readonly AgentProfile[],
  owner: string
) {
  const choices = new Map<string, string>([['human:owner', owner]])
  for (const profile of profiles) choices.set(`agent:${profile.id}`, profile.name)
  for (const target of fields.allowedTargets) {
    if (!choices.has(target)) choices.set(target, target)
  }
  choices.delete(`agent:${id ?? inboxProfileId(fields.name)}`)
  return Array.from(choices, ([value, label]) => ({ value, label }))
}

export function agentMark(id: string, mailbox: boolean): InboxMark {
  const sum = [...id].reduce((n, c) => n + c.charCodeAt(0), 0)
  return { symbol: mailbox ? '◆' : agentSymbols[sum % agentSymbols.length]!, accent: 'neutral' }
}
export function displayState(
  agent: AgentProfile,
  paused: boolean,
  busy: boolean,
  offline: boolean
): keyof Messages['inboxProfile']['availability'] {
  if (agent.provider === 'mailbox') return 'mailbox'
  if (agent.activation === 'disabled') return 'disabled'
  if (busy) return 'busy'
  if (paused) return 'paused'
  if (offline) return 'offline'
  return agent.activation === 'manual' ? 'manual' : 'available'
}
