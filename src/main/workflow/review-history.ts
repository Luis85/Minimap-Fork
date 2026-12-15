import { createHash, createHmac, randomBytes } from 'node:crypto'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { observation, lastFourWeeks, type Observation, type ReviewHistory } from '../../shared/workflow/review-history'
import { APP_FILES, type AppData } from '../ports/app-data'

const file = APP_FILES.reviewHistory
const stored = v.strictObject({ salt: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/)), events: v.array(observation) })
const key = (root: AbsolutePath) => createHash('sha256').update(root).digest('hex')

/** Nur ein ausdrücklich angelegter Eintrag schaltet die Erfassung für eine Umgebung ein.
 * Der lokale Zufallsschlüssel wechselt bei jeder erneuten Einwilligung. */
export function createReviewHistory(data: AppData, clock: () => number = Date.now) {
  const stopped = new Set<string>()
  function load(id: string) {
    const checked = data.readChecked(file)
    if (!checked.ok) return null
    const value = checked.value?.[id]
    if (value === undefined) return
    const parsed = v.safeParse(stored, value)
    return parsed.success ? parsed.output : null
  }
  function read(root: AbsolutePath): ReviewHistory | null {
    try {
      const id = key(root)
      const state = load(id)
      if (state === null || stopped.has(id)) return null
      return state ? { enabled: true, events: lastFourWeeks(state.events, clock()) } : { enabled: false, events: [] }
    } catch {
      return null
    }
  }
  function set(root: AbsolutePath, enabled: boolean): ReviewHistory | null {
    const id = key(root)
    if (!enabled) stopped.add(id)
    try {
      const current = load(id)
      if (current === null && enabled) return null
      if (!enabled) data.setKey(file, id, undefined)
      else if (!current || stopped.has(id)) data.setKey(file, id, { salt: randomBytes(32).toString('hex'), events: [] })
      const next = load(id)
      if (next === null || !!next !== enabled) return null
      stopped.delete(id)
      return read(root)
    } catch {
      return null
    }
  }
  function record(root: AbsolutePath, path: string, kind: Observation['kind']) {
    try {
      const id = key(root)
      if (stopped.has(id)) return
      const state = load(id)
      if (!state) return
      const at = clock()
      const ticket = createHmac('sha256', state.salt).update(path).digest('hex')
      const events = lastFourWeeks(state.events, at)
      events.push({ kind, at, ticket })
      data.setKey(file, id, { salt: state.salt, events })
    } catch {
      // Ein Fehler der freiwilligen Auswertung darf die Prüfung oder Ticketänderung nicht beeinflussen.
    }
  }
  return { read, set, record }
}
