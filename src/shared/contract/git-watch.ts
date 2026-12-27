/**
 * Stand und Typ der Ströme `git.watch-branch`, `git.watch-checkout` und `git.watch-worktrees` (git/12). Die Oberfläche
 * nimmt nur die Typen: Ihr Kern importiert die Erweiterung Git nicht, und die Schemas blieben sonst im Einstieg.
 */
import * as v from 'valibot'
import type { AgentStream } from '../agent-api/define-operation'
import { WORKTREE_SUPPORT } from '../git/worktrees'
import { checkoutState, worktreeList } from './git'

export const nothingAsked = v.strictObject({})

/** Der Branch, ohne ausgecheckten der kurze Commit; `null` ohne Repository. */
export const watchedBranch = v.object({ branch: v.nullable(v.string()) })

/** Der Zustand; `null` ohne Repository, ohne nutzbares Git oder wenn Git nichts Lesbares sagt. */
export const watchedCheckout = v.object({ checkout: v.nullable(checkoutState) })

/** Die Worktrees und ob es hier welche geben kann: `none` heißt kein Git oder nicht der Hauptordner des Repositorys. */
export const watchedWorktrees = v.object({ support: v.picklist(WORKTREE_SUPPORT), worktrees: worktreeList })

type Watch<
  Id extends `${string}.${string}`,
  State extends AgentStream['snapshot'],
  Reason extends string
> = AgentStream<Id, typeof nothingAsked, State, State, Reason>
export type GitBranchStream = Watch<'git.watch-branch', typeof watchedBranch, never>
export type GitCheckoutStream = Watch<'git.watch-checkout', typeof watchedCheckout, never>
export type GitWorktreesStream = Watch<'git.watch-worktrees', typeof watchedWorktrees, 'git-failed'>
