/**
 * Neben grants-*.jsonl im Profil (agenten-zugriff/62). Nur anhängen, volle, abgerissene und neuere Dateien
 * bleiben stehen. Je Kopplung liegt allein der letzte Besuch in einer eigenen Datei, nie der Verlauf ihrer Lesezugriffe.
 */
import { appendFile, lstat, mkdir, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { AGENT_API_REASONS } from '../../../shared/agent-api/define-operation'
import { deviceIdSchema } from '../../../shared/agent-api/devices'
import { sessionsStart } from '../../../shared/agent-api/operations/manage-sessions'
import { sessionsSend } from '../../../shared/agent-api/operations/native-turns'
import { remoteRefused, remoteStarted } from '../../../shared/remote'
import { DEVICE_OPERATIONS, type DeviceJournal } from '../../ports/device-journal'
import type { Logger } from '../../ports/logger'
import { textOf } from '../app-data/kept-file'
import { systemCode, writePrivateFile } from '../private-file'
import { writable } from './writable'
import { recentActions } from './recent'
import { generation, pruneGenerations } from './generations'
import { MINUTE, refusals } from './refusals'

const FILE_BYTES = 1024 * 1024
const time = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8_640_000_000_000_000))
const visit = v.strictObject({ v: v.literal(1), seen: time })
const operation = v.picklist(DEVICE_OPERATIONS)
const sessionId = v.pipe(v.string(), v.uuid())
// Auch bei ungültigen Eingaben und fremden Fehlern kommen nur feste Wörter auf die Platte.
const outcome = v.picklist([
  'ok',
  'expired',
  ...AGENT_API_REASONS,
  ...Object.keys(sessionsSend.reasons),
  ...Object.keys(sessionsStart.reasons),
  ...remoteRefused.entries.reason.options,
  ...remoteStarted.options[1].entries.reason.options
])
const action = v.strictObject({
  v: v.literal(1),
  at: time,
  device: deviceIdSchema,
  operation,
  session: v.nullable(sessionId),
  result: outcome,
  multipleSessions: v.optional(v.literal(true)),
  count: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(2)))
})
type Entry = v.InferOutput<typeof action>
interface Visit {
  seen?: number
  saved?: number
  blocked?: true
}

function parse<S extends v.GenericSchema>(schema: S, text: string): v.InferOutput<S> | undefined {
  const json = v.safeParse(v.pipe(v.string(), v.parseJson()), text)
  if (!json.success) return
  const result = v.safeParse(schema, json.output)
  return result.success ? result.output : undefined
}

/** Einmal je Profil. Besuche, Handlungen und Abfragen laufen in der Reihenfolge des Tors. */
export function fileDeviceJournal(
  folder: string,
  now: () => number,
  log: Pick<Logger, 'warn'>,
  maxBytes = FILE_BYTES
): DeviceJournal {
  let pending = Promise.resolve()
  const visits = new Map<string, Visit>()
  const recent = recentActions()
  const acted = new Map<string, number>()
  const failed = new Set<string>()
  let warned = false
  let probeActions = false
  const reported = new Set<string>()
  const groups = refusals<Entry>((entry) => {
    void enqueue(() => append(entry), 'actions')
  })
  let last: { number: number; bytes: number; path: string; modified: number } | undefined

  function enqueue(work: () => Promise<void | false>, target?: string) {
    const result = pending.then(work)
    pending = result.then(
      (written) => {
        if (target && written !== false) {
          failed.delete(target)
          reported.delete(target)
        }
      },
      (error: unknown) => {
        if (target) failed.add(target)
        if (target === 'actions') probeActions = !(error instanceof RangeError)
        if (warned) return
        warned = true
        // Nur der Systemcode: Die Meldung könnte Pfade oder Teile einer Eingabe enthalten.
        log.warn('device-journal.unavailable', { code: systemCode(error).code ?? 'unknown' })
      }
    )
    return result
  }

  const visitPath = (id: string) => join(folder, `device-seen-${id}.json`)
  async function lastVisit(id: string, refresh = false): Promise<Visit> {
    const known = visits.get(id)
    if (known && !refresh) return known
    const text = await textOf(visitPath(id))
    if (typeof text === 'object') throw Object.assign(new Error(), { code: text.code })
    const entry = typeof text === 'string' ? parse(visit, text) : undefined
    const state = entry ? { seen: entry.seen, saved: entry.seen } : text === undefined ? {} : { blocked: true as const }
    visits.set(id, state)
    return state
  }

  function remember(entry: Entry) {
    recent.add(entry)
    if (entry.result === 'ok') acted.set(entry.device, Math.max(entry.at, acted.get(entry.device) ?? 0))
    else groups.remember(entry)
  }

  function generations() {
    return readdir(folder).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return []
      throw error
    })
  }

  async function scan(path: string) {
    const meta = await lstat(path)
    const text = meta.isFile() && meta.nlink === 1 && meta.size <= FILE_BYTES ? await readFile(path, 'utf8') : undefined
    let bytes = text?.endsWith('\n') ? Buffer.byteLength(text) : maxBytes
    for (const line of text?.split('\n') ?? []) {
      if (!line) continue
      const entry = parse(action, line)
      if (entry) remember(entry)
      else bytes = maxBytes
    }
    return { bytes, modified: meta.mtimeMs }
  }

  // Nur vollständig lesbare Dateien unserer Fassung fallen unter die Obergrenze.
  const validated = new Map<string, string>()
  async function valid(path: string) {
    const meta = await lstat(path, { bigint: true })
    if (!meta.isFile() || meta.nlink !== 1n || meta.size > BigInt(FILE_BYTES)) return false
    const stamp = [meta.dev, meta.ino, meta.size, meta.mtimeNs, meta.ctimeNs].join(':')
    if (validated.get(path) === stamp) return true
    const text = await readFile(path, 'utf8')
    if (
      !text.endsWith('\n') ||
      !text
        .slice(0, -1)
        .split('\n')
        .every((line) => !!parse(action, line))
    )
      return false
    if (validated.size >= 40) validated.clear()
    validated.set(path, stamp)
    return true
  }

  /** Einmal einlesen. Nur die letzten Handlungen je Gerät bleiben für die Anzeige im Speicher. */
  async function load() {
    if (last) return last
    await pruneGenerations(folder, valid)
    const names = await generations()
    recent.clear()
    acted.clear()
    let tail = { number: 0, bytes: maxBytes, path: '', modified: 0 }
    for (const file of names.sort((a, b) => generation(a) - generation(b))) {
      const number = generation(file)
      if (!number) continue
      const path = join(folder, file)
      const state = await scan(path)
      if (number > tail.number) tail = { number, path, ...state }
    }
    last = tail
    return tail
  }

  async function refresh() {
    if (!last) return
    const current = last
    const newer = (await generations()).some((name) => generation(name) > current.number)
    const file = current.number && !newer ? await lstat(current.path).catch(() => undefined) : undefined
    if (!file?.isFile() || file.nlink !== 1 || file.size !== current.bytes || file.mtimeMs !== current.modified)
      last = undefined
  }
  async function append(entry: Entry, retry = true): Promise<void | false> {
    // Ein anderer Build kann eine neue Generation begonnen oder die letzte Datei ersetzt haben (A28).
    await refresh()
    const tail = await load()
    if (groups.alreadySaved(entry)) return false
    const line = JSON.stringify(entry) + '\n'
    const bytes = Buffer.byteLength(line)
    if (bytes > maxBytes) throw new RangeError()
    const rotate = tail.bytes + bytes > maxBytes
    const number = rotate ? tail.number + 1 : tail.number
    if (!Number.isSafeInteger(number)) throw new RangeError()
    const path = rotate ? join(folder, `device-actions-${String(number).padStart(4, '0')}.jsonl`) : tail.path
    await mkdir(folder, { recursive: true, mode: 0o700 })
    // Nach einem abgebrochenen Schreiben vor der nächsten Zeile das Ende erneut prüfen.
    last = undefined
    try {
      await appendFile(path, line, { flag: rotate ? 'ax' : 'a', mode: 0o600, flush: true })
    } catch (error) {
      if (rotate && retry && (error as NodeJS.ErrnoException).code === 'EEXIST') return append(entry, false)
      throw error
    }
    last = { number, path, bytes: (rotate ? 0 : tail.bytes) + bytes, modified: (await lstat(path)).mtimeMs }
    remember(entry)
    // Nach dem Entfernen sind auch letzte Handlung und Verlauf aus den verbliebenen Dateien neu zu ermitteln.
    if (rotate && (await pruneGenerations(folder, valid)).length) last = undefined
  }

  async function saveVisit(id: string, state: Visit, at: number) {
    const result = await writePrivateFile(visitPath(id), JSON.stringify({ v: 1, seen: at }))
    if ('reason' in result) throw Object.assign(new Error(), { code: result.code })
    state.saved = at
  }

  async function retryVisit(id: string) {
    if (!reported.has(id)) {
      reported.add(id)
      return
    }
    const seen = visits.get(id)?.seen
    const visit = await lastVisit(id, true)
    if (visit.blocked) return
    if (seen !== undefined && (visit.saved === undefined || seen - visit.saved >= MINUTE)) {
      visit.seen = seen
      await saveVisit(id, visit, seen)
    }
    failed.delete(id)
    reported.delete(id)
  }

  async function unavailable(id: string) {
    if (failed.has('actions') && probeActions) {
      await refresh()
      const tail = await load()
      const target = tail.bytes < maxBytes ? tail.path : undefined
      if (await writable(folder, target)) failed.delete('actions')
    }
    if (failed.has(id)) await retryVisit(id).catch(() => undefined)
    return failed.has(id) || failed.has('actions')
  }

  return {
    seen(id) {
      const at = now()
      if (!v.is(deviceIdSchema, id) || !v.is(time, at)) return
      void enqueue(async () => {
        const known = visits.get(id)
        // Vor jedem Ersetzen erneut prüfen, auch wenn die Anzeige den alten Stand schon kennt.
        const due = !known?.blocked && (known?.saved === undefined || at - known.saved >= MINUTE)
        const state = await lastVisit(id, due)
        state.seen = Math.max(at, state.seen ?? 0)
        if (state.blocked || (state.saved !== undefined && at - state.saved < MINUTE)) return
        await saveVisit(id, state, at)
      }, id)
    },
    record(device, name, session, result) {
      const entry = {
        v: 1 as const,
        at: now(),
        device,
        operation: name,
        session: v.is(sessionId, session) ? session : null,
        result: v.is(outcome, result) ? result : 'failed'
      }
      if (v.is(action, entry)) groups.record(entry)
    },
    save() {
      groups.save()
      return pending
    },
    async read(id) {
      if (!v.is(deviceIdSchema, id)) return {}
      const answer: Awaited<ReturnType<DeviceJournal['read']>> = {}
      await enqueue(async () => {
        try {
          if (await unavailable(id)) answer.unavailable = true
          const { seen } = await lastVisit(id)
          if (seen !== undefined) answer.seen = seen
          await load()
        } catch (error) {
          if (!failed.has(id) && !failed.has('actions')) throw error
          answer.unavailable = true
        }
        const actions = recent.forDevice(id, groups.pending(id))
        if (actions.length) answer.actions = actions
        const at = acted.get(id)
        if (at !== undefined) answer.acted = at
      })
      return answer
    }
  }
}
