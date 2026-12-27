/**
 * Welche Dateien Zugangsdaten enthalten (agenten-zugriff/73, E331): eine Liste mit Mustern und Ausnahmen, die der Nutzer
 * in den Einstellungen pflegt. Rein; wer Inhalt herausgibt, fragt über `src/main/data-folder/`, nie selbst.
 *
 * Ein Muster gilt dem Namen einer Datei in jedem Ordner, nie ihrem Pfad: Sonst öffnete schon ein umbenannter Ordner, was
 * darin liegt. `*` steht für beliebig viele Zeichen, `?` für eines. Verglichen wird ohne Groß und klein, in einer
 * Schreibung der Umlaute (NFC) und ohne, was Windows am Ende eines Namens nicht unterscheidet: Punkte, Leerzeichen und
 * einen Datenstrom (`.env::$DATA`). Das gilt auf jedem System, denn im Zweifel ist eine Datei zu.
 */

/** Der Grund, mit dem jeder außer dem Besitzer eine Datei der Liste nicht bekommt, an jeder Tür derselbe. */
export const CREDENTIAL_FILE = 'credential-file'

export interface CredentialFiles {
  /** Namen, die zu sind. */
  readonly patterns: readonly string[]
  /** Namen, die trotz eines Musters offen bleiben, etwa Vorlagen und öffentliche Schlüssel. */
  readonly exceptions: readonly string[]
}

/** Die Vorgabe. Sie gilt auch, wenn die Liste des Nutzers unlesbar ist: Eine leere öffnete alles. */
export const CREDENTIAL_FILES = {
  patterns: [
    ...['.env', '.env.*', '.env~', '.envrc', '*.pem', '*.key', '*.p12', '*.pfx', 'id_rsa', 'id_ed25519', 'id_ecdsa'],
    ...['.npmrc', '.netrc', '.pgpass']
  ],
  exceptions: ['.env.example', '.env.sample', '.env.template', '*.pub']
} as const satisfies CredentialFiles

export const credentialFilesDefault = (): { patterns: string[]; exceptions: string[] } => ({
  patterns: [...CREDENTIAL_FILES.patterns],
  exceptions: [...CREDENTIAL_FILES.exceptions]
})

/**
 * Was gilt, solange sich die gespeicherte Liste nur vorübergehend nicht lesen lässt: Die zuletzt bekannte kann leer oder
 * veraltet sein, darum zählen ihre Muster und die der Vorgabe, und Ausnahmen nur, wenn beide sie nennen.
 */
export const strictestWith = (known: CredentialFiles): CredentialFiles => ({
  patterns: [...new Set([...known.patterns, ...CREDENTIAL_FILES.patterns])],
  exceptions: CREDENTIAL_FILES.exceptions.filter((name) => known.exceptions.includes(name))
})

/** So lang darf ein Muster sein, und so viele hat jede der zwei Listen. */
export const CREDENTIAL_PATTERN_MAX = 100
export const CREDENTIAL_PATTERNS_MAX = 200

/**
 * Die Form eines Musters für die Schemas; `credentialPatternProblem` nennt den Grund dazu. Ein eigenes Zeichen verlangt
 * sie, weil `*` allein jede Datei träfe.
 */
export const CREDENTIAL_PATTERN = /^(?=.*[^*?. ])(?! )[^/\\:\r\n]*[^/\\:. \r\n]$/

type CredentialPatternProblem = 'empty' | 'too-long' | 'folder' | 'character' | 'only-wildcards' | 'edge'

/**
 * Warum ein Muster nicht geht; `undefined`, wenn es gilt. `folder`: Es nennt einen Ordner. `character`: ein Doppelpunkt
 * oder Zeilenumbruch, den hier kein Name hat. `edge`: Es beginnt mit einem Leerzeichen oder endet mit einem oder einem Punkt
 * und träfe darum nie.
 */
export function credentialPatternProblem(pattern: string): CredentialPatternProblem | undefined {
  if (pattern.trim() === '') return 'empty'
  if (pattern.length > CREDENTIAL_PATTERN_MAX) return 'too-long'
  if (/[/\\]/.test(pattern)) return 'folder'
  if (/[:\r\n]/.test(pattern)) return 'character'
  if (!/[^*?. ]/.test(pattern)) return 'only-wildcards'
  return CREDENTIAL_PATTERN.test(pattern) ? undefined : 'edge'
}

/** Ein Name oder Muster, wie ihn ein Dateisystem vergleicht, das vieles nicht unterscheidet. */
function plainName(name: string): string {
  const stream = name.indexOf(':', 1)
  const own = (stream < 0 ? name : name.slice(0, stream)).replace(/^(.*[^. ])[. ]+$/s, '$1')
  // Erst groß, dann klein: So fallen auch Zeichen zusammen, die nur eine der zwei Formen teilen.
  return own.normalize('NFC').toUpperCase().toLowerCase().normalize('NFC')
}

/**
 * Passt `name` ganz auf `pattern`? Ohne regulären Ausdruck: Nach einem Fehlschlag geht es nur zum letzten `*` zurück, die
 * Zeit wächst also höchstens mit dem Produkt der Längen.
 */
function fits(pattern: readonly string[], name: readonly string[]): boolean {
  let [at, star, retry] = [0, -1, 0]
  let index = 0
  while (index < name.length) {
    if (pattern[at] === '*') {
      star = at++
      retry = index
    } else if (at < pattern.length && (pattern[at] === '?' || pattern[at] === name[index])) {
      at++
      index++
    } else if (star >= 0) {
      at = star + 1
      index = ++retry
    } else return false
  }
  while (pattern[at] === '*') at++
  return at === pattern.length
}

/** Der letzte Name eines Pfads. Ein `\` trennt unter Windows und gehört sonst zum Namen; darum zählen beide Lesarten. */
function namesOf(path: string): string[] {
  const last = path.slice(path.lastIndexOf('/') + 1)
  return [...new Set([last, last.slice(last.lastIndexOf('\\') + 1)])].filter((name) => name !== '')
}

/** Die Frage zu einer Liste: Enthält die Datei an diesem Pfad Zugangsdaten? Ein `/` am Ende meint einen Ordner, nie eine Datei. */
export function credentialMatcher({ patterns, exceptions }: CredentialFiles): (path: string) => boolean {
  const compiled = (list: readonly string[]) => list.map((pattern) => [...plainName(pattern)])
  const [closed, open] = [compiled(patterns), compiled(exceptions)]
  const isListed = (name: string): boolean => {
    const own = [...plainName(name)]
    return closed.some((pattern) => fits(pattern, own)) && !open.some((pattern) => fits(pattern, own))
  }
  return (path) => namesOf(path).some(isListed)
}
