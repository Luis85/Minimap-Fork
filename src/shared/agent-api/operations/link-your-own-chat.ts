/**
 * „Den eigenen Chat verknüpfen“ (remote-control/238): Ein Agent sagt, woran er arbeitet. Eine Operation für verknüpfen,
 * lösen und auflisten; wie `chat.rename` nimmt sie keine Session, sie gilt immer dem Chat, dessen Token der Aufruf trägt.
 */
import * as v from 'valibot'
import { chatLink, linkRef, linkResult, linkWish, MAX_CHAT_LINKS } from '../../sessions/chat-links'
import { defineOperation } from '../define-operation'
import { PERMISSION_WAIT_MS } from './wake-your-own-chat'

/** Ein Ziel oder mehrere in einem Zug (remote-control/536). */
const oneOrMany = <T extends v.GenericSchema>(one: T) =>
  v.optional(v.union([one, v.pipe(v.array(one), v.minLength(1), v.maxLength(MAX_CHAT_LINKS))]))

export const chatLinks = defineOperation({
  id: 'chat.links',
  useCase: 'link-your-own-chat',
  access: 'view',
  callers: 'own-runs',
  effect: 'write',
  needsApp: true,
  input: v.strictObject({
    link: oneOrMany(linkWish),
    replace: v.optional(v.boolean()),
    unlink: oneOrMany(v.strictObject(linkRef))
  }),
  output: v.strictObject({
    links: v.array(chatLink),
    /** Was dem Verknüpfen im Weg steht; dann ist nichts geändert. */
    wouldReplace: v.optional(v.array(chatLink)),
    /** Je Ziel, wenn der Aufruf eine Liste nennt; gleiche Ziele einmal. */
    results: v.optional(v.array(linkResult)),
    /** Dateien des Projekts, die sich geändert haben, ab dem Projekt (265). */
    changed: v.optional(v.array(v.string()))
  }),
  reasons: {
    'no-own-chat': 'absent',
    'not-found': 'absent',
    'not-merged': 'absent',
    busy: 'other',
    conflict: 'conflict',
    'one-at-a-time': 'other',
    'too-many': 'other',
    'read-only': 'other',
    pending: 'other',
    declined: 'other',
    unavailable: 'other'
  },
  longestWaitMs: PERMISSION_WAIT_MS,
  description:
    'Links the chat you are running in to tickets, features, epics, pull requests and more, as many as belong to it, so ' +
    'the human finds the way from this chat to the work and back. It always means your own chat. Without input it ' +
    'lists the links. "link" adds and "unlink" removes: one target, or a list to do many in one call, also both lists ' +
    'at once. "kind" and "id": ticket "<area>/<number>" such as "remote-control/238", feature "<area>", epic "<id>", ' +
    'pull-request "<number>", branch "<name>", worktree "<path from the project>", work-context "<id>", only one you ' +
    `may read. A chat has at most ${MAX_CHAT_LINKS} links, and a list at most ${MAX_CHAT_LINKS} targets. New links ` +
    'stand beside the old ones; nothing is replaced, except that a chat has one work context: if it already has ' +
    'another one, that target changes nothing and "wouldReplace" names it; repeat the call with "replace": true. ' +
    '"working": true on a ticket says this chat works on it: only such a ticket is held against the Autopilot and ' +
    'shows that the chat needs the human. Leave it out for tickets you only plan, order or watch. To take it back, ' +
    'unlink the ticket and link it again. With a list, "results" has one entry per target with "outcome" (linked, ' +
    'unlinked, unchanged) or "reason"; one that fails leaves the others done. Links by the human ("by": "human") are ' +
    'only removed or replaced after the human said yes in this chat, and so is linking a work context this chat reads ' +
    'as a source; for a list the human gets one question, so put everything into one call. A link gives no rights ' +
    'and moves nothing on the board. Minimap keeps links on this computer and writes none into the project; only ' +
    'removing one that already stands in a ticket or spec changes that file, and "changed" names it. "state": done, ' +
    'merged, closed, or gone when the target no longer exists or, for a pull request, is no longer known here; "was" ' +
    'is its former id. not-found: no such target in this project. not-merged: it only exists in a worktree of this ' +
    'project so far; link it once it is merged. both: the target stands in link and in unlink. occupied: there is ' +
    'another work context. too-many: this chat has its most links; remove some first. busy: something else is being ' +
    'saved there; try again in a moment. conflict: copies of the pull request record in the worktrees of this project ' +
    'contradict each other; trying again does not help, tell the human. one-at-a-time: one target each in link and ' +
    'unlink; use a list for both at once. read-only: this chat may only read, and the link to remove stands in a file. ' +
    'pending: the human has not answered yet; call again with the same input before you end your turn. declined: they ' +
    'said no; do not ask again. no-own-chat: you do not run in a chat of Minimap. unavailable: it could not be read or ' +
    'saved.',
  example: {
    link: [
      { kind: 'ticket', id: 'remote-control/238', working: true },
      { kind: 'epic', id: 'phone' }
    ]
  }
})

/** Warum sich an den Verknüpfungen nichts änderte. */
export type LinkRefusal = keyof typeof chatLinks.reasons
