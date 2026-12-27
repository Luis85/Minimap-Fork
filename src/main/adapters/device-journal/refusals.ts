/** Eine Zeile je Minute, auch wenn Ablehnungen verschiedene Sessions betreffen. Nur Anhängen ist erlaubt (A28). */
export const MINUTE = 60_000
interface Entry {
  at: number
  operation: string
  device: string
  session: string | null
  result: string
  count?: number | undefined
}

function key(entry: Entry) {
  return [entry.device, entry.operation, entry.result].join(':')
}
function individual(entry: Entry) {
  return entry.result === 'ok' || entry.result === 'expired'
}

export function refusals<T extends Entry>(write: (entry: T) => void) {
  const groups = new Map<string, { entry: T; timer: ReturnType<typeof setTimeout> }>()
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
      const first = groups.get(id)?.entry
      if (first && entry.at - first.at < MINUTE) {
        latest.set(first, entry.at)
        first.count = (first.count ?? 1) + 1
        if (entry.session !== first.session) first.session = null
        return
      }
      flush(id)
      const timer = setTimeout(() => flush(id), MINUTE)
      timer.unref()
      groups.set(id, { entry, timer })
    },
    pending(device: string) {
      return Array.from(groups.values(), (group) => group.entry).filter((entry) => entry.device === device)
    },
    save() {
      for (const id of groups.keys()) flush(id)
    },
    remember(entry: T) {
      if (individual(entry)) return
      const id = key(entry)
      saved.set(id, Math.max(entry.at, saved.get(id) ?? 0))
    },
    /** Auch wenn die App in derselben Minute erneut gestartet wurde, bleibt die erste Zeile unverändert. */
    alreadySaved(entry: T) {
      const previous = saved.get(key(entry))
      if (previous === undefined || entry.at - previous >= MINUTE) return false
      // Überlappt die Gruppe die vorige Minute nur teilweise, zählt die letzte Ablehnung.
      const last = latest.get(entry)
      if (last === undefined || last - previous < MINUTE) return true
      entry.at = last
      return false
    }
  }
}
