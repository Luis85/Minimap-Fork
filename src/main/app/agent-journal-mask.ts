import type { AbsolutePath } from '../../shared/brands'
import { journalMask, readablePatterns, type SessionRegister } from '../sessions'

/** Je Agent und Journal gelten die Regeln des Projekts und aller Arbeitskopien seiner Nachrichten.
 * Erhaltene Muster gelten weiter, solange das ungeschwärzte Weltbild im Speicher liegt. */
export function agentJournalMask(read: SessionRegister['rules']) {
  return () => {
    const seen = new Set<string>()
    let mask: ((text: string) => string) | undefined
    return (environments: ReadonlySet<AbsolutePath>) => {
      if (!read) return
      const patterns = new Set(seen)
      for (const environment of environments) {
        const { patterns: local } = read(environment)
        if (!readablePatterns(local)) return 'unavailable' as const
        for (const pattern of local) patterns.add(pattern)
      }
      if (patterns.size !== seen.size) {
        mask = journalMask([...patterns])
        for (const pattern of patterns) seen.add(pattern)
      }
      return mask
    }
  }
}
