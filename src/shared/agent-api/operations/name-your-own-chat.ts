/**
 * „Den eigenen Chat benennen“ (remote-control/127): Der Mensch bittet einen Chat, sich umzubenennen, und der Agent tut
 * es selbst. Die Operation nimmt keine Session: Sie gilt immer dem Chat, dessen Token der Aufruf trägt. Darum genügt
 * die Stufe „Ansicht“, die jeder eigene Lauf ohne Rückfrage hat; fremde Sessions benennt `sessions.rename` (sessions/73).
 */
import * as v from 'valibot'
import { MAX_NAME } from '../../contract/values'
import { defineOperation } from '../define-operation'

/** Eine Zeile ohne Umbruch. Ohne Flags, damit das Muster ins JSON-Schema des Werkzeugs passt. */
const ONE_LINE = /^[^\r\n\u0085\u2028\u2029]*$/

export const chatRename = defineOperation({
  id: 'chat.rename',
  useCase: 'name-your-own-chat',
  access: 'view',
  callers: 'own-runs',
  mcpTool: true,
  effect: 'write',
  needsApp: true,
  input: v.strictObject({ name: v.pipe(v.string(), v.regex(/\S/), v.maxLength(MAX_NAME), v.regex(ONE_LINE)) }),
  output: v.strictObject({ name: v.string() }),
  reasons: { 'no-own-chat': 'absent', unavailable: 'other' },
  description:
    'Renames the chat you are running in, in Minimap on the computer and on the phone. Use it only when the human ' +
    'asks you to rename this chat, never on your own initiative. It always means your own chat; there is no way to ' +
    `name another one. "name" is one line of 1 to ${MAX_NAME} characters; a few words are best. no-own-chat: you do ` +
    'not run in a chat of Minimap, for example in a terminal. unavailable: the name could not be saved.',
  example: { name: 'Projektleitung' }
})
