export type Changes = { state: 'known'; paths: ReadonlySet<string> } | { state: 'no_git' | 'unknown_revision' }

export function changedSince(root: string, revision: string): Promise<Changes>
