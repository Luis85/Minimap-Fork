/**
 * „Aus dem eigenen Chat abzweigen“ (remote-control/211): Ein Agent lagert eine größere Aufgabe in einen neuen Chat mit
 * eigenem Worktree aus und arbeitet weiter. Wie `chat.rename` nimmt die Operation keine Session: Der Ursprung ist immer
 * der Chat, dessen Token der Aufruf trägt. Vor dem Start fragt der Chat den Menschen, darum genügt die Stufe „Ansicht“.
 */
import * as v from 'valibot'
import { MAX_NAME } from '../../contract/values'
import { defineOperation } from '../define-operation'
import { chatRename } from './name-your-own-chat'

/** So viele Zweige eines Chats, die sein Agent begann, arbeiten höchstens zugleich. */
export const MAX_RUNNING_BRANCHES = 3
/** So lange wartet ein Aufruf auf den Menschen und den Start; danach antwortet er `pending`. */
export const BRANCH_WAIT_MS = 30_000
const MAX_TASK = 20_000

export const chatBranch = defineOperation({
  id: 'chat.branch',
  useCase: 'branch-your-own-chat',
  access: 'view',
  callers: 'own-runs',
  mcpTool: true,
  effect: 'write',
  needsApp: true,
  input: v.strictObject({
    task: v.pipe(v.string(), v.regex(/\S/), v.maxLength(MAX_TASK)),
    name: v.optional(chatRename.input.entries.name)
  }),
  output: v.strictObject({ chat: v.string(), name: v.optional(v.string()) }),
  reasons: {
    'no-own-chat': 'absent',
    pending: 'other',
    declined: 'other',
    'read-only': 'other',
    'is-branch': 'other',
    'too-many-branches': 'other',
    'no-worktree': 'absent',
    unavailable: 'other'
  },
  longestWaitMs: BRANCH_WAIT_MS,
  description:
    'Starts a new chat that branches off the chat you are running in and works on a task there, in its own git ' +
    'worktree, while you go on here. Use it for a larger, self-contained task that would block this conversation, not ' +
    'for small steps you can do yourself. "task" is the first message of the new chat. The new chat knows this ' +
    'conversation only up to your last finished answer, nothing you found out or decided in the current turn, and it ' +
    'does not see uncommitted changes: put everything it needs into the task (goal, relevant files, decisions, what ' +
    `done means). "name" is an optional one-line title of up to ${MAX_NAME} characters. The human is asked first and ` +
    'sees the task. The result does not come back to you by itself. The same task never starts twice from this chat. ' +
    'pending: the human has not answered yet or the chat is still starting; call again with exactly the same input to ' +
    'learn the outcome, and do so before you end your turn, because an open question ends with it. declined: the human ' +
    'said no; do not ask again. read-only: this chat may only read. is-branch: this chat was itself started by an ' +
    `agent and cannot branch. too-many-branches: ${MAX_RUNNING_BRANCHES} chats you started are still working. ` +
    'no-worktree: no worktree could be prepared, so nothing was started. no-own-chat: you do not run in a chat of ' +
    'Minimap. unavailable: it could not be started, for example because the provider is signed out or the project is ' +
    'closed.',
  example: { task: 'Write unit tests for src/date.ts. Done when npm test passes.', name: 'Date tests' }
})

/** Warum kein Zweig begann. */
export type BranchRefusal = keyof typeof chatBranch.reasons
