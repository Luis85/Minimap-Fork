/**
 * „Den eigenen Chat verknüpfen“ (remote-control/238): Ein Agent sagt, woran er arbeitet. Eine Operation für verknüpfen,
 * lösen und auflisten; wie `chat.rename` nimmt sie keine Session, sie gilt immer dem Chat, dessen Token der Aufruf trägt.
 */
import * as v from 'valibot'
import { chatLink, linkRef } from '../../sessions/chat-links'
import { defineOperation } from '../define-operation'
import { PERMISSION_WAIT_MS } from './wake-your-own-chat'

const target = v.strictObject(linkRef)

export const chatLinks = defineOperation({
  id: 'chat.links',
  useCase: 'link-your-own-chat',
  access: 'view',
  callers: 'own-runs',
  effect: 'write',
  needsApp: true,
  input: v.strictObject({ link: v.optional(target), replace: v.optional(v.boolean()), unlink: v.optional(target) }),
  output: v.strictObject({
    links: v.array(chatLink),
    /** Was dem Verknüpfen im Weg steht; dann ist nichts geändert. */
    wouldReplace: v.optional(v.array(chatLink)),
    /** Dateien des Projekts, die das Ersetzen ändern würde und die sich geändert haben, ab dem Projekt (265). */
    wouldChange: v.optional(v.array(v.string())),
    changed: v.optional(v.array(v.string()))
  }),
  reasons: {
    'no-own-chat': 'absent',
    'not-found': 'absent',
    'not-merged': 'absent',
    busy: 'other',
    conflict: 'conflict',
    'one-at-a-time': 'other',
    'read-only': 'other',
    pending: 'other',
    declined: 'other',
    unavailable: 'other'
  },
  longestWaitMs: PERMISSION_WAIT_MS,
  description:
    'Links the chat you are running in to what you work on, so the human finds the way from this chat to the work and ' +
    'back. It always means your own chat. Without input it lists the links. "link" adds one, "unlink" removes one, ' +
    'not both at once. "kind" and "id": ticket "<area>/<number>" such as "remote-control/238", feature "<area>", epic ' +
    '"<id>", pull-request "<number>", branch "<name>", worktree "<path from the project>", work-context "<id>", only ' +
    'one you may read. A chat has one ticket or feature and one work context: if it already has another one, nothing ' +
    'changes and "wouldReplace" names it; repeat the call with "replace": true to replace it. Links by the human ' +
    '("by": "human") are only removed or replaced after the human said yes in this chat, and so is linking a work ' +
    'context this chat reads as a source. A link gives no rights and ' +
    'moves nothing on the board. Minimap keeps links on this computer and writes none into the project; only removing ' +
    'one that already stands in a ticket or spec changes that file: "wouldChange" names it before you replace, ' +
    '"changed" afterwards. "state": done, merged, closed, or gone when the target no longer exists or, for a ' +
    'pull request, is no longer known here; "was" is ' +
    'its former id. not-found: no such target in this project. not-merged: it only exists in a worktree of this ' +
    'project so far; link it once it is merged. busy: something else is being saved there; try again in a moment. ' +
    'conflict: copies of the pull request record in the worktrees of this project contradict each other; trying again ' +
    'does not help, tell the human. one-at-a-time: link and unlink in one call. read-only: ' +
    'this chat may only read, and the link to remove stands in a file. pending: the human has not ' +
    'answered yet; call again with the same input before you end your turn. declined: they said no; do not ask ' +
    'again. no-own-chat: you do not run in a chat of Minimap. unavailable: it could not be read or saved.',
  example: { link: { kind: 'ticket', id: 'remote-control/238' } }
})

/** Warum sich an den Verknüpfungen nichts änderte. */
export type LinkRefusal = keyof typeof chatLinks.reasons
