/** Die Variablen eines Worktrees (worktree-management/10); ohne Worktree ohne Wert, also leer. */
import type { TemplateVariable } from './types'

export const worktreeVariables: readonly TemplateVariable[] = [
  {
    id: 'worktree',
    names: { de: 'worktree', en: 'worktree' },
    description: 'worktree',
    context: 'worktree',
    uses: [{ use: 'worktree' }],
    resolve: ({ worktree }) => worktree?.name
  },
  {
    id: 'branch',
    names: { de: 'branch', en: 'branch' },
    description: 'branch',
    context: 'worktree',
    uses: [{ use: 'worktree' }],
    resolve: ({ worktree }) => worktree?.branch
  },
  {
    id: 'base',
    names: { de: 'base', en: 'base' },
    description: 'base',
    context: 'worktree',
    uses: [{ use: 'worktree' }],
    resolve: ({ worktree }) => worktree?.base
  }
]
