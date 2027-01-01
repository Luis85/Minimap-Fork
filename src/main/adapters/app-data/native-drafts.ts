/** Entwürfe gehören dem Fenster. Die Chatdatei behält den letzten Stand der älteren App (E382). */
import * as v from 'valibot'
import { savedDraft, type SavedDraft } from '../../../shared/sessions/native-draft'
import { asObject } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry, NativeHistory } from '../../ports/native-history'
import { usableContent, writeFailure } from '../../ports/stored-content'

const file = APP_FILES.nativeDrafts
const record = v.object({
  environment: v.string(),
  cwd: v.string(),
  draft: savedDraft,
  legacy: v.optional(v.string()),
  alternatives: v.optional(v.array(savedDraft))
})
type RecordOfDraft = v.InferOutput<typeof record>
const busy = { reason: 'busy' } as const
const storage = { reason: 'storage' } as const
const ok = { value: true } as const
const idOf = (entry: NativeEntry) => entry.conversation.snapshot.sessionId

/** Eine Bearbeitung nach dem Rückwechsel bleibt neben der neueren Fassung erhalten. */
function imported(entry: NativeEntry, known?: RecordOfDraft): RecordOfDraft | undefined {
  const { environment, cwd, draft } = entry
  if (!draft || known?.legacy === draft.revision) return known
  const base = { environment, cwd, draft, legacy: draft.revision }
  if (!known || known.draft.revision === known.legacy) return { ...known, ...base }
  const alternatives = known.alternatives ?? []
  if (known.draft.revision !== draft.revision && !alternatives.some((item) => item.revision === draft.revision))
    return { ...known, legacy: draft.revision, alternatives: [...alternatives, draft] }
  return { ...known, legacy: draft.revision }
}

export function withNativeDrafts(history: NativeHistory, data: AppData): NativeHistory {
  const legacy = new Map<string, SavedDraft | undefined>()
  const composerKey = (root: string, id: string) => JSON.stringify([root, id])
  function write(key: string, next: RecordOfDraft, previous: string | null): NativeReply<true> {
    const result = data.update(
      file,
      (current) => {
        const rows = asObject(current)
        const found = rows[key]
        if (found !== undefined && !v.is(record, found)) return
        if ((found?.draft.revision ?? null) !== previous) return
        return { ...rows, [key]: { ...found, ...next } }
      },
      { onCorrupt: 'copy' }
    )
    if (!result.ok && result.reason === 'unchanged') return busy
    return writeFailure(result) ? storage : ok
  }
  function load(entries: NativeEntry[]) {
    for (const entry of entries) legacy.set(idOf(entry), entry.draft)
    const stored = usableContent(data.read(file))
    if ('reason' in stored) return
    const changes = new Map<string, RecordOfDraft>()
    for (const entry of entries) {
      const key = idOf(entry)
      const value = stored.value?.[key]
      const parsed = v.safeParse(v.optional(record), value)
      if (!parsed.success) continue
      const next = imported(entry, parsed.output)
      if (!next) continue
      if (next !== parsed.output) changes.set(key, next)
      entry.draft = next.draft
    }
    // Ein einziger atomarer Umzug. Nach einem Abbruch steht die Quelle weiter im Chat.
    if (changes.size)
      data.update(
        file,
        (current) => {
          const rows = asObject(current)
          for (const [key, next] of changes)
            if (JSON.stringify(rows[key]) === JSON.stringify(stored.value?.[key])) rows[key] = next
          return rows
        },
        { onCorrupt: 'copy' }
      )
  }
  return {
    ...history,
    drafts: {
      read(root, id) {
        const saved = usableContent(data.read(file))
        if ('reason' in saved) return storage
        const row = saved.value?.[composerKey(root, id)]
        if (row === undefined) return { value: undefined }
        const parsed = v.safeParse(record, row)
        return parsed.success && parsed.output.environment === root ? { value: parsed.output.draft } : storage
      },
      write: (root, id, previous, draft) =>
        write(composerKey(root, id), { environment: root, cwd: root, draft }, previous),
      clear(root, id, previous) {
        const key = composerKey(root, id)
        const result = data.update(
          file,
          (current) => {
            const rows = asObject(current)
            const row = rows[key]
            if (!v.is(record, row) || row.draft.revision !== previous) return
            delete rows[key]
            return rows
          },
          { onCorrupt: 'preserve' }
        )
        return writeFailure(result) ? storage : ok
      },
      save({ environment, cwd, draft, conversation }, previous) {
        if (!draft) return storage
        const key = conversation.snapshot.sessionId
        const result = write(key, { environment, cwd, draft }, previous)
        if ('value' in result && !legacy.has(key)) legacy.set(key, undefined)
        return result
      }
    },
    load() {
      const entries = history.load()
      if ('value' in entries) load(entries.value)
      return entries
    },
    save(entry) {
      const key = idOf(entry)
      // Ein neuer Chat kann bereits eine Übergabe enthalten.
      if (!legacy.has(key) && entry.draft) {
        const saved = write(key, { environment: entry.environment, cwd: entry.cwd, draft: entry.draft }, null)
        if ('reason' in saved) return saved
        legacy.set(key, undefined)
      }
      return history.save({ ...entry, draft: legacy.get(key) })
    }
  }
}
