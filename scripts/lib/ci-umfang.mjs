// Umfang eines Pull Requests für die CI (infrastructure/23). Reine Doku braucht nur die Schnellprüfung; geänderte
// Abhängigkeiten brauchen zusätzlich Node 26. Im Zweifel gilt alles als Code.
//
// Doku: docs/, .scratch/, .claude/ und Markdown im Wurzelordner. Nicht Doku: .github/ (ci-workflows.test.ts liest die
// Workflows) und Markdown unter fixtures/ oder src/ (Testdaten). scripts/lib/eslint-e2e.mjs liest nur die Namen der
// Bereiche unter .scratch/; ein neuer Bereich ändert keine Regel, bis ein E2E-Test ihn nennt, und das ist Code.

const DOCS = [/^docs\//, /^\.scratch\//, /^\.claude\//, /^[^/]+\.md$/]
const DEPENDENCIES = new Set(['package.json', 'package-lock.json', '.nvmrc'])

/** Was ein Pull Request mit diesen Dateien prüfen muss. Eine leere Liste prüft alles. */
export function ciScope(files) {
  if (files.length === 0) return { code: true, dependencies: true }
  return {
    code: files.some((file) => !DOCS.some((pattern) => pattern.test(file))),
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
