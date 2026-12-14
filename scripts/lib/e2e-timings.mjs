// Auswertung eines JSON-Berichts von Playwright (`reporter: json`): Zeit je Datei und je Fall.

/**
 * Alle Fälle eines Berichts mit Datei, Titel und Dauer aller Versuche.
 * @param {any} report
 * @returns {{ file: string, title: string, ms: number }[]}
 */
export function testsOf(report) {
  /** @type {{ file: string, title: string, ms: number }[]} */
  const found = []
  /** @param {any} suite @param {string[]} path */
  const walk = (suite, path) => {
    const titles = suite.title && suite.title !== suite.file ? [...path, suite.title] : path
    for (const spec of suite.specs ?? []) {
      const ms = (spec.tests ?? [])
        .flatMap((/** @type {any} */ test) => test.results ?? [])
        .reduce((/** @type {number} */ sum, /** @type {any} */ result) => sum + (result.duration ?? 0), 0)
      found.push({ file: spec.file ?? suite.file, title: [...titles, spec.title].join(' › '), ms })
    }
    for (const child of suite.suites ?? []) walk(child, titles)
  }
  for (const suite of report.suites ?? []) walk(suite, [])
  return found
}

/**
 * Zeit und Zahl der Fälle je Datei, die langsamste zuerst.
 * @param {any} report
 */
export function fileTimings(report) {
  /** @type {Map<string, { file: string, ms: number, tests: number }>} */
  const files = new Map()
  for (const { file, ms } of testsOf(report)) {
    const entry = files.get(file) ?? { file, ms: 0, tests: 0 }
    entry.ms += ms
    entry.tests += 1
    files.set(file, entry)
  }
  return [...files.values()].sort((a, b) => b.ms - a.ms)
}

/**
 * Die `count` langsamsten Fälle.
 * @param {any} report
 * @param {number} count
 */
export function slowestTests(report, count) {
  return testsOf(report)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, count)
}
