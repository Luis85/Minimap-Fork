// Prüft einen E2E-Lauf gegen die Fallliste, die Playwright vor dem Lauf für dieselbe Auswahl meldet
// (`playwright test --list --reporter=json` mit Stufe, Teil, Dateien und MINIMAP_E2E_GREP; testing/108):
// Jeder gelistete Fall ist bestanden. Ein Fall in `test.fixme` (Quarantäne mit Ticket,
// docs/e2e-teststrategie.md) zählt nicht als fehlend; ein Fall in `test.skip` lässt den Lauf scheitern.

/**
 * @typedef {{ id: string, file: string, title: string, path: string }} Case
 * Ein Fall: `id` ist die Kennung, die Playwright in Liste und Bericht gleich vergibt; `title` der eigene Titel
 * (`MINIMAP_E2E_GREP` wählt darüber), `path` Datei und Titelpfad für die Ausgabe.
 * @typedef {{ listed: number, passed: number, missing: Case[], notRun: Case[], skipped: Case[], failed: Case[], quarantined: Case[] }} Verdict
 * `missing`: fehlt im Bericht; `notRun`: im Bericht, aber ohne Lauf und ohne Grund, etwa die übrigen Fälle einer Datei,
 * deren `beforeAll` scheiterte, oder nach einem Abbruch.
 */

/**
 * Die Fälle eines JSON-Berichts von Playwright, je Kennung mit Status und Anmerkungen des Falls.
 * @param {any} report
 * @returns {Map<string, { case: Case, status: string, annotations: string[] }>}
 */
function casesOf(report) {
  /** @type {Map<string, { case: Case, status: string, annotations: string[] }>} */
  const cases = new Map()
  /** @param {any} suite @param {string[]} titles */
  const walk = (suite, titles) => {
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests ?? [])
        cases.set(`${spec.id}|${test.projectName ?? ''}`, entryOf(suite, spec, test, titles))
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title])
  }
  // Die oberste Gruppe ist die Datei; ihr Titel steht schon als `file` vorn.
  for (const suite of report?.suites ?? []) walk(suite, [])
  return cases
}

/**
 * Ein Fall des Berichts mit Status und Anmerkungen.
 * @param {any} suite @param {any} spec @param {any} test @param {string[]} titles
 * @returns {{ case: Case, status: string, annotations: string[] }}
 */
function entryOf(suite, spec, test, titles) {
  const file = spec.file ?? suite.file
  const path = [file, ...titles, spec.title].join(' › ')
  const annotations = (test.annotations ?? []).map((/** @type {any} */ entry) => entry?.type)
  return { case: { id: spec.id, file, title: spec.title, path }, status: test.status, annotations }
}

/**
 * Vergleicht die Liste vor dem Lauf mit dem Bericht danach. Ein Fall ohne Eintrag im Bericht fehlt, einer ohne Lauf
 * und ohne Grund lief nicht; einer mit `skip` ist übersprungen, einer mit `fixme` in Quarantäne.
 * @param {any} list Bericht von `--list --reporter=json`
 * @param {any} result `result.json` des Laufs
 * @returns {Verdict}
 */
export function compareCases(list, result) {
  const ran = casesOf(result)
  /** @type {Verdict} */
  const verdict = { listed: 0, passed: 0, missing: [], notRun: [], skipped: [], failed: [], quarantined: [] }
  for (const [id, expected] of casesOf(list)) {
    verdict.listed++
    const actual = ran.get(id)
    const annotations = [...expected.annotations, ...(actual?.annotations ?? [])]
    if (actual?.status === 'expected') verdict.passed++
    else if (annotations.includes('fixme')) verdict.quarantined.push(expected.case)
    else if (actual?.status === 'unexpected' || actual?.status === 'flaky') verdict.failed.push(expected.case)
    else if (!actual) verdict.missing.push(expected.case)
    else if (annotations.includes('skip')) verdict.skipped.push(expected.case)
    else verdict.notRun.push(expected.case)
  }
  return verdict
}

/**
 * Ob der Lauf besteht: mindestens ein gelisteter Fall, keiner fehlt, lief nicht, ist übersprungen oder gescheitert.
 * @param {Verdict} verdict
 */
export function verdictPasses(verdict) {
  const { listed, missing, notRun, skipped, failed } = verdict
  return listed > 0 && !missing.length && !notRun.length && !skipped.length && !failed.length
}

/**
 * Die Ausgabe zum Urteil: eine Zeile mit den Zahlen, dann je Fall, was mit ihm war.
 * @param {Verdict} verdict
 * @returns {string[]}
 */
export function verdictLines(verdict) {
  if (!verdict.listed) return ['Playwright listet für diese Auswahl keinen Fall: Filter oder Specs prüfen.']
  return [
    `${verdict.listed} Fälle gelistet, ${verdict.passed} bestanden, ${verdict.missing.length} fehlen, ${verdict.notRun.length} nicht gelaufen, ` +
      `${verdict.skipped.length} übersprungen, ${verdict.failed.length} gescheitert, ${verdict.quarantined.length} in Quarantäne.`,
    ...verdict.missing.map(({ path }) => `  Fehlt: ${path}`),
    ...verdict.notRun.map(({ path }) => `  Nicht gelaufen: ${path}`),
    ...verdict.skipped.map(({ path }) => `  Übersprungen: ${path}`),
    ...verdict.failed.map(({ path }) => `  Gescheitert: ${path}`),
    ...verdict.quarantined.map(({ path }) => `  In Quarantäne (test.fixme): ${path}`)
  ]
}

/**
 * Die Fälle, die `parallel.mjs` einzeln wiederholen darf: die gescheiterten und die, die ihretwegen nicht liefen (die
 * übrigen einer Datei nach gescheitertem `beforeAll`). Fehlt daneben ein Fall im Bericht oder ist einer übersprungen,
 * macht kein Wiederholen den Lauf grün; dann `undefined`, ebenso ohne Urteil oder ohne gescheiterten Fall.
 * @param {Verdict | undefined} verdict
 * @returns {Case[] | undefined}
 */
export function repeatableFailures(verdict) {
  if (!verdict?.listed || verdict.missing.length || verdict.skipped.length || !verdict.failed.length) return undefined
  return [...verdict.failed, ...verdict.notRun]
}
