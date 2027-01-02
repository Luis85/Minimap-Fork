/** Liest technische Aufrufe je Umgebung aus den lokalen Quellen. Weder Vorschaufreigabe
 * noch Vorschauprofil wirken auf diesen Stand. Es gibt keine zweite Kopie auf der Platte. */
import type { AbsolutePath } from '../../shared/brands'
import type { RawToolDetail, TechnicalCall } from '../../shared/costs/tool-details'
import { compareText } from '../../shared/util/compare'
import type { CostProfile } from '../ports/cost-profile'
import { technicalCall } from './tool-preview'

interface Sources {
  profile: Pick<CostProfile, 'callRetentionDays'>
  transcripts(root: AbsolutePath, since: number): Promise<RawToolDetail[]>
  native(root: AbsolutePath, since: number): RawToolDetail[]
}

function firstInstant(profile: Sources['profile'], root: AbsolutePath, now: number) {
  const days = profile.callRetentionDays(root)
  return days === 'all' ? 0 : Math.max(0, now - days * 86400000 + 1)
}

export function technicalCalls({ profile, transcripts, native }: Sources) {
  return async (root: AbsolutePath): Promise<TechnicalCall[]> => {
    const start = firstInstant(profile, root, Date.now())
    const transcript = await transcripts(root, start).catch(() => [])
    const now = Date.now()
    const since = Math.max(start, firstInstant(profile, root, now))
    const rows = new Map<string, TechnicalCall>()
    // Bei derselben Kennung gewinnt die abgeschlossene Messung. Andere Anbieter
    // und weitere Aufrufe der gleichen Session bleiben unabhängig davon sichtbar.
    for (const raw of [...transcript, ...native(root, since)]) {
      if (raw.at < since || raw.at > now) continue
      const row = technicalCall(raw)
      if (!row) continue
      const previous = rows.get(row.id)
      if (!previous || (previous.status === 'open' && row.status !== 'open')) rows.set(row.id, row)
    }
    return [...rows.values()].sort((a, b) => b.at - a.at || compareText(a.id, b.id))
  }
}
