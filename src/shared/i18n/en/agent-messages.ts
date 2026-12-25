import type { agentMessages as German } from '../de/agent-messages'
import { callRefusals } from './call-refusals'

export const agentMessages: typeof German = {
  permissionQuestion: 'Approval needed. Allow the required access in Claude Code and try again.',
  handoffHeadings: {
    goal: 'Goal',
    source: 'Source',
    decisions: 'Decisions',
    context: 'Context and decisions',
    artifacts: 'Changed artifacts',
    questions: 'Open questions',
    nextStep: 'Next step'
  },
  jobOutcome: {
    resolve: 'End confirmed',
    complete: 'Completed',
    decline: 'Declined',
    block: 'Blocked',
    ask: 'Follow-up question',
    reassign: 'Reassigned'
  },
  shipped: {
    replies: {
      viewAndOffer: (view: string) => `${view}\n\nConnect a big brain: Settings › Providers.`,
      offer: 'Connect a big brain: Settings › Providers.',
      thoughtFailed: (reason: string) => `No result: ${reason}.`
    },
    closing: (count: number) =>
      count === 1 ? '1 thought of an agent will end.' : `${count} thoughts of agents will end.`,
    faults: {
      ...callRefusals,
      'signed-out': 'Signed out',
      offline: 'Offline',
      'rate-limited': 'Limit reached',
      'session-not-found': 'Session not found',
      'session-busy': 'Session in use',
      'permission-required': 'Permission needed',
      'invalid-result': 'Invalid result',
      'invalid-input': 'Internal error',
      'model-missing': 'Model missing',
      'model-without-tools': 'Model without tools',
      timeout: 'Time limit reached',
      canceled: 'Canceled',
      failed: 'Turn failed',
      unclear: 'Outcome unclear',
      interrupted: 'Interrupted by a restart',
      'chat-archived': 'Chat archived',
      'chat-missing': 'Chat missing',
      'answer-unconfirmed': 'Not confirmed'
    }
  }
}
