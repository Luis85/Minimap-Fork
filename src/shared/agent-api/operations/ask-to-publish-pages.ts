/**
 * „Berichte anlegen dürfen“ (remote-control/143): Ein Agent bittet in seinem eigenen Chat darum, dass die Chats seines
 * Projekts die Operationen `interactions.*` bekommen. Sie gehören der Erweiterung und fehlen, solange der Mensch sie nicht
 * erlaubt hat; darum fragt eine Operation des Kerns.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { PERMISSION_WAIT_MS } from './wake-your-own-chat'

export const chatRequestPages = defineOperation({
  id: 'chat.request-pages',
  useCase: 'ask-to-publish-pages',
  access: 'view',
  callers: 'own-runs',
  mcpTool: true,
  needsApp: true,
  effect: 'write',
  input: v.strictObject({}),
  output: v.strictObject({ allowed: v.literal(true) }),
  reasons: {
    'no-own-chat': 'absent',
    unavailable: 'other',
    pending: 'other',
    declined: 'other',
    'not-allowed': 'other'
  },
  longestWaitMs: PERMISSION_WAIT_MS,
  description:
    'Asks the human to let the chats of this project publish pages, such as progress reports, which they read in ' +
    'Minimap on the computer and on the phone. Call it when you want to show a report and have no interactions_* ' +
    'tools. allowed: use interactions_create (content.type "report" with key figures and tables; interactions_docs ' +
    'explains it), or content {type:"custom",package:"<folder with index.html>"} without question for a page to try, ' +
    'such as a clickable prototype under .scratch/<area>/prototype/<topic>, and interactions_update ' +
    'for a newer version of the same page; a card in this chat opens it. If the tools do not appear at once, they do with your next turn. The permission holds for every chat of this ' +
    'project and for nothing but its pages; the human can take it back. pending: they have not answered yet; call ' +
    'again before you end your turn, because an open question ends with it. declined: they said no; do not ask ' +
    'again. not-allowed: they switched it off; only they can switch it on again. no-own-chat: you do not run in a ' +
    'chat of Minimap. unavailable: the pages are switched off in this app.',
  example: {}
})

/** Warum es keine Erlaubnis gibt. */
export type RequestPagesRefusal = keyof typeof chatRequestPages.reasons
