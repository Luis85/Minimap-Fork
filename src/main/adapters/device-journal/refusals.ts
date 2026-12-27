/** Eine Zeile je Minute, auch wenn Ablehnungen verschiedene Sessions betreffen. Nur Anhängen ist erlaubt (A28). */
export const MINUTE = 60_000
interface Entry {
  at: number
  operation: string
  device: string
  session: string | null
  result: string
  count?: number | undefined
  multipleSessions?: true | undefined
}

function key(entry: Entry) {
  return [entry.device, entry.operation, entry.result].join(':')
}
function individual(entry: Entry) {
  // Fehler beim Übergeben sind keine Ablehnung am Tor. Jeder fehlgeschlagene Auftrag behält seine Kennung.
  return ['ok', 'expired', 'failed', 'operation-failed'].includes(entry.result)
}

function withinMinute(at: number, previous: number) {
  return at >= previous && at - previous < MINUTE
}

function combine(group: { entry: Entry; known: string | null }, next: Entry) {
  const first = group.entry
  first.count = (first.count ?? 1) + 1
  if (next.session !== first.session) first.session = null
  // Eine unbekannte Kennung allein belegt keine zweite Session.
  group.known ??= next.session
  if (next.session !== null && next.session !== group.known) first.multipleSessions = true
}

export function refusals<T extends Entry>(write: (entry: T) => void) {
  const groups = new Map<string, { entry: T; known: string | null; timer: ReturnType<typeof setTimeout> }>()
  const saved = new Map<string, number>()
  const latest = new WeakMap<T, number>()

  function flush(id: string) {
    const group = groups.get(id)
    if (!group) return
    clearTimeout(group.timer)
    groups.delete(id)
    write(group.entry)
  }

  return {
    record(entry: T) {
      if (individual(entry)) return write(entry)
      const id = key(entry)
      const group = groups.get(id)
      if (group && withinMinute(entry.at, group.entry.at)) {
        latest.set(group.entry, Math.max(entry.at, latest.get(group.entry) ?? 0))
        combine(group, entry)
        return
      }
      flush(id)
      const timer = setTimeout(() => flush(id), MINUTE)
      timer.unref()
      groups.set(id, { entry, known: entry.session, timer })
    },
    pending(device: string) {
      return Array.from(groups.values(), (group) => group.entry).filter((entry) => entry.device === device)
    },
    save() {
      for (const id of groups.keys()) flush(id)
    },
    remember(entry: T) {
      if (individual(entry)) return
      // Nach einem Sprung der Uhr zählt die zuletzt angehängte Zeile, auch beim Wiedereinlesen.
      saved.set(key(entry), entry.at)
    },
    /** Auch wenn die App in derselben Minute erneut gestartet wurde, bleibt die erste Zeile unverändert. */
    alreadySaved(entry: T) {
      const previous = saved.get(key(entry))
      if (previous === undefined || !withinMinute(entry.at, previous)) return false
      // Überlappt die Gruppe die vorige Minute nur teilweise, zählt die letzte Ablehnung.
      const last = latest.get(entry)
      if (last === undefined || withinMinute(last, previous)) return true
      entry.at = last
      return false
    }
  }
}
