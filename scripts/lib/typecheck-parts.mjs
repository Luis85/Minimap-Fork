// Die Teile der Typprüfung des Hauptprozesses (testarchitektur/110): `tsconfig.node.json` beschreibt Quellen und Tests, zusammen
// brauchten sie 4,6 GB. Jeder Teil prüft in einem eigenen Lauf (scripts/quality/typecheck-part.mjs) seine Dateien des Projekts.
//
// Keine eigene tsconfig je Teil: `tsc` prüft jede geladene Datei, also prüfte jeder Lauf der Tests auch alle Quellen, die sie
// importieren; allein der Lauf für tests/unit/main brauchte so 3,6 GB. Projektverweise verlangen Deklarationen,
// und die meldet `tsc` in rund 250 Stellen der Quellen als nicht darstellbar (TS4058, TS4023, TS7056).
//
// Grenzen gegenüber einem Lauf über alles: Globale Typen dürfen nur in `.d.ts` des Projekts stehen (global-types.mjs). Bringt ein
// Paket globale Typen mit und importiert es nur ein Teil, prüfen die anderen ohne sie. Zwei Schreibweisen eines Dateinamens
// (TS1149, nur unter Windows und macOS ohne Unterscheidung der Groß- und Kleinschreibung) fallen nur im selben Teil auf.

/**
 * Die Teile mit den Ordnern ihrer Dateien; der längste passende Ordner gewinnt. `tests/` und der leere Ordner nehmen alles Übrige,
 * damit auch eine Datei an einem neuen Ort genau einen Teil hat. Wer dieselben Typen braucht, steht zusammen, denn jeder Teil
 * leitet sie neu her: Die Tests von `src/shared` neben den Quellen sparten gegen einen vierten Teil rund ein Viertel der Rechenzeit.
 * Braucht ein Teil mehr als `LIMIT_GB`, gibt er hier Ordner ab, an einen anderen oder einen neuen Teil.
 */
export const PARTS = [
  {
    id: 'quellen',
    name: 'Quellen des Hauptprozesses und Tests von src/shared',
    folders: ['', 'tests/unit/shared/', 'tests/unit/main/settings/']
  },
  { id: 'tests-main', name: 'Tests des Hauptprozesses', folders: ['tests/unit/main/'] },
  {
    id: 'tests',
    name: 'Tests von IPC, App und Agenten-Zugriff, übrige Tests',
    folders: [
      'tests/',
      'tests/unit/main/agent-api/',
      'tests/unit/main/agent-inbox/',
      'tests/unit/main/app/',
      'tests/unit/main/ipc/'
    ]
  }
]

/** So viel darf ein Teil brauchen (`Memory used` in `--extendedDiagnostics`); darüber meldet der Lauf, dass er zu teilen ist. */
export const LIMIT_GB = 3

/** Der Heap je Teil in MB: 1 GB Reserve über `LIMIT_GB`, damit erst die Meldung kommt und nicht der Abbruch. */
export const HEAP_MB = 4096

/** Jeder Ordner mit seinem Teil, der längste zuerst. */
const byFolder = PARTS.flatMap(({ id, folders }) => folders.map((folder) => ({ id, folder }))).sort(
  (a, b) => b.folder.length - a.folder.length
)

/**
 * Der Teil einer Datei, `path` ab der Wurzel mit `/`.
 * @param {string} path
 */
export const partOf = (path) => String(byFolder.find(({ folder }) => path.startsWith(folder))?.id)

/**
 * Was der Teil `id` lädt und prüft, aus den Dateien `files`, die das Projekt in `root` nennt. Geladen werden die eigenen
 * Dateien und jede `.d.ts` (globale Typen, die niemand importiert). Geprüft wird alles Geladene außer den Dateien, die ein
 * anderer Teil nennt: Eine Datei, die das Projekt nur über Importe erreicht, prüft so jeder Teil, der sie lädt.
 * @param {string} id
 * @param {readonly string[]} files
 * @param {string} root
 */
export function partFiles(id, files, root) {
  const own = new Set(files.filter((file) => partOf(relativeTo(root, file)) === id))
  const named = new Set(files)
  return {
    roots: files.filter((file) => own.has(file) || file.endsWith('.d.ts')),
    /** @param {string} file */
    checks: (file) => own.has(file) || !named.has(file)
  }
}

/**
 * @param {string} root
 * @param {string} file
 */
const relativeTo = (root, file) => (file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file)

/**
 * Die Meldung, wenn der Teil `id` mit `bytes` über `LIMIT_GB` liegt, sonst leer; in GitHub Actions (`actions`) als Warnung
 * am Lauf.
 * @param {string} id
 * @param {number} bytes
 * @param {boolean} actions
 */
export function limitNotice(id, bytes, actions) {
  const gb = bytes / 1024 ** 3
  if (gb <= LIMIT_GB) return ''
  const used = gb.toFixed(1).replace('.', ',')
  return `${actions ? '::warning::' : ''}Teil „${id}“ der Typprüfung braucht ${used} GB, vorgesehen sind ${LIMIT_GB} GB: in scripts/lib/typecheck-parts.mjs aufteilen.\n`
}
