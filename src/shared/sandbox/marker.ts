/**
 * Die Markierung `.minimap/sandbox.json` (ADR 0045): Nur ein Ordner mit gültiger Markierung ist eine Sandbox. Was
 * fehlt, kaputt ist oder eine neuere Fassung trägt, ist keine. Unbekannte Felder stören nicht.
 */
import * as v from 'valibot'
import { childEntry, ROOT_ENTRY } from '../brands'
import { stripBom } from '../text-shape'
import { SANDBOX_ID } from './folder-name'
import { createdAtSchema } from './model'

export const SANDBOX_MARKER_PATH = childEntry(ROOT_ENTRY, '.minimap', 'sandbox.json')

/** Die Fassung des Formats von `.minimap/sandbox.json`. */
export const SANDBOX_MARKER_VERSION = 1

const markerSchema = v.object({
  version: v.literal(SANDBOX_MARKER_VERSION),
  /** Die sechs Zeichen aus dem Namen des Ordners. */
  id: v.pipe(v.string(), v.regex(SANDBOX_ID)),
  /** Millisekunden seit 1970. */
  createdAt: createdAtSchema,
  /** Das Profil, das sie angelegt hat (`sandboxProfile`). */
  profile: v.pipe(v.string(), v.nonEmpty()),
  /** Der Hash des ersten Commits: der Stand, ab dem etwas eine Änderung ist. */
  firstCommit: v.pipe(v.string(), v.regex(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/))
})

export type SandboxMarker = v.InferOutput<typeof markerSchema>

export function parseSandboxMarker(text: string): SandboxMarker | undefined {
  try {
    const parsed = v.safeParse(markerSchema, JSON.parse(stripBom(text)))
    return parsed.success ? parsed.output : undefined
  } catch {
    return undefined
  }
}

export const sandboxMarkerText = (marker: Omit<SandboxMarker, 'version'>): string =>
  `${JSON.stringify({ version: SANDBOX_MARKER_VERSION, ...marker }, null, 2)}\n`
