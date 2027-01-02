/** Abgelehnte Teamstarts gelten auch nach dem Neustart. Das strenge Chatformat von main kennt sie nicht. */
import * as v from 'valibot'
import { teamMemberSchema } from '../../../shared/sessions/native-team'
import type { ChatFiles } from '../../ports/chat-files'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'

const stored = v.strictObject({ format: v.literal(1), id: v.string(), rows: v.array(teamMemberSchema) })
type Files = Pick<ChatFiles, 'read' | 'write'>
type Save = (entry: NativeEntry) => NativeReply<true>
const storage = { reason: 'storage' } as const

function read(files: Files, name: string, id: string) {
  const found = files.read(name)
  if ('reason' in found || !found.value) return
  try {
    const parsed = v.safeParse(stored, JSON.parse(found.value))
    if (parsed.success && parsed.output.id === id) return parsed.output.rows
  } catch {
    // Eine beschädigte Nebendatei darf weder überschrieben werden noch den Chat selbst sperren.
  }
}

// Beim Wechsel über eine Zwischenfassung können beide Dateien neue Belege enthalten.
function combined(known: NonNullable<NativeEntry['failedTeam']>, inline: NativeEntry['failedTeam']) {
  if (!inline) return known
  const byId = new Map(known.map((row) => [row.id, row]))
  for (const row of inline) {
    const previous = byId.get(row.id)
    if (previous && (previous.sessionId !== row.sessionId || previous.failure !== row.failure)) return
    byId.set(row.id, row)
  }
  return [...byId.values()]
}

export function teamWriter(
  files: Files,
  name: string,
  id: string,
  journal: Save,
  entry?: NativeEntry,
  present = false
): Save {
  let known: NativeEntry['failedTeam']
  function save(current: NativeEntry): NativeReply<true> {
    if (!current.failedTeam && !current.teamUnreadable) return journal(current)
    const { failedTeam, teamUnreadable, ...plain } = current
    if (failedTeam && failedTeam !== known) {
      if (teamUnreadable) return storage
      const result = files.write(name, JSON.stringify({ format: 1, id, rows: failedTeam }))
      if ('reason' in result) return result
      known = failedTeam
    }
    return journal(plain)
  }
  if (entry && present) {
    known = read(files, name, id)
    const merged = known && combined(known, entry.failedTeam)
    if (!merged) entry.teamUnreadable = true
    else entry.failedTeam = merged
  }
  return save
}
