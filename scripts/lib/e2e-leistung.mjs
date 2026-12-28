// Die Messung der Leistung auf Verlangen (remote-control/363, `node tests/e2e/run.mjs --stage=leistung`): Wege am Handy
// wiederholen, ihre Zeiten zusammenfassen und das Ergebnis als Datei und Tabelle. Zeiten entscheiden nie über grün oder
// rot, Rechner sind verschieden schnell. Rot ist ein Lauf, in dem ein Weg nicht ankommt oder eine Messung fehlt.

/**
 * @typedef {{ name: string, run: () => Promise<void>, back?: () => Promise<void> }} Way `run` endet am Ziel; `back` geht
 *   ungemessen dorthin zurück, wo der nächste Weg beginnt.
 * @typedef {{ name: string, count: number, medianMs: number, p90Ms: number, longestMs: number }} WayTimes
 * @typedef {{ name: string, count: number, totalMs: number, onThreadMs: number, medianMs: number, p90Ms: number, longestMs: number, errors: number }} Operation
 * @typedef {{ operations: Operation[], threadCpuMs: number, unnamedMs: number, elapsedMs: number, stalls: { count: number, totalMs: number, longest: { ms: number, during: string[] }[] } }} Recording
 * @typedef {{ name: string, ways: WayTimes[], recording?: Recording | undefined }} Phase
 */

const round = (/** @type {number} */ ms) => Math.round(ms * 10) / 10

/**
 * Anzahl, Median, 90-%-Wert (nächster Rang) und längster Lauf.
 * @param {string} name
 * @param {readonly number[]} times
 * @returns {WayTimes}
 */
export function wayTimes(name, times) {
  const sorted = times.toSorted((a, b) => a - b)
  const rank = (/** @type {number} */ share) => round(sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)] ?? 0)
  return { name, count: sorted.length, medianMs: rank(0.5), p90Ms: rank(0.9), longestMs: rank(1) }
}

/**
 * Geht jeden Weg `rounds`-mal, reihum, damit kein Weg nur am Anfang oder Ende misst.
 * @param {readonly Way[]} ways
 * @param {number} rounds
 * @param {() => number} [now]
 */
export async function measureWays(ways, rounds, now = () => performance.now()) {
  const times = ways.map(() => /** @type {number[]} */ ([]))
  for (let turn = 0; turn < rounds; turn++)
    for (const [index, { name, run, back }] of ways.entries()) {
      const began = now()
      try {
        await run()
      } catch (cause) {
        throw new Error(`Der Weg „${name}“ kam in Runde ${turn + 1} nicht ans Ziel.`, { cause })
      }
      times[index]?.push(now() - began)
      await back?.()
    }
  return ways.map(({ name }, index) => wayTimes(name, times[index] ?? []))
}

/**
 * Was dem Ergebnis fehlt; leer, wenn die Messung vollständig ist.
 * @param {readonly Phase[]} phases
 * @returns {string[]}
 */
export function missingParts(phases) {
  if (!phases.length) return ['Es gibt keine Messung.']
  return phases.flatMap(({ name, ways, recording }) => [
    ...(ways.length ? [] : [`${name}: kein Weg gemessen`]),
    ...ways.filter(({ count }) => !count).map((way) => `${name}: „${way.name}“ ohne Zeit`),
    ...(recording?.operations.length ? [] : [`${name}: keine Rangliste`])
  ])
}

/**
 * Das Ergebnis als Datei: Zahlen, Namen aus dem Code und was zwei Läufe vergleichbar macht, ohne Pfade und Rechnernamen.
 * @param {{ commit: string, project: Record<string, number>, phases: readonly Phase[] }} measured
 * @param {{ platform: string, cores: number, memoryBytes: number }} machine
 */
export function performanceReport({ commit, project, phases }, { platform, cores, memoryBytes }) {
  const machine = { platform, cores, memoryGb: Math.round(memoryBytes / 1024 ** 3) }
  return { version: 1, commit, machine, project, phases }
}

const MOST_LINES = 15
const cells = (/** @type {readonly (string | number)[]} */ values) => `| ${values.join(' | ')} |`

/**
 * Das Ergebnis zum Lesen und zum Ablegen im Ticket.
 * @param {ReturnType<typeof performanceReport>} report
 */
export function reportText({ commit, machine, project, phases }) {
  const lines = [
    `Leistung auf ${commit.slice(0, 10)}, ${machine.platform}, ${machine.cores} Kerne, ${machine.memoryGb} GB`,
    Object.entries(project)
      .map(([name, count]) => `${name}: ${count}`)
      .join(', ')
  ]
  for (const { name, ways, recording } of phases) {
    lines.push('', `## ${name}`, '', cells(['Weg', 'Anzahl', 'Median ms', '90 % ms', 'Längster ms']))
    lines.push(cells(['---', '--:', '--:', '--:', '--:']))
    for (const way of ways) lines.push(cells([way.name, way.count, way.medianMs, way.p90Ms, way.longestMs]))
    if (!recording) continue
    lines.push('', cells(['Vorgang', 'Anzahl', 'Summe ms', 'Median ms', '90 % ms', 'Längster ms', 'Fehler']))
    lines.push(cells(['---', '--:', '--:', '--:', '--:', '--:', '--:']))
    for (const each of recording.operations.slice(0, MOST_LINES)) {
      const times = [each.totalMs, each.medianMs, each.p90Ms, each.longestMs].map(round)
      lines.push(cells([each.name, each.count, ...times, each.errors]))
    }
    const { stalls } = recording
    lines.push(
      '',
      `Hauptprozess: ${round(recording.threadCpuMs)} ms gerechnet in ${round(recording.elapsedMs)} ms, davon ${round(recording.unnamedMs)} ms ohne Namen. ` +
        `Stillstände: ${stalls.count}, zusammen ${round(stalls.totalMs)} ms, längster ${round(stalls.longest[0]?.ms ?? 0)} ms.`
    )
  }
  return lines.join('\n')
}
