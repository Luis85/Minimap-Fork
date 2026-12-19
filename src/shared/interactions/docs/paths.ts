/**
 * Die Pfade von get_docs (agent-driven-interactions/14), getrennt von den Texten: Die Werkzeugliste nennt sie
 * als Aufzählung, ohne die Doku selbst zu laden.
 */
import { LEVELS } from '../purposes'
import { QUICK_TYPE_NAMES } from '../quick'

export const DOC_TOPICS = [
  'index',
  'quickstart',
  'events',
  'components',
  'security',
  'examples',
  'skill',
  // Fehlerfälle je Kurztyp (54–58, Q92): `errors/<typ>`.
  'errors/failure'
] as const
export type DocTopic = (typeof DOC_TOPICS)[number]

/** Alle Pfade, die get_docs kennt: die Themen, je registriertem Kurztyp `quick/<typ>`, je Stufe `examples/<stufe>`. */
export const DOC_PATHS: readonly string[] = [
  ...DOC_TOPICS,
  ...QUICK_TYPE_NAMES.map((type) => `quick/${type}`),
  ...LEVELS.map((level) => `examples/${level}`)
]
