import type { InboxRight } from '../../shared/agent-inbox/access'
import type { PublicationRequest } from './publication'
import type { ToolCall } from './mcp-tools'
import type { Session } from './mcp-scope'
import { invalid, missing, unauthorized } from './mcp-scope'
import { visible } from './mcp-read'
import { messagesFor } from '../../shared/i18n'
import { relativePath } from '../../shared/workflow/paths'
import { createInboxScanner } from './scan'
import { authenticate } from './mcp-scope'

type Write = Extract<ToolCall, { name: 'send_message' | 'delegate' | 'reply' | 'ask_human' }>
type Task = Extract<Write, { name: 'delegate' }>['arguments']
type Plan = { command: PublicationRequest; parent?: string }

function handoff(task: Task) {
  const titles = messagesFor('en').inbox.handoffHeadings
  const sections = [
    [titles.goal, task.goal],
    [titles.source, task.source],
    [titles.decisions, task.decisions.join('\n') || '–'],
    [titles.artifacts, task.artifacts.join('\n') || '–'],
    [titles.questions, task.open_questions.join('\n') || '–'],
    [titles.nextStep, task.next_step]
  ]
  return sections.map(([title, text]) => '## ' + title + '\n' + text).join('\n\n')
}

function plan(session: Session, call: Write): Plan | typeof missing | typeof invalid {
  const { actor, peer } = session
  const common = { actor, inboxId: peer.id, idempotencyKey: call.arguments.idempotency_key, references: [] }
  const threads = visible(session)
  if (call.name === 'reply') {
    const { parent_id, body, expects_response, claim_id } = call.arguments
    const parent = threads.flatMap((t) => t.messages).find((m) => m.id === parent_id && m.to.includes(actor))
    if (!parent) return missing
    return {
      parent: parent.id,
      command: {
        ...common,
        threadId: parent.threadId,
        body,
        to: [parent.from],
        kind: 'response',
        expectsResponse: expects_response,
        replyTo: parent.id,
        correlationId: parent.correlationId,
        ...(claim_id ? { executionId: claim_id, terminal: true } : {})
      }
    }
  }
  const { thread_id } = call.arguments
  if (thread_id && !threads.some((t) => t.id === thread_id)) return missing
  const base = { ...common, threadId: thread_id, context: call.arguments.context }
  if (call.name === 'ask_human') {
    const { reason, impact, question, options, recommendation } = call.arguments
    return {
      command: {
        ...base,
        kind: 'decision_request',
        body: recommendation ? question + '\n\n' + recommendation : question,
        expectsResponse: true,
        to: ['human:owner'],
        question: { reason, impact, options }
      }
    }
  }
  const { title, to, references } = call.arguments
  if (!thread_id && !title) return invalid
  const destinations = {
    ...base,
    title,
    to,
    references,
    round: to.length > 1,
    mode: to.length > 1 ? 'round' : 'addressed'
  } as const
  if (call.name === 'send_message') {
    const { kind, body, expects_response } = call.arguments
    if (kind === 'status' && expects_response) return invalid
    return { command: { ...destinations, kind, body, expectsResponse: expects_response } }
  }
  const { parent_id, artifacts } = call.arguments
  if (artifacts.some((path) => !relativePath(path))) return invalid
  const parent = threads.flatMap((t) => t.messages).find((m) => m.id === parent_id)
  if (parent_id && !parent) return missing
  if (parent && thread_id && parent.threadId !== thread_id) return invalid
  return {
    command: {
      ...destinations,
      kind: 'handoff',
      body: handoff(call.arguments),
      expectsResponse: true,
      ...(parent ? { correlationId: parent.correlationId, replyTo: thread_id ? parent.id : null } : {}),
      references: [...references, ...artifacts.map((path) => ({ kind: 'artifact' as const, path }))]
    }
  }
}

function rights(command: PublicationRequest) {
  const required: InboxRight[] = ['send']
  if (!command.threadId) required.push('create')
  if (command.kind === 'handoff' || command.kind === 'assignment') required.push('delegate')
  if (command.expectsResponse && command.to.some((to) => to !== 'human:owner')) required.push('activate')
  if (command.round) required.push('round')
  return required
}

export async function publish(session: Session, call: Write) {
  const { parts, peer, actor, grant } = session
  const result = plan(session, call)
  if ('reason' in result) return result
  const { command, parent } = result
  const required = rights(command)
  const allowed = (current: Session) => required.every((right) => current.permits(right, command.to))
  if (!allowed(session)) return unauthorized
  async function live() {
    if (
      command.executionId &&
      parent &&
      !(await parts.claims.owns(peer, actor, peer.principalId, command.executionId, parent))
    )
      return false
    const scan = await createInboxScanner(parts.files, peer.root)()
    if (!scan.complete) return false
    const current = authenticate(parts, peer, scan)
    return 'value' in current && current.value.grant.generation === grant.generation && allowed(current.value)
  }
  const written = await parts.coordinator.publish(peer.context, command, live)
  if ('reason' in written) return written
  return {
    value: {
      thread_id: written.threadId,
      message_id: written.messageId,
      published: true,
      deliveries: command.to.map((recipient) => ({ recipient, state: 'pending_reconciliation' })),
      ...(call.name === 'ask_human' ? { action_id: written.messageId } : {})
    }
  }
}
