/**
 * Welche Dateien Zugangsdaten enthalten (agenten-zugriff/73, E331, E360): eine Liste mit Mustern und Ausnahmen, die der
 * Nutzer in den Einstellungen pflegt. Hier stehen Vorgabe und Form der Muster; was sie treffen, sagt `credential-list.ts`.
 *
 * Ein Muster ohne Schrägstrich ist ein Name: Es gilt der Datei in jedem Ordner. Eines mit Schrägstrich ist ein Pfad ab
 * dem Ordner des Projekts, etwa `secrets/` oder `.aws/credentials`: Es gilt dem Eintrag und allem darin. `/` und `\`
 * gelten gleich. `*` steht für beliebig viele Zeichen eines Namens, `?` für eines; mehrere Ordner fasst nichts zusammen.
 */

/** Der Grund, mit dem jeder außer dem Besitzer eine Datei der Liste nicht bekommt, an jeder Tür derselbe. */
export const CREDENTIAL_FILE = 'credential-file'

export interface CredentialFiles {
  /** Namen und Pfade, die zu sind. */
  readonly patterns: readonly string[]
  /**
   * Was trotz eines Musters offen bleibt, etwa Vorlagen und öffentliche Schlüssel. Ein bloßer Name öffnet nichts in einem
   * gesperrten Ordner; das tut nur ein Pfad.
   */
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

/** Ein Glied: kein `.` und kein `..`, kein Leerzeichen am Rand, kein Punkt am Ende. */
const PART = '(?! )[^/\\\\:\\r\\n]*[^/\\\\:. \\r\\n]'

/**
 * Die Form eines Musters für die Schemas; `credentialPatternProblem` nennt den Grund dazu. Ein eigenes Zeichen verlangt
 * sie, weil `*` allein jede Datei träfe. `**` als Ordner lässt sie zu, obwohl es sich nicht mehr eintragen lässt: Sonst
 * wäre eine schon gespeicherte Liste damit unlesbar, statt ihrer gälte die Vorgabe, und ihre übrigen Muster wären offen.
 */
export const CREDENTIAL_PATTERN = new RegExp(`^(?=.*[^*?. /\\\\])(?!~[/\\\\])${PART}(?:[/\\\\]${PART})*[/\\\\]?$`)

type CredentialPatternProblem =
  | 'empty'
  | 'too-long'
  | 'absolute'
  | 'dots'
  | 'empty-part'
  | 'character'
  | 'only-wildcards'
  | 'any-depth'
  | 'edge'

/** Die Glieder eines Musters; ein Schrägstrich am Ende gehört zum letzten. */
const partsOf = (pattern: string): string[] => pattern.replace(/[/\\]$/, '').split(/[/\\]/)

/** Jeder Grund mit seiner Frage; der erste zählt. */
const PROBLEMS: readonly (readonly [CredentialPatternProblem, (pattern: string) => boolean])[] = [
  ['empty', (pattern) => pattern.trim() === ''],
  ['too-long', ({ length }) => length > CREDENTIAL_PATTERN_MAX],
  ['absolute', (pattern) => /^(?:[/\\]|[a-z]:(?:[/\\]|$)|~[/\\])/i.test(pattern)],
  ['dots', (pattern) => partsOf(pattern).some((part) => part === '.' || part === '..')],
  ['empty-part', (pattern) => partsOf(pattern).includes('')],
  ['character', (pattern) => /[:\r\n]/.test(pattern)],
  ['only-wildcards', (pattern) => !/[^*?. /\\]/.test(pattern)],
  ['any-depth', (pattern) => partsOf(pattern).some((part) => /^\*{2,}$/.test(part))],
  ['edge', (pattern) => !CREDENTIAL_PATTERN.test(pattern)]
]

/**
 * Warum sich ein Muster nicht eintragen lässt; `undefined`, wenn es geht. `absolute`: Es beginnt an einem Laufwerk, an der Wurzel oder im
 * Benutzerordner statt im Projekt. `dots`: ein Glied `.` oder `..`. `empty-part`: zwei Schrägstriche hintereinander.
 * `character`: ein Doppelpunkt oder Zeilenumbruch, den hier kein Name hat. `any-depth`: `**` als Ordner, das anderswo jede
 * Tiefe meint, hier aber wie `*` nur eine Ebene trifft. `edge`: Ein Glied beginnt mit einem Leerzeichen
 * oder endet mit einem oder einem Punkt und träfe darum nie.
 */
export const credentialPatternProblem = (pattern: string): CredentialPatternProblem | undefined =>
  PROBLEMS.find(([, applies]) => applies(pattern))?.[0]
