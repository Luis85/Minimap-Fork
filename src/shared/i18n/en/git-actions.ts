import type { gitActions as German } from '../de/git-actions'

export const gitActions: typeof German = {
  admin: {
    addRemote: 'Add remote',
    renameRemote: 'Rename remote',
    setRemote: 'Change remote URL',
    removeRemote: 'Remove remote',
    deleteTag: 'Delete local tag',
    publishTag: 'Publish tag',
    warning: 'Changes local configuration or references. Removing a remote also removes its tracking branches.'
  },
  rewrite: {
    title: 'Rewrite local history?',
    start: 'Start rebase',
    warning: 'Commit IDs will change. Dropped commits leave the branch. Other working trees stay unchanged.',
    split: 'Split commit',
    splitHint: 'Reset the index to the parent commit. Changes remain in the working tree.',
    part: 'Commit staged part'
  },
  revision: {
    branch: 'Create branch',
    tag: 'Create tag',
    rename: 'Rename branch',
    'stash-files': 'Stash selection',
    'cherry-pick': 'Cherry-pick',
    revert: 'Revert commit',
    merge: 'Merge',
    rebase: 'Rebase',
    soft: 'Reset · Soft',
    mixed: 'Reset · Mixed',
    continue: 'Continue',
    abort: 'Abort',
    skip: 'Skip',
    done: 'Completed',
    command: 'Local Git action',
    name: 'New name',
    clean: 'This action needs a checked-out branch and a clean working tree.',
    hints: {
      branch: 'Creates the branch without checking it out.',
      tag: 'Creates an unsigned local tag.',
      rename: 'Renames the checked-out branch.',
      'stash-files': 'Stores the selected changes in a stash and removes them from the working tree.',
      'cherry-pick': 'Applies this change as a new commit. Git pauses on conflicts.',
      revert: 'Creates a commit that reverses this change.',
      merge: 'Merges the selected commit into the checked-out branch. Conflicts are possible.',
      rebase: 'Replays commits onto this base and changes commit IDs. Avoid rewriting shared history.',
      soft: 'Moves the branch. Keeps the index and working files. Check for published commits first.',
      mixed: 'Moves the branch and replaces the index. Keeps working files. Check for published commits first.',
      resume: 'Abort or skip can discard changes and conflict resolutions. Continue uses the staged resolution.'
    }
  },
  operations: {
    switch: (branch) => `Switch to “${branch}”?`,
    pull: (mode) => `Pull (${mode})?`,
    apply: (index) => `Apply stash ${index}?`,
    stash: 'Stash changes?',
    discard: (count) => (count === 1 ? 'Discard changes to one file?' : `Discard changes to ${count} files?`),
    abort: (operation) => `Abort ${operation}?`,
    continue: (operation) => `Continue ${operation}?`
  },
  previewUnavailable: {
    title: 'Session list unavailable',
    body: 'Minimap cannot preview the sessions here. The working folder will still be checked before the action runs.',
    action: 'Continue once'
  },
  installation: {
    ready: 'Git ready',
    missing: 'Git not found',
    'too-old': 'Git too old',
    unusable: 'Git cannot run',
    failed: 'Git check failed',
    check: 'Recheck',
    checking: 'Checking Git…',
    required: (minimum) => `Git ${minimum} or newer is required for development. Existing work remains accessible.`,
    install:
      'Install or update Git from git-scm.com and make sure git is on your PATH. Restart Minimap after changing PATH.',
    'no-repo': 'Folder without a Git repository',
    'no-commits': 'Repository without a first commit',
    untrusted: 'Git does not trust this repository. Check ownership and permissions.',
    unavailable: 'Repository unavailable'
  },
  unknownOccupancy: 'Git action stopped. Could not check who is using the working folder. Please try again.',
  reasons: {
    'changed-commit': 'The commit differs from the review. Check history before pushing.',
    'applied-kept': 'Applied. Stash kept. Do not apply again.',
    'applied-uncertain': 'Applied. Check the stash list before continuing. Do not apply again.',
    partial: 'Discard incomplete. Check the file list.',
    'no-destination': 'No push destination available. Check the configured remotes.',
    'index-recovery':
      'Commit interrupted. Check HEAD and the saved index.lock before continuing. Do not retry blindly.',
    'remote-recovery': 'Deletion uncertain. Check the remote branch and HEAD.lock after Git exits.',
    'deleted-locked': 'Branch deleted. Check the remaining HEAD.lock on the remote.',
    'remote-unsupported': 'Cannot lock the default branch. Check the remote.',
    tracking: 'Push succeeded. The upstream could not be set.',
    refused: 'Refused',
    busy: 'Already running',
    missing: 'No Git',
    worktree: 'Main folder only',
    failed: 'Failed',
    rejected: 'Push rejected',
    conflict: 'Conflicts',
    diverged: 'Diverged',
    'no-upstream': 'No upstream',
    'not-merged': 'Not merged',
    'local-changes': 'Changes in the way',
    uncertain: 'Outcome uncertain. Check the current state before retrying.',
    cancelled: 'Cancelled'
  },
  sessionsWorking: (count: number) =>
    count === 1 ? '1 session is working in this folder' : `${count} sessions are working in this folder`
}
