/** Lesende Abfragen vor dem Start eines Chats, immer im Ordner des Aufrufers. */
import * as v from 'valibot'
import { nativeReason, type NativeReason } from '../../sessions/native-reason'
import { defineOperation } from '../define-operation'
import { filledEntry } from '../../contract/values'
import { providerId, identifier, nativeSessionId } from '../../sessions/native-values'
import { skillId } from '../../sessions/native-context'
import { nativeConnection, nativeCapabilities } from '../../sessions/native-provider'
import { runtimeReport } from '../../sessions/native-runtime'
import { historyPage } from '../../sessions/provider-history'

const reasons = Object.fromEntries(nativeReason.options.map((reason) => [reason, 'other'])) as Record<
  NativeReason,
  'other'
>
const common = {
  useCase: 'native-preflight',
  needsApp: true,
  access: 'see',
  effect: 'read',
  input: v.strictObject({ provider: providerId }),
  reasons: {
    ...reasons,
    missing: 'absent',
    'wrong-run': 'conflict',
    'wrong-request': 'conflict',
    'missing-folder': 'absent',
    'session-busy': 'conflict',
    'folder-busy': 'conflict'
  }
} as const
export const providersConnection = defineOperation({
  ...common,
  id: 'providers.connection',
  description: 'Read the provider sign-in state and account identifier.',
  output: v.strictObject({ result: nativeConnection })
})
export const providersRuntime = defineOperation({
  ...common,
  id: 'providers.runtime',
  description: 'Read the provider runtime version and protocol.',
  output: v.strictObject({ result: runtimeReport })
})
export const providersCapabilities = defineOperation({
  ...common,
  id: 'providers.capabilities',
  description: 'List provider features and options allowed in this environment.',
  output: v.strictObject({ result: nativeCapabilities })
})
export const nativeDiscover = defineOperation({
  ...common,
  id: 'native.discover',
  description: 'Browse account history for a session. Supply key to fetch a page.',
  input: v.strictObject({
    session: nativeSessionId,
    key: v.optional(v.pipe(v.string(), v.uuid())),
    archived: v.optional(v.boolean())
  }),
  output: v.strictObject({ result: historyPage })
})
export const nativeFolderFiles = defineOperation({
  ...common,
  id: 'native.folder-files',
  description: 'List files available as references in this environment.',
  output: v.strictObject({ result: v.array(filledEntry) })
})
export const nativeFolderSkills = defineOperation({
  ...common,
  id: 'native.folder-skills',
  description: 'List project skills before starting a chat.',
  output: v.strictObject({
    result: v.strictObject({
      value: v.array(skillId),
      versions: v.optional(v.array(v.strictObject({ id: skillId, version: identifier }))),
      unreadable: v.optional(v.array(skillId))
    })
  })
})
export const nativeFolders = defineOperation({
  ...common,
  id: 'native.folders',
  description: 'List working folders and their occupancy for this environment.',
  input: v.strictObject({}),
  output: v.strictObject({ result: v.array(v.strictObject({ key: identifier, path: v.string(), busy: v.boolean() })) })
})

/** In der Reihenfolge von `tools/list`. */
export const NATIVE_PREFLIGHT_OPERATIONS = [
  providersConnection,
  providersRuntime,
  providersCapabilities,
  nativeDiscover,
  nativeFolderFiles,
  nativeFolderSkills,
  nativeFolders
] as const
