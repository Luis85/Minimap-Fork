/** Freigaben auf der Handyseite (Teil von `remote.ts`): der Satz, mit dem eine beginnt, und ihre Antworten. */
export const remoteAsks = {
  command: 'Run this command?',
  write: (name: string): string => `Write “${name}”?`,
  edit: (name: string): string => `Change “${name}”?`,
  files: 'Change these files?',
  tool: (name: string): string => `Use the tool “${name}”?`,
  toolFrom: (name: string, server: string): string => `Use the tool “${name}” from “${server}”?`,
  branch: 'Start a new chat from this one?',
  byAgent: 'Text by the agent',
  begin: 'Start chat',
  forChat: 'Allow for this chat',
  forProject: 'Allow for this project',
  halt: 'Stop the run',
  more: (count: number): string => `${count} more`,
  allowed: 'Allowed',
  denied: 'Denied',
  allAllowed: 'Everything allowed',
  replied: 'Reply sent',
  rest: (lines: number): string => (lines === 1 ? '1 more line' : `${lines} more lines`)
}
