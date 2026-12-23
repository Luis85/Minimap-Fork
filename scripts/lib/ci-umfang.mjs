// Umfang eines Pull Requests für die CI (infrastructure/23). Reine Doku braucht nur die Suite Doku (testarchitektur/100,
// scripts/quality/doku.mjs); geänderte Abhängigkeiten brauchen zusätzlich Node 26. Im Zweifel gilt alles als Code.
//
// Doku: docs/, .scratch/, .claude/, Markdown im Wurzelordner und die Akten der Pull Requests. Nicht Doku: .github/ (ci-workflows.test.ts liest die
// Workflows), Markdown unter fixtures/ oder src/ (Testdaten) und die Quellen eines Vue-Clickdummys unter
// .scratch/<bereich>/prototype/ (.ts, .vue): Die CI baut den Piloten der Clickdummy-Werkbank (user-interface/17). scripts/lib/eslint-e2e.mjs liest nur die Namen der
// Bereiche unter .scratch/; ein neuer Bereich ändert keine Regel, bis ein E2E-Test ihn nennt, und das ist Code.

const DOCS = [/^docs\//, /^\.scratch\//, /^\.claude\//, /^[^/]+\.md$/, /^\.minimap\/pull-requests\/[^/]+\.md$/]
const CLICKDUMMY_SOURCES = /^\.scratch\/[^/]+\/prototype\/.+\.(ts|vue)$/
const DEPENDENCIES = new Set(['package.json', 'package-lock.json', '.nvmrc'])

/** Was ein Pull Request mit diesen Dateien prüfen muss. Eine leere Liste prüft alles. */
export function ciScope(files) {
  if (files.length === 0) return { code: true, dependencies: true }
  return {
    code: files.some((file) => CLICKDUMMY_SOURCES.test(file) || !DOCS.some((pattern) => pattern.test(file))),
    dependencies: files.some((file) => DEPENDENCIES.has(file))
  }
}

/** Die Zeilen für GITHUB_OUTPUT aus der Dateiliste, eine Datei je Zeile. */
export function scopeOutput(text) {
  const files = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const { code, dependencies } = ciScope(files)
  return `code=${code}\nabhaengigkeiten=${dependencies}\n`
}

/**
 * Was Windows und macOS im bereiten Pull Request startet (testarchitektur/104): Abhängigkeiten, Paketbau, nativer Code, die
 * Adapter für Terminal und System und die Tests der Plattform-Suite. Alles andere prüft der Nachtlauf, im Pull Request das
 * Label `alle-systeme`.
 */
const PLATFORM = [
  /^electron-builder\.yml$/,
  /^native\//,
  /^scripts\/(native|package)\//,
  /^src\/main\/adapters\/(node-pty|platform)\//,
  /^tests\/.+\.(platform|pty)\.test\.ts$/
]

/** Müssen Windows und macOS für diese Dateien laufen? Eine leere Liste: ja. */
export function platformScope(files) {
  return files.length === 0 || files.some((file) => DEPENDENCIES.has(file) || PLATFORM.some((rule) => rule.test(file)))
}

// Probe „Entfernen“ (erweiterungen/22): im bereiten Pull Request nur bei der Liste der Kern-Erweiterungen, der Liste ihrer
// Dateien und dem Skript (testarchitektur/104). Eine Änderung an anderem Quelltext kann sie auch brechen; das zeigt die Nacht.
const PROBE = [
  /^src\/shared\/plugins\/index\.ts$/,
  /^scripts\/quality\/plugin-removal\./,
  /^scripts\/lib\/plugin-removal/
]

/** Muss die Probe „Entfernen“ für diese Dateien laufen? Eine leere Liste: ja. */
export function probeScope(files) {
  return files.length === 0 || files.some((file) => PROBE.some((rule) => rule.test(file)))
}

/** Die Zeilen `probe=…` und `plattform=…` für GITHUB_OUTPUT aus der Dateiliste, eine Datei je Zeile. */
export function probeOutput(text) {
  const files = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  return `probe=${probeScope(files)}\nplattform=${platformScope(files)}\n`
}
