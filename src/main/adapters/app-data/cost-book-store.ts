/**
 * Das Kostenbuch einer Umgebung in zwei Dateien (remote-control/381): der ganze Bestand und daneben, was sich seitdem
 * änderte. Meist ändern sich wenige Sessions, der Bestand wächst aber mit jeder; ihn ganz zu schreiben hielt bei
 * zehnfacher Größe rund 0,3 s alles an.
 *
 * Die Änderungen gelten nur zu dem Bestand, auf den sie folgen (`stand`). Schreibt ihn eine ältere App neu, die sie nicht
 * kennt, oder bricht Minimap gleich danach ab, zählen sie nicht. Verloren geht dann nichts: Stelle und Summen stehen
 * zusammen, und der Leser holt den Rest noch einmal aus den Transkripten. Beim Beenden kommt alles in den Bestand
 * (`settleBook`): Was eine ältere App dann öffnet, ist vollständig, auch wenn es ein Transkript nicht mehr gibt.
 */
import { randomUUID } from 'node:crypto'
import type { PathPlatform } from '../../../shared/path-containment'
import { asObject } from '../../../shared/util/as-object'
import type { AppData } from '../../ports/app-data'
import type { CostBookContent, CostProfile } from '../../ports/cost-profile'
import { writeFailure } from '../../ports/stored-content'
import { COST_BOOK_FORMAT, costBookChangesFile, costBookFile, costBookValue, readCostBookFile } from './cost-book-file'

type Data = Pick<AppData, 'read' | 'update'>

/** Ab so vielen geänderten Sessions kommt alles wieder in den Bestand. */
const MOST_CHANGED = 20

/** Der Bestand auf der Platte und die Sessions, die sich seit ihm änderten. */
interface Base {
  stand: string
  changed: ReadonlySet<string>
}

function saved(data: Data, file: ReturnType<typeof costBookFile>, value: Record<string, unknown>) {
  const reason = writeFailure(data.update(file, () => value))
  if (!reason) return 'stored'
  return reason === 'unsupported-version' ? 'newer' : 'io'
}

export function costBooks(
  data: Data,
  platform: PathPlatform
): Pick<CostProfile, 'readBook' | 'saveBook' | 'settleBook'> {
  const bases = new Map<string, Base>()
  /** Bestände, deren Änderungen beschädigt sind; mit dem nächsten ganzen Schreiben sind sie ersetzt. */
  const damaged = new Set<string>()

  function saveWhole(environment: string, content: CostBookContent) {
    const file = costBookFile(environment, platform)
    const stand = randomUUID()
    const result = saved(data, file, { ...costBookValue(environment, content), stand })
    if (result !== 'stored') return result
    bases.set(file, { stand, changed: new Set() })
    // Der Adapter legt die beschädigte beiseite; sonst meldete sie sich bei jedem Start neu.
    const none = { ...costBookValue(environment, { sessions: {}, links: {} }), stand }
    if (damaged.has(file) && saved(data, costBookChangesFile(environment, platform), none) === 'stored')
      damaged.delete(file)
    return result
  }

  return {
    readBook(environment) {
      const file = costBookFile(environment, platform)
      bases.delete(file)
      const whole = data.read(file)
      if (!whole.ok) return whole
      const { stand, format } = asObject(whole.value)
      if (!whole.value || typeof stand !== 'string' || format !== COST_BOOK_FORMAT)
        return { ok: true, value: readCostBookFile(whole.value, environment, platform) }
      const later = data.read(costBookChangesFile(environment, platform))
      if (!later.ok) {
        // Gerade nicht lesbar oder neuer darf niemand sie überschreiben.
        if (later.reason !== 'corrupt') return later
        // Beschädigt gilt der Bestand allein, und der Leser sagt es wie bei einem beschädigten Bestand.
        damaged.add(file)
        return { ok: true, value: { ...readCostBookFile(whole.value, environment, platform), dropped: true } }
      }
      const changes = later.value?.['stand'] === stand ? later.value : {}
      const changed = asObject(changes['sessions'])
      bases.set(file, { stand, changed: new Set(Object.keys(changed)) })
      const joined = { ...whole.value, ...changes, sessions: { ...asObject(whole.value['sessions']), ...changed } }
      return { ok: true, value: readCostBookFile(joined, environment, platform) }
    },
    saveBook(environment, content, changed) {
      const file = costBookFile(environment, platform)
      const base = bases.get(file)
      if (!base || !changed) return saveWhole(environment, content)
      const ids = new Set([...base.changed, ...changed])
      if (ids.size > MOST_CHANGED) return saveWhole(environment, content)
      const sessions = Object.fromEntries(Object.entries(content.sessions).filter(([id]) => ids.has(id)))
      const value = { ...costBookValue(environment, { ...content, sessions }), stand: base.stand }
      const result = saved(data, costBookChangesFile(environment, platform), value)
      if (result === 'stored') bases.set(file, { ...base, changed: ids })
      return result
    },
    settleBook(environment, content) {
      const base = bases.get(costBookFile(environment, platform))
      return base?.changed.size ? saveWhole(environment, content) : 'stored'
    }
  }
}
