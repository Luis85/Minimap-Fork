/**
 * Liest den Text einer `DESIGN.md` (design-systems/03, D20): Konfliktmarken,
 * Frontmatter und YAML hier, die Prüfung der Tokens in
 * `shared/studio/design-system.ts`. Rein, ohne Dateizugriff; das YAML liest
 * nur Kern-Typen und keine Anker, wie bei den Rückmeldungen. Dazu das
 * Umbenennen beim Importieren und Duplizieren (design-systems/06): nur `name`
 * im Frontmatter, Kommentare und andere Schlüssel bleiben.
 */
import { isMap, isScalar, stringify } from 'yaml'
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
import { isRecord } from '../../shared/util/as-object'
import { readYamlHead } from '../../shared/yaml-head'
import { patchYamlHead } from '../../shared/yaml-write'

/**
 * So groß darf eine `DESIGN.md` werden. Der Kopf hat keine eigene Grenze: Importieren und Duplizieren schreiben jede
 * Datei bis hierhin.
 */
export const MAX_DESIGN_BYTES = 512_000

interface DesignRead {
  tokens: DesignTokens
  /** Was der `guidance_hash` abdeckt (`guidanceSource`). */
  guidance: string
}

/** Ungültig, mit dem Namen, wenn wenigstens er sich liest (die Liste zeigt ihn mit „Tokens ungültig“). */
type DesignRefused = Refused<DesignReason> & { name?: string }

/** Der Kopf für das Lesen und das Umbenennen: Was das eine ablehnt, nimmt auch das andere nicht. */
const reading = { ignore: 'warnings', maxLength: MAX_DESIGN_BYTES } as const
const readDesignHead = (yaml: string): ReturnType<typeof readYamlHead> => readYamlHead(yaml, reading)

/** Die Tokens und der Leitlinienteil, oder warum nicht. */
export function readDesignText(text: string): DesignRead | DesignRefused {
  if (hasConflictMarkers(text)) return { reason: 'conflicted' }
  const head = splitHead(text)
  if (!head) return { reason: 'invalid-format' }
  const yaml = readDesignHead(head.yaml)
  if (!yaml) return { reason: 'invalid-format' }
  const { data } = yaml
  const read = designTokensOf(data)
  if ('reason' in read) {
    const name = designNameOf(data)
    return name === undefined ? read : { ...read, name }
  }
  return { tokens: read.tokens, guidance: guidanceSource(head.body, read.tokens.components) }
}

/** Der Name als YAML-Wert in einer Zeile: schlicht, wo es geht, sonst in Anführungszeichen. */
function scalarText(name: string): string {
  const plain = stringify(name, { lineWidth: 0 }).trimEnd()
  return plain.includes('\n') ? JSON.stringify(name) : plain
}

/**
 * Der Text mit `name` im Frontmatter (design-systems/06, D8, D29). Steht dort
 * schon ein Name als einfacher Wert, ändert sich nur dieser Wert; sonst setzt
 * `patchYamlHead` den Schlüssel. Zeichen für Zeichen bleibt der Rest. Ohne
 * lesbares Frontmatter, mit Konfliktmarken oder wenn sich der Kopf danach nicht
 * mehr liest: der Grund, nichts geändert. Heißt es schon so, bleibt der Text.
 */
export function renameDesignText(
  text: string,
  name: string
): { text: string } | Refused<'conflicted' | 'invalid-format' | 'too-large'> {
  if (hasConflictMarkers(text)) return { reason: 'conflicted' }
  const head = splitHead(text)
  if (!head || head.yaml.trim() === '') return { reason: 'invalid-format' }
  const read = readDesignHead(head.yaml)
  if (!read || !isMap(read.document.contents) || !isRecord(read.data)) return { reason: 'invalid-format' }
  if (designNameOf(read.data) === name) return { text }
  const node = read.document.get('name', true)
  // Der Kopf beginnt nach der ersten Zeile `---`.
  const start = text.indexOf('\n') + 1
  const renamed =
    isScalar(node) && node.value !== null && node.range
      ? text.slice(0, start + node.range[0]) + scalarText(name) + text.slice(start + node.range[1])
      : patchYamlHead(text, read, { ...read.data, name }, reading)
  if (renamed === undefined) return { reason: 'invalid-format' }
  return Buffer.byteLength(renamed) > MAX_DESIGN_BYTES ? { reason: 'too-large' } : { text: renamed }
}
