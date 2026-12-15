// Welche Spec-Dateien der ersten Stufe eine Änderung berührt (`node tests/e2e/run.mjs --affected`).
// Die Zuordnung ist bewusst grob und lieber zu weit: Was sie nicht kennt, fährt die ganze Stufe.

const RENDERER = 'src/renderer/src/'
const COMPONENTS = `${RENDERER}components/`

const INBOX = ['40-', '41-', '42-', '43-', '44-', '45-', '46-', '32-suche-text', '32b', '22e']
const CANVAS = ['08-']
const PREVIEW = ['08-', '10-', '11-', '13-', '14-', '23-html-vorschau']
const EXPLORER = ['02-', '03-', '11-', '12-', '18-', '19-', '30-']
const SEARCH = ['05b', '18-', '22-', '32-', '32b']
const SESSIONS = ['02-', '05-', '05b', '05c', '06-', '07-', '16-', '17-', '22', '23-worktrees', '25-worktree', '29-']
const WORKTREES = ['23-worktrees', '24-board', '25-worktree']
const SETUP = ['20-']
const START = ['01-', '02-', '21-']
const TERMINAL = [
  '05-',
  '05b',
  '05c',
  '07-',
  '12-',
  '25-shell',
  '26-',
  '27-',
  '28-',
  '29-',
  '30-',
  '31-shell',
  '69-',
  '71-'
]
const WORKFLOW = ['04-', '04b', '04c', '22d', '24-board']
const KEY_OVERVIEW = ['71-']
// Seitenleiste mit Ribbon, Kopfzeile und Listen der Bereiche (app-rahmen/64–76): alle 22er.
// Die Git-Leiste am rechten Rand (git/06); ihre Stores teilt sie mit der Statusleiste, die fahren die ganze Stufe.
const GIT = ['47-git-leiste']
const FRAME = ['14-', '14b', '14c', '14d', '14e', '14f', '15-', '16-', '22', '29-', '31-workspace']

/**
 * Bereiche der Oberfläche → Anfänge der Spec-Namen unter tests/e2e/fake/, abgelesen an Namen,
 * Titeln und Kopfkommentaren der Specs. Der längste passende Pfad gilt. Was unter `src/` hier
 * fehlt (Hauptprozess, `shared`, Stores und Composables ohne eigenen Bereich, Stile, `ui`,
 * Dialoge), wirkt quer durch die App und fährt die ganze Stufe.
 * @type {readonly (readonly [string, readonly string[]])[]}
 */
export const AREAS = [
  [`${RENDERER}agent-inbox/`, INBOX],
  [`${COMPONENTS}agent-inbox/`, INBOX],
  [`${RENDERER}stores/inbox`, INBOX],
  [`${RENDERER}composables/use-inbox`, INBOX],
  [`${RENDERER}canvas/`, CANVAS],
  [`${COMPONENTS}canvas/`, CANVAS],
  [`${RENDERER}composables/use-canvas`, CANVAS],
  [`${RENDERER}preview/`, PREVIEW],
  [`${COMPONENTS}preview/`, PREVIEW],
  [`${RENDERER}explorer/`, EXPLORER],
  [`${COMPONENTS}explorer/`, EXPLORER],
  [`${RENDERER}stores/explorer`, EXPLORER],
  [`${RENDERER}search/`, SEARCH],
  [`${COMPONENTS}search/`, SEARCH],
  [`${RENDERER}sessions/`, SESSIONS],
  [`${COMPONENTS}sessions/`, SESSIONS],
  [`${RENDERER}stores/session`, SESSIONS],
  [`${RENDERER}composables/use-session`, SESSIONS],
  [`${RENDERER}sessions/worktree`, WORKTREES],
  [`${COMPONENTS}sessions/Worktree`, WORKTREES],
  [`${RENDERER}stores/worktree`, WORKTREES],
  [`${RENDERER}setup/`, SETUP],
  [`${COMPONENTS}setup/`, SETUP],
  [`${RENDERER}stores/setup`, SETUP],
  [`${RENDERER}start/`, START],
  [`${COMPONENTS}start/`, START],
  [`${RENDERER}terminal/`, TERMINAL],
  [`${COMPONENTS}terminal/`, TERMINAL],
  [`${RENDERER}stores/terminals`, TERMINAL],
  [`${RENDERER}stores/shells`, TERMINAL],
  [`${RENDERER}composables/use-terminal`, TERMINAL],
  [`${RENDERER}composables/use-xterm`, TERMINAL],
  [`${RENDERER}workflow/`, WORKFLOW],
  [`${COMPONENTS}workflow/`, WORKFLOW],
  [`${RENDERER}stores/workflow`, WORKFLOW],
  [`${COMPONENTS}dialogs/KeyOverview`, KEY_OVERVIEW],
  [`${RENDERER}menus/key-overview`, KEY_OVERVIEW],
  [`${RENDERER}frame/`, FRAME],
  [`${COMPONENTS}frame/`, FRAME],
  [`${RENDERER}stores/layout-memory`, FRAME],
  [`${RENDERER}stores/view-history`, FRAME],
  [`${RENDERER}stores/workspace`, ['31-workspace']],
  [`${RENDERER}git-bar/`, GIT],
  [`${COMPONENTS}git-bar/`, GIT]
]

/** Was die ganze erste Stufe trägt: Harness, Fixtures, nachgebaute Plattform und Build der Tests. */
const WHOLE_STAGE = [
  'tests/e2e/support/',
  'tests/e2e/fixtures/',
  'tests/e2e/fake/support/',
  'tests/e2e/build/',
  'tests/e2e/playwright.config.mjs',
  'tests/fake-claude/',
  'tests/fakes/',
  'package.json',
  'package-lock.json'
]

/**
 * Was die erste Stufe nicht berührt: Dokumente, Tickets, andere Tests und ihre Konfiguration,
 * die übrigen Stufen, Werkzeuge für Entwicklung, Messung, Paket und Qualität.
 */
const UNRELATED = [
  'docs/',
  '.scratch/',
  '.claude/',
  '.github/',
  'tests/unit/',
  'tests/lint/',
  'tests/pty/',
  'tests/web/',
  'tests/e2e/real/',
  'tests/e2e/sprache/',
  'tests/e2e/messen/',
  'scripts/dev/',
  'scripts/measure/',
  'scripts/package/',
  'scripts/quality/',
  'scripts/claude-statusline/',
  'eslint.config.',
  'eslint-suppressions.json',
  'vitest.',
  'stryker.config.mjs'
]

const FAKE_SPECS = 'tests/e2e/fake/'

/**
 * Die Spec-Dateien zu den geänderten Pfaden (relativ zum Repository, `/` oder `\`):
 * - eine geänderte Spec-Datei läuft immer selbst mit, eine gelöschte nicht;
 * - ein Bereich aus `AREAS` bringt seine Specs;
 * - `WHOLE_STAGE`, `src/` ohne Bereich und jeder sonst unbekannte Pfad fahren die ganze Stufe (`all`);
 * - nur `UNRELATED` und Markdown außerhalb von `src/`: der Kern (`core`).
 * @param {readonly string[]} changed
 * @param {readonly string[]} specs Namen unter tests/e2e/fake/
 * @returns {{ scope: 'all', path: string } | { scope: 'core' } | { scope: 'files', files: string[] }}
 */
export function affectedSpecs(changed, specs) {
  const files = new Set()
  for (const path of changed.map((entry) => entry.replace(/\\/g, '/'))) {
    const hit = specsOf(path, specs)
    if (hit === 'all') return { scope: 'all', path }
    for (const file of hit) files.add(file)
  }
  if (!files.size) return { scope: 'core' }
  return { scope: 'files', files: specs.filter((spec) => files.has(spec)) }
}

/**
 * @param {string} path
 * @param {readonly string[]} specs
 * @returns {'all' | readonly string[]}
 */
function specsOf(path, specs) {
  const spec = ownSpec(path)
  if (spec !== undefined) return specs.includes(spec) ? [spec] : []
  if (WHOLE_STAGE.some((prefix) => path.startsWith(prefix))) return 'all'
  const area = areaOf(path)
  if (area) return specs.filter((name) => area.some((prefix) => name.startsWith(prefix)))
  return unrelated(path) ? [] : 'all'
}

/**
 * Der Name einer Spec-Datei direkt unter tests/e2e/fake/, sonst `undefined`.
 * @param {string} path
 */
function ownSpec(path) {
  const rest = path.startsWith(FAKE_SPECS) ? path.slice(FAKE_SPECS.length) : undefined
  return rest?.includes('/') ? undefined : rest
}

/**
 * Die Anfänge der Spec-Namen zum längsten passenden Bereich.
 * @param {string} path
 */
function areaOf(path) {
  const matching = AREAS.filter(([prefix]) => path.startsWith(prefix))
  return matching.sort(([a], [b]) => b.length - a.length)[0]?.[1]
}

/** @param {string} path */
function unrelated(path) {
  return UNRELATED.some((prefix) => path.startsWith(prefix)) || (path.endsWith('.md') && !path.startsWith('src/'))
}
