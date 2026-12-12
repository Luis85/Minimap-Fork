import * as v from 'valibot'
import { inboxIdSchema, profileIdSchema } from './model'

export const inboxTabs = ['messages', 'jobs', 'agents', 'settings'] as const
export const inboxFilters = ['needs', 'unread', 'all', 'running', 'failed', 'later', 'halted', 'archive'] as const
export const inboxSections = ['general', 'limits', 'rights', 'alerts', 'mcp', 'files', 'diagnosis'] as const
const offset = v.pipe(v.number(), v.minValue(0), v.maxValue(1_000_000_000))
const ids = v.array(inboxIdSchema)
export const agentSymbols = ['◇', '□', '△', '○', '◆'] as const
export const agentAccents = ['neutral', 'teal', 'violet', 'stone', 'moss'] as const
const mark = v.object({ symbol: v.picklist(agentSymbols), accent: v.picklist(agentAccents) })
export type InboxMark = v.InferOutput<typeof mark>
const preference = v.object({
  tab: v.picklist(inboxTabs),
  section: v.picklist(inboxSections),
  filter: v.nullable(v.picklist(inboxFilters)),
  search: v.pipe(v.string(), v.maxLength(1000)),
  selected: v.nullable(inboxIdSchema),
  action: v.nullable(v.pipe(v.string(), v.maxLength(256))),
  details: v.boolean(),
  marks: v.optional(v.record(profileIdSchema, mark)),
  muted: v.optional(ids),
  expanded: v.optional(v.array(v.picklist(['rights', 'chain', 'metadata']))),
  conversation: v.boolean(),
  compact: v.boolean(),
  width: v.pipe(v.number(), v.integer(), v.minValue(265), v.maxValue(420)),
  detailWidth: v.pipe(v.number(), v.integer(), v.minValue(260), v.maxValue(380)),
  listTop: offset,
  order: v.picklist(['activity', 'title'])
})
export const noticeKinds = ['question', 'decision', 'approval', 'failure', 'completed', 'message'] as const
export type NoticeKind = (typeof noticeKinds)[number]
const noticeOptions = v.strictObject({ enabled: v.boolean(), kinds: v.array(v.picklist(noticeKinds)) })
export const inboxMemory = v.object({
  notices: v.optional(noticeOptions),
  preferences: preference,
  seen: ids,
  pinned: ids,
  positions: v.record(inboxIdSchema, offset)
})
type InboxMemory = v.InferOutput<typeof inboxMemory>
export type InboxPreferences = InboxMemory['preferences']
export type InboxFilter = (typeof inboxFilters)[number]
export const memoryChange = v.variant('kind', [
  v.object({ kind: v.literal('preferences'), value: preference }),
  v.object({ kind: v.literal('notices'), value: noticeOptions }),
  v.object({ kind: v.literal('position'), id: inboxIdSchema, value: offset }),
  v.object({ kind: v.literal('read'), ids, read: v.boolean() }),
  v.object({ kind: v.literal('pin'), id: inboxIdSchema, pinned: v.boolean() })
])
export type MemoryChange = v.InferOutput<typeof memoryChange>

export function initialMemory(): InboxMemory {
  return {
    preferences: {
      tab: 'messages',
      section: 'general',
      filter: null,
      search: '',
      selected: null,
      action: null,
      details: false,
      conversation: false,
      compact: false,
      width: 320,
      detailWidth: 300,
      listTop: 0,
      order: 'activity'
    },
    seen: [],
    pinned: [],
    positions: {}
  }
}

function withIds(source: string[], ids: string[], add: boolean): string[] {
  const set = new Set(source)
  for (const id of ids)
    if (add) set.add(id)
    else set.delete(id)
  return [...set]
}

export function changeMemory(memory: InboxMemory, change: MemoryChange): InboxMemory {
  switch (change.kind) {
    case 'preferences':
      return { ...memory, preferences: change.value }
    case 'notices':
      return { ...memory, notices: change.value }
    case 'position':
      return { ...memory, positions: { ...memory.positions, [change.id]: change.value } }
    case 'pin':
      return { ...memory, pinned: withIds(memory.pinned, [change.id], change.pinned) }
    case 'read':
      return { ...memory, seen: withIds(memory.seen, change.ids, change.read) }
  }
}
