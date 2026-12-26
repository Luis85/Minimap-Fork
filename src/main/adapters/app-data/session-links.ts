/**
 * Einmaliger Umzug der fünf alten Verzeichnisse ins Register. Die Originale bleiben als Sicherung
 * unverändert. Unbekannte Kennungen bleiben erhalten, bis der Anbieter ihren Ort nennt.
 */
import { sessionIdFrom, type SessionId } from '../../../shared/brands'
import { automaticIdsFrom } from '../../../shared/sessions/automatic'
import { epicSessionsFrom } from '../../../shared/workflow/epic-sessions'
import type { PathPlatform } from '../../../shared/path-containment'
import type { SessionRecord } from '../../../shared/sessions/session-record'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import { asObject, isRecord } from '../../../shared/util/as-object'
import type { StoredRead } from '../../ports/stored-content'

const previous: readonly AppFile[] = [
  APP_FILES.startedFrom,
  APP_FILES.automaticSessions,
  APP_FILES.sessionAccounts,
  APP_FILES.epicSessions,
  APP_FILES.directAliases
]
const target = APP_FILES.sessionRegister

/** Der Übergang schreibt genau ein Dokument. Bei einem Fehler darf kein Teilbestand die Quelle ersetzen. */
function migrate(data: AppData): StoredRead {
  const read = data.read(target)
  if (!read.ok) return read
  if (read.value && read.value['format'] !== 1) return { ok: false, reason: 'unsupported-version' }
  if (read.value?.['links'] !== undefined)
    return isRecord(read.value['links']) ? read : { ok: false, reason: 'corrupt' }
  const links: Record<string, unknown> = {}
  for (const name of previous) {
    const from = data.read(name)
    if (!from.ok) return from
    if (from.value) links[name] = from.value
  }
  if (!Object.keys(links).length) return read
  const saved = data.update(
    target,
    (current) => {
      const value = asObject(current)
      if (current !== undefined && (value['format'] !== 1 || value['links'] !== undefined)) return undefined
      return { ...value, format: 1, links }
    },
    { onCorrupt: 'preserve' }
  )
  return saved.ok ? data.read(target) : { ok: false, reason: 'io' }
}

/** Die alten Ports arbeiten auf den Feldern des neuen Dokuments. Andere Profildaten gehen unverändert durch. */
export function sessionLinks(
  data: AppData,
  paths: PathPlatform
): AppData & { decorate(row: SessionRecord): SessionRecord } {
  const migrated = migrate(data)
  let fields = asObject(migrated.ok ? migrated.value?.['links'] : undefined)
  let automatic = new Set(automaticIdsFrom(fields[APP_FILES.automaticSessions]))
  const epics = new Map<string, Map<SessionId, string[]>>()
  function epicIds(environment: string) {
    const cached = epics.get(environment)
    if (cached) return cached
    const ids = new Map<SessionId, string[]>()
    for (const [name, list] of Object.entries(epicSessionsFrom(fields[APP_FILES.epicSessions], environment, paths)))
      for (const id of list) ids.set(id, [...(ids.get(id) ?? []), name])
    epics.set(environment, ids)
    return ids
  }
  return {
    ...data,
    decorate(row) {
      const id = row.id
      const startedFrom = sessionIdFrom(asObject(fields[APP_FILES.startedFrom])[id])
      const account = asObject(fields[APP_FILES.sessionAccounts])[id]
      const alias = asObject(asObject(fields[APP_FILES.directAliases])[id])
      const conversation = sessionIdFrom(alias['conversation'])
      const handles =
        conversation && !row.backend.handles.includes(conversation)
          ? [...row.backend.handles, conversation]
          : row.backend.handles
      const names = epicIds(row.place.environment).get(id)
      return {
        ...row,
        backend: {
          ...row.backend,
          handles,
          ...(typeof account === 'string' && account && account.length <= 200 && { account })
        },
        origin: {
          ...row.origin,
          ...(startedFrom && { startedFrom }),
          ...(automatic.has(id) && { automatic: true }),
          ...(names && { epics: names })
        }
      }
    },
    read(file) {
      if (!previous.includes(file)) return data.read(file)
      if (!migrated.ok) return migrated
      const read = data.read(target)
      if (!read.ok) return read
      if (read.value && read.value['format'] !== 1) return { ok: false, reason: 'unsupported-version' }
      const value = asObject(read.value?.['links'])[file]
      return { ok: true, value: value === undefined ? undefined : asObject(value) }
    },
    update(file, change, options) {
      if (!previous.includes(file)) return data.update(file, change, options)
      if (!migrated.ok) return migrated
      let next: Record<string, unknown> | undefined
      const result = data.update(
        target,
        (current) => {
          const value = asObject(current)
          if (current !== undefined && value['format'] !== 1) return undefined
          const links = asObject(value['links'])
          const changed = change(links[file])
          if (changed === undefined) return undefined
          next = { ...links, [file]: changed }
          return { ...value, format: 1, links: next }
        },
        { onCorrupt: 'preserve' }
      )
      if (result.ok && next) {
        fields = next
        automatic = new Set(automaticIdsFrom(fields[APP_FILES.automaticSessions]))
        epics.clear()
      }
      return result
    }
  }
}
