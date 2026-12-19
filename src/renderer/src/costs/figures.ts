/**
 * Werte einer Summenzeile (kosten/06, 07) und die Kennzahlen aus kosten/12 bei einer Summe:
 * Werkzeugaufrufe (davon fehlgeschlagen), Subagenten, geänderte Dateien, Zeilen und Prompts;
 * dazu die Aufschlüsselung nach Werkzeug.
 */
import type { MetricsSum } from '../../../shared/claude-data/session-metrics'
import { m } from '../composables/use-i18n'
import { basisLabel, formatAmount, formatCount, type AmountBasis, type CostAmount } from './format'

/**
 * Ein Wert der Summenzeile: die Zahl laut, das Wort danach leise, ein Hinweis dahinter.
 * Mit `amount` zeigt die Zeile den Betrag selbst (Unbekanntes leise), `value` ist dann sein Text.
 */
export interface CostFigure {
  value: string
  label: string
  note?: string
  amount?: CostAmount
}

/** Ein Betrag als Wert der Summenzeile: „12,34 $ geschätzt“; ganz ohne Preis nur „Preis unbekannt“. */
export function amountFigure(amount: CostAmount, basis: AmountBasis): CostFigure {
  return { value: formatAmount(amount), label: amount.kind === 'unknown' ? '' : basisLabel(basis), amount }
}

const total = (counts: Record<string, number>): number => Object.values(counts).reduce((sum, count) => sum + count, 0)

const figure = (value: string, label: string, note?: string): CostFigure =>
  note === undefined ? { value, label } : { value, label, note }

export function metricFigures(sum: MetricsSum): CostFigure[] {
  const words = m().costs.metrics
  const failed = total(sum.failedTools)
  return [
    figure(formatCount(total(sum.tools)), words.toolCalls, failed ? words.failed(formatCount(failed)) : undefined),
    figure(formatCount(sum.subagents), words.subagents),
    figure(
      formatCount(sum.changedFiles.length),
      words.changedFiles,
      sum.outsideFiles ? words.outsideFiles(formatCount(sum.outsideFiles)) : undefined
    ),
    ...lineFigures(sum.reported),
    figure(formatCount(sum.prompts), words.prompts)
  ]
}

/** Zeilen aus `cost-state`; meldet keine Session sie, steht „Zeilen unbekannt“ statt einer Null. */
function lineFigures(reported: MetricsSum['reported']): CostFigure[] {
  const words = m().costs
  if (reported.linesAdded === undefined && reported.linesRemoved === undefined) {
    return [figure(words.amount.missing, words.metrics.linesMissing)]
  }
  return [
    figure(`+${formatCount(reported.linesAdded ?? 0)}`, words.metrics.linesAdded),
    figure(`−${formatCount(reported.linesRemoved ?? 0)}`, words.metrics.linesRemoved)
  ]
}

export interface ToolRow {
  name: string
  calls: number
  failed: number
}

/** Je Werkzeug Aufrufe und Fehler, die meisten Aufrufe zuerst, Gleiche nach Name. */
export function toolRows(sum: Pick<MetricsSum, 'tools' | 'failedTools'>): ToolRow[] {
  const names = [...new Set([...Object.keys(sum.tools), ...Object.keys(sum.failedTools)])]
  return names
    .map((name) => ({ name, calls: sum.tools[name] ?? 0, failed: sum.failedTools[name] ?? 0 }))
    .sort((a, b) => b.calls - a.calls || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}
