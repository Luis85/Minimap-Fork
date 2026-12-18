/**
 * Liest den Text einer `DESIGN.md` (design-systems/03, D20): Konfliktmarken,
 * Frontmatter und YAML hier, die Prüfung der Tokens in
 * `shared/studio/design-system.ts`. Rein, ohne Dateizugriff; das YAML liest
 * nur Kern-Typen und keine Anker, wie bei den Rückmeldungen.
 */
import { parse } from 'yaml'
import type { Refused } from '../../shared/file-problem'
import { splitHead } from '../../shared/frontmatter'
import {
  designNameOf,
  designTokensOf,
  guidanceSource,
  type DesignReason,
  type DesignTokens
} from '../../shared/studio/design-system'
import { hasConflictMarkers } from '../../shared/studio/prototype-file'

export interface DesignRead {
  tokens: DesignTokens
  /** Was der `guidance_hash` abdeckt (`guidanceSource`). */
  guidance: string
}

/** Ungültig, mit dem Namen, wenn wenigstens er sich liest (die Liste zeigt ihn mit „Tokens ungültig“). */
export type DesignRefused = Refused<DesignReason> & { name?: string }

/** Die Tokens und der Leitlinienteil, oder warum nicht. */
export function readDesignText(text: string): DesignRead | DesignRefused {
  if (hasConflictMarkers(text)) return { reason: 'conflicted' }
  const head = splitHead(text)
  if (!head) return { reason: 'invalid-format' }
  let data: unknown
  try {
    data = parse(head.yaml, { schema: 'core', maxAliasCount: 0 })
  } catch {
    return { reason: 'invalid-format' }
  }
  const read = designTokensOf(data)
  if ('reason' in read) {
    const name = designNameOf(data)
    return name === undefined ? read : { ...read, name }
  }
  return { tokens: read.tokens, guidance: guidanceSource(head.body, read.tokens.components) }
}
