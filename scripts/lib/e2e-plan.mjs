// Aufteilung der E2E-Suite für tests/e2e/parallel.mjs: wie viele Teile zugleich und welche.

/** Ein Teil braucht etwa so viel Speicher und so viele Kerne (AGENTS.md, Ressourcen). */
const BYTES_PER_JOB = 2 * 1024 ** 3
const CORES_PER_JOB = 2
/** Mehr Teile lohnen kaum: Jeder startet seine App, und die Fälle eines Teils laufen nacheinander. */
const MAX_JOBS = 4

/**
 * Wie viele Teile der ersten Stufe zugleich laufen: `--jobs=<n>`, sonst so viele, wie
 * Kerne und freier Speicher tragen, ein Teil Reserve für die übrigen Stufen, ein Viertel
 * des Speichers bleibt frei.
 * @param {string | undefined} requested
 * @param {{ cores: number, freeBytes: number }} machine
 */
export function e2eJobs(requested, { cores, freeBytes }) {
  const asked = Number(requested)
  if (requested !== undefined && Number.isInteger(asked) && asked >= 1) return asked
  const byMemory = Math.floor((freeBytes * 0.75) / BYTES_PER_JOB) - 1
  const byCores = Math.floor(cores / CORES_PER_JOB) - 1
  return Math.max(1, Math.min(MAX_JOBS, byMemory, byCores))
}

/**
 * Die Läufe von tests/e2e/run.mjs: je Teil der ersten Stufe einer, dazu einer für
 * die übrigen Stufen (real, sprache, englisch) nacheinander.
 * @param {number} jobs
 * @returns {{ label: string, args: string[] }[]}
 */
export function e2eParts(jobs) {
  const fake = Array.from({ length: jobs }, (_, index) => ({
    label: `fake ${index + 1}/${jobs}`,
    args: ['--stage=fake', `--shard=${index + 1}/${jobs}`]
  }))
  return [...fake, { label: 'übrige', args: ['--skip-stage=fake'] }]
}

/**
 * Der Kern der ersten Stufe (`--kern`): die Hauptwege in wenigen Minuten, für die innere
 * Schleife der Agenten. Erster Start, Umgebung und Sessions, Terminal anhängen, Datei
 * bearbeiten, Felder teilen, Session-Baum, Workflow-Board.
 */
export const KERN = ['01', '02', '04-', '07', '11', '14b', '22-']

/**
 * Die Spec-Dateien, auf die ein Lauf beschränkt ist: `--files=07,22b` (Anfänge der
 * Dateinamen unter tests/e2e/fake/) oder `--kern`; ohne beides `undefined`, also alle.
 * Jeder Anfang wird ein Filter für Playwright, der nur auf den Dateinamen passt.
 * @param {readonly string[]} argv
 */
export function e2eFiles(argv) {
  const files = argv.find((arg) => arg.startsWith('--files='))?.slice('--files='.length)
  const prefixes = argv.includes('--kern') ? KERN : files?.split(',').filter(Boolean)
  if (!prefixes?.length) return undefined
  return prefixes.map((prefix) => `fake[\\\\/]${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\\\/]*\\.e2e\\.mjs$`)
}

/** Mehr gescheiterte Fälle wiederholt `parallel.mjs` nicht einzeln: Dann ist etwas grundsätzlich kaputt. */
export const MAX_REPEATS = 5

/**
 * Die gescheiterten Fälle eines JSON-Berichts von Playwright, mit Datei und eigenem Titel
 * (`MINIMAP_E2E_GREP` wählt über einen Teil des Titels).
 * @param {any} report
 * @returns {{ file: string, title: string }[]}
 */
export function failedTests(report) {
  /** @type {{ file: string, title: string }[]} */
  const failed = []
  /** @param {any} suite */
  const walk = (suite) => {
    for (const spec of suite.specs ?? [])
      if (spec.ok === false) failed.push({ file: spec.file ?? suite.file, title: spec.title })
    for (const child of suite.suites ?? []) walk(child)
  }
  for (const suite of report?.suites ?? []) walk(suite)
  return failed
}
