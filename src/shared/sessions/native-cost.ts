/**
 * Was ein nativer Chat gekostet hat und was jeder seiner Läufe (remote-control/229). Gespeichert ist, was der Anbieter
 * meldet, und nicht jeder zählt gleich: Claude nennt nach jedem Lauf die Summe seiner Session bis dahin, auch je Modell.
 * Ein Zweig ist bei ihm eine eigene Session, seine Summe beginnt ohne die Kosten des Ursprungs.
 */
import { isClaudeInstance } from '../accounts/instance'
import type { RunMeter } from './native-meter'
import type { NativeEvent } from './native-session'

interface Reported {
  readonly events: readonly NativeEvent[]
}
interface RunCost {
  /** Fehlt, wenn der Anbieter zu diesem Lauf nichts meldete. */
  costUSD?: number
  models: RunMeter['models']
}

/** Ob eine Meldung die Läufe davor enthält. Wer hier nicht steht, meldet je Lauf. */
const countsOn = isClaudeInstance

/** Beträge kommen auf Millionstel Dollar; mehr Stellen sind Rest vom Rechnen. */
const exact = (usd: number): number => Math.round(usd * 1e6) / 1e6

/** Die letzte Meldung eines Laufs gilt für ihn. */
const reportOf = ({ events }: Reported) => events.findLast((event) => event.kind === 'usage')

/** Was jeder Lauf allein gekostet hat. Nach einem Lauf ohne Meldung enthält der nächste auch dessen Kosten. */
export function runCosts(providerId: string, turns: readonly Reported[]): RunCost[] {
  let before = 0
  let modelsBefore = new Map<string, number>()
  return turns.map((turn) => {
    const report = reportOf(turn)
    const models = report?.meter?.models ?? []
    if (report?.costUSD === undefined) return { models }
    const { costUSD } = report
    if (!countsOn(providerId)) return { costUSD, models }
    // Eine kleinere Summe als davor heißt: Die Zählung begann neu.
    if (costUSD < before) {
      before = 0
      modelsBefore = new Map()
    }
    const own = {
      costUSD: exact(costUSD - before),
      models: models.map(({ model, costUSD: usd }) => ({
        model,
        costUSD: exact(Math.max(0, usd - (modelsBefore.get(model) ?? 0)))
      }))
    }
    before = costUSD
    for (const { model, costUSD: usd } of models) modelsBefore.set(model, usd)
    return own
  })
}

/** Was der Chat bis jetzt gekostet hat; ohne eine einzige Meldung ist es unbekannt, nicht 0. */
export function chatCost(providerId: string, turns: readonly Reported[]): number | undefined {
  const known = runCosts(providerId, turns).flatMap(({ costUSD }) => costUSD ?? [])
  return known.length ? exact(known.reduce((all, usd) => all + usd, 0)) : undefined
}
