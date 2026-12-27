/**
 * Die Wahlen des Nutzers auf dem Weg in den Speicher (app-rahmen/133). Kam eine nicht an, etwa weil ein anderes Programm
 * die Datei hielt, geht sie vor, bis sie gespeichert ist: Weder der alte Stand der Datei noch eine spätere Wahl macht sie
 * rückgängig. Sie wartet als Änderung (`./edits.ts`) und kommt über das, was die Datei dann sagt. Sobald sie sich wieder
 * lesen lässt, spätestens beim Beenden, versucht `catchUp` es noch einmal.
 *
 * Eine Wahl, die etwas erlaubt, überschreibt dabei keinen Wert, den inzwischen jemand anders speicherte, etwa ein zweiter
 * Minimap-Prozess: Dann bleibt der gespeicherte. Las dieser Lauf die Datei noch nie, zählt als bekannt, was er statt ihrer
 * zeigte.
 *
 * Ist die Datei beim Speichern nicht lesbar, schreibt niemand: Was darin steht, ginge verloren.
 */
import type { SettingChange, SettingKey } from '../../shared/settings'
import type { SettingCaller, SettingsStore } from '../ports/settings-store'
import { createEdits, type Edits } from './edits'
import type { settingsWrites } from './writes'

/** Lässt sich lesen, aber nicht schreiben: So lange wartet der zweite Versuch, jeder weitere doppelt so lange. */
const WAIT_MS = 1_000
const LONGEST_WAIT_MS = 60_000

interface Open {
  edits: Edits
  readonly caller: SettingCaller
  /** Frühestens dann der nächste Versuch. */
  due: number
  wait: number
}

export function createChoices(
  store: SettingsStore,
  writes: ReturnType<typeof settingsWrites>,
  /** Der Wert, wie ihn dieser Lauf beim Start las. */
  loaded: (key: SettingKey) => unknown,
  now: () => number
) {
  const { between, joined, upheld, patched } = createEdits((folder) => store.folderId?.(folder) ?? folder)
  const open = new Map<SettingKey, Open>()
  /** Was zuletzt ohne die offenen Wahlen galt; `isRead`: so stand es in der Datei. */
  const base = new Map<SettingKey, { readonly value: unknown; readonly isRead: boolean }>()
  const hasRights = (key: SettingKey): boolean => store.hasRights?.(key) ?? false
  const baseOf = (key: SettingKey) => base.get(key) ?? { value: loaded(key), isRead: false }

  function read(key: SettingKey): { readonly value: unknown } | undefined {
    const fresh = store.fresh?.(key)
    if (!fresh) return undefined
    yieldTo(key, fresh.value)
    base.set(key, { value: fresh.value, isRead: true })
    return fresh
  }

  /** Nimmt aus der offenen Wahl, was `stored` lockern würde, wenn es inzwischen jemand anders setzte. */
  function yieldTo(key: SettingKey, stored: unknown): void {
    const waiting = open.get(key)
    if (!waiting || !hasRights(key)) return
    const left = upheld(key, waiting.edits, baseOf(key).value, stored)
    if (left) {
      waiting.edits = left
      return
    }
    open.delete(key)
    writes.settle(key)
  }

  /** `stored` mit der offenen Wahl darüber. */
  function over(key: SettingKey, stored: unknown): unknown {
    const waiting = open.get(key)
    return waiting ? patched(key, stored, waiting.edits) : stored
  }

  /** Speichert, was offen ist, über dem frisch gelesenen Stand; `true`, wenn es ankam. */
  function save(key: SettingKey, { caller }: Open): boolean {
    const fresh = read(key)
    // Beim Lesen erledigt: Was gespeichert ist, geht vor.
    if (!open.has(key)) return true
    if (hasRights(key) && !fresh) writes.fail(key, 'io')
    else writes.write({ key, value: over(key, baseOf(key).value) } as SettingChange, caller)
    if (!writes.saved(key)) return false
    open.delete(key)
    read(key)
    return true
  }

  return {
    /** Was gilt: der frisch gelesene Stand mit der offenen Wahl darüber; `undefined`, wenn sich gerade nichts lesen lässt. */
    read(key: SettingKey): { readonly value: unknown } | undefined {
      const fresh = read(key)
      return fresh && { value: over(key, fresh.value) }
    },

    /** Der Speicher meldet `value`, ohne dass jemand fragte. */
    told: (key: SettingKey, value: unknown): void => void base.set(key, { value, isRead: false }),

    /** Merkt die Wahl `after` von jemandem, der `before` sah, und sagt, was damit gilt. */
    choose(key: SettingKey, before: unknown, after: unknown, caller: SettingCaller): unknown {
      const known = baseOf(key)
      // Ohne die Datei zu kennen, bleibt auch ein Entfernen eine Wahl. Beim Zugriff nicht: Eine Stufe, die sich nicht
      // speichern ließ, nimmt das Tor selbst zurück, und das „Aus“, das vielleicht in der Datei steht, bleibt.
      const stored = known.isRead || key === 'agentApiAccess' ? known : undefined
      const edits = joined(key, open.get(key)?.edits, hasRights(key) ? between(key, before, after) : { whole: after }, stored) // prettier-ignore
      open.set(key, { edits, caller, due: 0, wait: WAIT_MS })
      return patched(key, known.value, edits)
    },

    /** Die Wahl war keine: Es galt schon so. */
    forget: (key: SettingKey): void => void open.delete(key),

    save(key: SettingKey): void {
      const waiting = open.get(key)
      if (!waiting) return
      // Während des Schreibens fragt vielleicht schon jemand danach.
      waiting.due = Infinity
      if (save(key, waiting)) return
      const isBlind = hasRights(key) && !store.fresh?.(key)
      waiting.due = isBlind ? 0 : now() + waiting.wait
    },

    /** Versucht eine offene Wahl noch einmal; `isLast`: ohne auf die Zeit zu sehen. `true`, wenn sie jetzt steht. */
    catchUp(key: SettingKey, isLast = false): boolean {
      const waiting = open.get(key)
      if (!waiting || (!isLast && now() < waiting.due) || (hasRights(key) && !store.fresh?.(key))) return false
      waiting.wait = Math.min(waiting.wait * 2, LONGEST_WAIT_MS)
      waiting.due = now() + waiting.wait
      return save(key, waiting)
    },

    isOpen: (key: SettingKey): boolean => open.has(key),

    waiting: (): SettingKey[] => [...open.keys()]
  }
}
