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
  input: v.pipe(
    v.strictObject({
      ...target,
      kind: v.picklist(['prompt', 'key', 'text']),
      prompt: v.optional(remoteCommand.entries.prompt),
      key: v.optional(remoteTerminalKey),
      text: v.optional(remoteTerminalText)
    }),
    v.check(
      (input) =>
        input[input.kind] !== undefined &&
        ['prompt', 'key', 'text'].filter((key) => Object.hasOwn(input, key)).length === 1
    ),
    v.transform(({ session, sequence, kind, prompt, key, text }) => {
      if (kind === 'prompt') return { session, sequence, kind, prompt: prompt! } as const
      if (kind === 'key') return { session, sequence, kind, key: key! } as const
      return { session, sequence, kind, text: text! } as const
    })
  ),
  output: v.strictObject({}),
  description:
    'Send a prompt, key or literal text from a paired device. If the screen has changed, read it again before sending input.'
})
