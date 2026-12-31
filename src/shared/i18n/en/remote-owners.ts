import type { remoteOwners as German } from '../de/remote-owners'

export const remoteOwners: typeof German = {
  attach: 'Assign to an agent',
  release: 'Remove from agent',
  releaseOne: (title: string): string => `Remove from agent: ${title}`,
  attached: (title: string, agent: string): string => `“${title}” now belongs to ${agent}.`,
  attachedMany: (count: number, agent: string): string => `${count} sessions now belong to ${agent}.`,
  released: (title: string): string => `“${title}” no longer belongs to an agent.`,
  choose: 'Assign existing sessions',
  confirm: (count: number): string => (count ? `Assign ${count}` : 'Assign'),
  search: 'Search sessions',
  none: 'No session without an agent',
  noHit: 'No matches',
  closed: 'Project closed',
  noAgents: 'No agents in this project',
  unread: 'Agents not loaded',
  reason: {
    gone: 'This no longer exists.',
    closed: 'The project is closed.',
    'no-agent': 'This agent no longer exists.',
    taken: 'It belongs to another agent by now.',
    failed: 'Not saved.',
    offline: 'No connection. Not confirmed.'
  }
}
