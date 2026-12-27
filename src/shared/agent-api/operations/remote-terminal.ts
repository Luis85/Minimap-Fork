/** Ein gekoppeltes Gerät folgt dem Terminal und schreibt gegen die zuletzt gesehene Fassung (agenten-zugriff/60). */
import * as v from 'valibot'
import { sessionIdSchema } from '../../brands'
import { remoteCommand, remoteTerminalKey, remoteTerminalText, remoteView, type RemoteInputRefusal } from '../../remote'
import { defineOperation, type OwnReasonClass } from '../define-operation'

const terminal = {
  useCase: 'remote-terminal',
  callers: 'device',
  needsApp: true,
  reasons: {
    gone: 'absent',
    closed: 'other',
    changed: 'conflict',
    busy: 'other',
    unsuited: 'other',
    command: 'other',
    failed: 'other'
  } satisfies Record<RemoteInputRefusal, OwnReasonClass>
} as const

export const remoteScreen = defineOperation({
  ...terminal,
  id: 'remote.screen',
  kind: 'stream',
  access: 'see',
  effect: 'read',
  input: v.strictObject({ session: sessionIdSchema }),
  snapshot: remoteView,
  change: remoteView,
  description:
    'Follow a terminal from a paired device. The initial screen and each update include a sequence for input.'
})

const target = { session: sessionIdSchema, sequence: remoteCommand.entries.sequence }

export const remoteInput = defineOperation({
  ...terminal,
  id: 'remote.input',
  access: 'control',
  effect: 'write',
  input: v.variant('kind', [
    v.strictObject({ ...target, kind: v.literal('prompt'), prompt: remoteCommand.entries.prompt }),
    v.strictObject({ ...target, kind: v.literal('key'), key: remoteTerminalKey }),
    v.strictObject({ ...target, kind: v.literal('text'), text: remoteTerminalText })
  ]),
  output: v.strictObject({}),
  description:
    'Send a prompt, key or literal text from a paired device. If the screen has changed, read it again before sending input.'
})
