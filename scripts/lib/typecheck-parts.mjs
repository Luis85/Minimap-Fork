// Die Teile der Typprüfung (testarchitektur/110, 111): Der Hauptprozess mit seinen Tests brauchte in einem Lauf 4,6 GB, die
// Oberfläche 6,1 GB. Jeder Teil prüft in einem eigenen Lauf (scripts/quality/typecheck-part.mjs) seine Dateien des Projekts.
//
// Keine eigene tsconfig je Teil: `tsc` prüft jede geladene Datei, also prüfte jeder Lauf der Tests auch alle Quellen, die sie
// importieren; allein der Lauf für tests/unit/main brauchte so 3,6 GB. Projektverweise verlangen Deklarationen,
// und die meldet `tsc` in rund 250 Stellen der Quellen als nicht darstellbar (TS4058, TS4023, TS7056).
//
// Grenzen gegenüber einem Lauf über alles: Globale Typen dürfen nur in `.d.ts` des Projekts stehen (global-types.mjs). Bringt ein
// Paket globale Typen mit und importiert es nur ein Teil des Hauptprozesses, prüfen dessen andere Teile ohne sie; in der Oberfläche
// muss jeder Teil sie laden. Zwei Schreibweisen eines Dateinamens (TS1149, nur unter Windows und macOS ohne Unterscheidung der
// Groß- und Kleinschreibung) fallen nur im selben Teil auf.

/**
 * Die Teile je Projekt mit den Ordnern ihrer Dateien; der längste passende Ordner gewinnt. `tests/` und der leere Ordner nehmen alles Übrige,
 * damit auch eine Datei an einem neuen Ort genau einen Teil hat. Wer dieselben Typen braucht, steht zusammen, denn jeder Teil
 * leitet sie neu her: Die Tests von `src/shared` neben den Quellen sparten gegen einen vierten Teil rund ein Viertel der Rechenzeit.
 * Braucht ein Teil mehr als `limitGb`, gibt er hier Ordner ab, an einen anderen oder einen neuen Teil.
 */
export const PROJECTS = {
  'tsconfig.node.json': {
    vue: false,
    // Erwarteter Bedarf höchstens so viel (`Memory used` in `--extendedDiagnostics`); darüber meldet der Lauf, dass der Teil zu
    // teilen ist. Der Heap hat 1 GB mehr, damit erst die Meldung kommt und nicht der Abbruch.
    limitGb: 3,
    parts: [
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
  },
  'tsconfig.web.json': {
    vue: true,
    limitGb: 4,
    parts: [
      {
        id: 'web-vertrag',
        name: 'src/shared mit seinen Tests, Oberfläche',
        folders: ['src/shared/', 'tests/unit/shared/']
      },
      { id: 'web-ansichten', name: 'Oberfläche (Vue)', folders: [''] },
      {
        id: 'web-komponententests',
        name: 'Tests der Komponenten und Clickdummys (Vue)',
        folders: ['tests/unit/renderer/src/components/', '.scratch/', 'scripts/']
      },
      { id: 'web-tests', name: 'übrige Tests der Oberfläche (Vue)', folders: ['tests/'] }
    ]
  }
}

/**
 * Das Projekt eines Teils mit dem Namen seiner tsconfig, oder nichts.
 * @param {string} id
 */
export function projectOf(id) {
  const found = Object.entries(PROJECTS).find(([, { parts }]) => parts.some((part) => part.id === id))
  return found && { config: found[0], ...found[1] }
}

/** Der Heap eines Teils in MB. @param {{ limitGb: number }} project */
export const heapMb = ({ limitGb }) => (limitGb + 1) * 1024

/**
 * Der Teil einer Datei aus `parts`, `path` ab der Wurzel mit `/`.
 * @param {readonly { id: string, folders: string[] }[]} parts
 * @param {string} path
 */
export function partOf(parts, path) {
  const fitting = parts.flatMap(({ id, folders }) =>
    folders.filter((folder) => path.startsWith(folder)).map((folder) => ({ id, length: folder.length }))
  )
  return String(fitting.sort((a, b) => b.length - a.length)[0]?.id)
}

/**
 * Was der Teil `id` lädt und prüft, aus den Dateien `files`, die das Projekt in `root` nennt. Geladen werden die eigenen
 * Dateien und jede `.d.ts` (globale Typen, die niemand importiert). Geprüft wird alles Geladene außer den Dateien, die ein
 * anderer Teil nennt: Eine Datei, die das Projekt nur über Importe erreicht, prüft so jeder Teil, der sie lädt.
 * @param {readonly { id: string, folders: string[] }[]} parts
 * @param {string} id
 * @param {readonly string[]} files
 * @param {string} root
 */
export function partFiles(parts, id, files, root) {
  const own = new Set(files.filter((file) => partOf(parts, relativeTo(root, file)) === id))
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
 * Die Meldung, wenn der Teil `id` mit `bytes` über `limitGb` liegt, sonst leer; in GitHub Actions (`actions`) als Warnung
 * am Lauf.
 * @param {string} id
 * @param {number} bytes
 * @param {number} limitGb
 * @param {boolean} actions
 */
export function limitNotice(id, bytes, limitGb, actions) {
  const gb = bytes / 1024 ** 3
  if (gb <= limitGb) return ''
  const used = gb.toFixed(1).replace('.', ',')
  return `${actions ? '::warning::' : ''}Teil „${id}“ der Typprüfung braucht ${used} GB, vorgesehen sind ${limitGb} GB: in scripts/lib/typecheck-parts.mjs aufteilen.\n`
}
