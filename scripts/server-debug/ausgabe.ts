/** Texte von `npm run server:debug`. Rein. */
import type { Measurement, Step } from './messung.ts'
import { wasBusy, type LogReport } from './protokoll.ts'

export const clock = (at: number): string => new Date(at).toLocaleTimeString('de-DE', { hour12: false })
const day = (at: number): string => new Date(at).toLocaleString('de-DE', { hour12: false })
export const seconds = (ms: number): string => `${(ms / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s`

export function reportText({ starts, afterCrash, stalls, problems }: LogReport, from: number): string {
  const lines = [`Protokoll seit ${day(from)}`, `Starts: ${starts.map(day).join(', ') || 'keiner'}`]
  if (afterCrash.length) lines.push(`Davor ohne geordnetes Ende: ${afterCrash.map(day).join(', ')}`)
  lines.push(`Stillstände ab 1 s: ${stalls.count}, zusammen ${seconds(stalls.totalMs)}`)
  for (const stall of stalls.longest)
    lines.push(
      `  ${day(stall.at)}  ${seconds(stall.ms)}, ${wasBusy(stall) ? 'rechnete' : 'wartete'}: ${stall.during.join(', ') || 'ohne Namen'}`
    )
  if (stalls.operations.length) lines.push('Dabei liefen am häufigsten (ein Hinweis, keine Ursache):')
  for (const { name, count, ms } of stalls.operations)
    lines.push(`  ${name}: ${count}-mal, Stillstände von ${seconds(ms)}`)
  lines.push(`Warnungen und Fehler: ${problems.reduce((sum, { count }) => sum + count, 0)}`)
  for (const { level, operation, count, last, message } of problems)
    lines.push(`  ${count}-mal ${level} ${operation}${message ? `: ${message}` : ''} (zuletzt ${day(last)})`)
  return lines.join('\n')
}

export function stepText({ load, memoryMb, phones, agents, freeMb }: Step): string {
  return [
    `Hauptthread ${load ?? '?'} %`,
    `Speicher ${memoryMb} MB`,
    `Handyverbindungen ${phones}`,
    `laufende Agenten ${agents}`,
    `frei am Rechner ${freeMb} MB`
  ].join(' · ')
}

const ROWS: [string, (measured: Measurement) => string][] = [
  ['Dauer', ({ from, to }) => seconds(to - from)],
  ['Last im Mittel', ({ meanLoad }) => `${meanLoad} %`],
  ['Last höchstens', ({ highestLoad }) => `${highestLoad} %`],
  ['Schritte über 40 %', ({ over40, steps }) => `${over40} von ${steps}`],
  ['Schritte über 80 %', ({ over80, steps }) => `${over80} von ${steps}`],
  ['Speicher höchstens', ({ highestMemoryMb }) => `${highestMemoryMb} MB`],
  ['Frei am Rechner mindestens', ({ lowestFreeMb }) => `${lowestFreeMb} MB`],
  ['Stillstände ab 1 s', ({ stalls, stallMs }) => `${stalls}, zusammen ${seconds(stallMs)}`],
  ['Längster Stillstand', ({ longestStallMs }) => seconds(longestStallMs)],
  ['Handyverbindungen höchstens', ({ mostPhones }) => String(mostPhones)],
  ['Laufende Agenten höchstens', ({ mostAgents }) => String(mostAgents)],
  ['Schritte ohne Server', ({ away }) => String(away)]
]

/** Die Messung als Markdown-Tabelle, daneben eine frühere. */
export function measurementText(measured: Measurement, earlier?: Measurement): string {
  const heads = [...(earlier ? [`Früher (${day(earlier.from)})`] : []), `Jetzt (${day(measured.from)})`]
  const rows = ROWS.map(([name, of]) => [name, ...(earlier ? [of(earlier)] : []), of(measured)])
  return [['', ...heads], heads.map(() => '---').toSpliced(0, 0, '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n')
}
