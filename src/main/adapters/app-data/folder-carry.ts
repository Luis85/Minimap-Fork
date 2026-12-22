/** Texte des Nutzers an den neuen Ort eines Ordners mitnehmen (ADR 0045): Schlüssel und Felder nennen danach ihn. */
import { isRecord } from '../../../shared/util/as-object'
import { isOwned, ownKeyPath, tupleOf, type Matcher } from './folder-match'
import type { Place } from './folder-rules'
import type { Count } from './folder-texts'

/** Der neue Ort eines Pfads und der neue Hash eines alten; `undefined`, wenn er nicht dazugehört. */
export interface Carrier {
  path(text: string): string | undefined
  hash(key: string): string | undefined
}

function movedKey(key: string, carrier: Carrier): string {
  const hashed = carrier.hash(key)
  if (hashed !== undefined) return hashed
  const { prefix, path } = ownKeyPath(key)
  const moved = carrier.path(path)
  if (moved !== undefined) return prefix + moved
  const parts = tupleOf(key)
  if (parts.length === 0) return key
  return JSON.stringify(parts.map((part) => (typeof part === 'string' ? (carrier.path(part) ?? part) : part)))
}

/** Ersetzt nur Pfade in diesen Feldern, mit `deep` in jeder Tiefe. Geschriebener Text bleibt, wie er ist. */
function movedFields(entry: unknown, fields: readonly string[], carrier: Carrier, deep: boolean): unknown {
  if (Array.isArray(entry)) return deep ? entry.map((item) => movedFields(item, fields, carrier, deep)) : entry
  if (!isRecord(entry)) return entry
  return Object.fromEntries(
    Object.entries(entry).map(([name, value]) => {
      if (typeof value === 'string') return [name, fields.includes(name) ? (carrier.path(value) ?? value) : value]
      return [name, deep ? movedFields(value, fields, carrier, deep) : value]
    })
  )
}

function movedEntry(entry: unknown, { owner = [], nested }: Place, carrier: Carrier): unknown {
  const own = movedFields(entry, owner, carrier, false)
  return nested ? movedFields(own, nested, carrier, true) : own
}

/**
 * Der Behälter danach: Was zählt, steht am neuen Ort, der Rest der Ordner fällt weg. Steht dort schon etwas, bleibt der
 * Eintrag unter dem alten, und `blocked` hört davon.
 */
export function carried(
  container: unknown,
  place: Place,
  { matcher, carrier, count, blocked }: { matcher: Matcher; carrier: Carrier; count: Count; blocked: () => void }
): unknown {
  if (Array.isArray(container)) {
    const others = container.filter((entry) => !isOwned(entry, place, matcher))
    const isTaken = (moved: unknown) =>
      others.some(
        (other) =>
          isRecord(other) && isRecord(moved) && (place.owner ?? []).every((field) => other[field] === moved[field])
      )
    return container.flatMap((entry) => {
      if (!isOwned(entry, place, matcher)) return [entry]
      if (count(entry, '') === 0) return []
      const moved = movedEntry(entry, place, carrier)
      if (!isTaken(moved)) return [moved]
      blocked()
      return [entry]
    })
  }
  if (!isRecord(container)) return container
  const next: [string, unknown][] = []
  for (const [key, entry] of Object.entries(container)) {
    if (!matcher.isKey(key) && !isOwned(entry, place, matcher)) next.push([key, entry])
    else if (count(entry, key) > 0) {
      const moved = movedKey(key, carrier)
      const isFree = moved === key || !Object.hasOwn(container, moved)
      if (!isFree) blocked()
      next.push(isFree ? [moved, movedEntry(entry, place, carrier)] : [key, entry])
    }
  }
  return Object.fromEntries(next)
}
