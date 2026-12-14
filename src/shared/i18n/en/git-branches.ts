import type { GitBranchesMessages } from '../de/git-branches'

/** Branches in der Git-Leiste (git-integration/11, I11, I12, I17–I19, I24, I25). */
export const gitBranches: GitBranchesMessages = {
  menuButton: 'Branch menu',
  remoteBranches: 'Remote branches',
  remoteCount: (count: number) => `origin ${count}`,
  newBranch: 'New branch …',
  localHeading: 'Local',
  noLocal: 'No local branches.',
  inWorktree: (name: string) => `in worktree ${name}`,
  deleteBranchLabel: (name: string) => `Delete ${name}`,
  deleteDisabledCurrent: 'Checked out',
  deleteDisabledWorktree: (name: string) => `In worktree ${name}`,
  switchQuestion: {
    title: (branch: string) => `Switch to ${branch}?`,
    action: 'Switch'
  },
  stashSwitch: {
    title: (branch: string) => `Switch to ${branch}?`,
    body: (from: string | null) =>
      from
        ? `Uncommitted changes block the switch. Stash them for “${from}” and switch?`
        : 'Uncommitted changes block the switch. Stash them and switch?',
    action: 'Stash & switch',
    stashMessage: (from: string | null) => (from ? `Minimap: Switch from ${from}` : 'Minimap: Switch')
  },
  restoreStash: {
    title: 'Apply stash again?',
    body: (index: number, label: string, branch: string) =>
      `Apply and drop “${label}” (stash@{${index}}) on “${branch}”?`,
    action: 'Apply and drop'
  },
  create: {
    title: 'New branch',
    from: 'From',
    nameLabel: 'Name',
    namePlaceholder: 'feature/…',
    invalidName: 'Invalid branch name.',
    submit: 'Create and switch',
    running: 'Creating …'
  },
  deleteLocal: {
    title: (branch: string) => `Delete ${branch}?`,
    body: (branch: string) => `The local branch “${branch}” will be deleted (git branch -d).`,
    action: 'Delete',
    notMergedTitle: (branch: string) => `${branch} is not merged`,
    notMergedBody: (branch: string) =>
      `The branch “${branch}” has unmerged commits. Deleting it with git branch -D will lose them.`,
    notMergedAction: 'Delete anyway (-D)'
  },
  remote: {
    title: 'Remote branches',
    remoteName: 'origin',
    count: (count: number) => (count === 1 ? '1 branch' : `${count} branches`),
    fetch: 'Fetch',
    empty: 'No branches on origin.',
    columns: {
      branch: 'Branch',
      local: 'Local',
      lastCommit: 'Last commit',
      actions: 'Actions'
    },
    checkout: 'Checkout',
    delete: 'Delete',
    defaultLocked: 'Default branch of origin',
    deleteTitle: (name: string) => `Delete origin/${name}?`,
    deleteBody: (commitInfo: string, localBranch: string | null) =>
      localBranch
        ? `Last commit: ${commitInfo}. Local branch “${localBranch}” stays without upstream.`
        : `Last commit: ${commitInfo}. The branch will be deleted on origin.`,
    deleteAction: 'Delete on origin'
  },
  outcome: (word: string) => `Branch: ${word}`
}
