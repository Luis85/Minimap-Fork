/**
 * Die Bestände der App-Daten: Welche Datei gehört wozu, und wie heißt das in Messung und Protokoll (remote-control/381)?
 * Ein Bestand ist eine Datei oder eine Reihe gleichartiger, etwa die Kostenbücher aller Umgebungen.
 */
import { APP_FILES, type AppFile } from './app-data'

type NamedFile = (typeof APP_FILES)[keyof typeof APP_FILES]

/** Reihen von Dateien: Was nach dem Namen kommt, ist eine Kennung und steht nirgends im Protokoll. */
const SERIES = [
  'inbox-roles',
  'inbox-access',
  'inbox-setup',
  'inbox-stop',
  'inbox-history',
  'cost-book',
  'settings-before',
  'markdown-history',
  'extension-data'
] as const
type Series = (typeof SERIES)[number]

/** Eine neue Reihe in `AppFile`, die hier fehlt, ist an jedem Aufruf ein Typfehler. */
type StoreFile = NamedFile | `${Series}-${string}` | `${Series}/${string}`

const NAMED: ReadonlySet<string> = new Set(Object.values(APP_FILES))

/** Der Name des Bestands, zu dem die Datei gehört: nur Wörter aus dem Code, nie Pfad, Kennung oder Inhalt. */
export function storeNameOf(file: StoreFile): string {
  if (NAMED.has(file)) return file.slice(0, -'.json'.length)
  return SERIES.find((name) => file.startsWith(`${name}-`) || file.startsWith(`${name}/`)) ?? 'unknown'
}

/** Bestände, die groß werden und die niemand von Hand liest: Einrückung wäre rund die Hälfte der Datei. */
const COMPACT: ReadonlySet<string> = new Set(
  ([APP_FILES.nativeSessions, APP_FILES.nativeSessionsTail, APP_FILES.interactions, 'cost-book-'] as const).map(
    storeNameOf
  )
)

/** Ob die Datei ohne Einrückung geschrieben wird. */
export const isCompact = (file: AppFile): boolean => COMPACT.has(storeNameOf(file))
