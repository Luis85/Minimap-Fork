/**
 * Ob die Bedingungen eines Schritts gelten (workflows/73), nur aus dem gelesenen Stand von GitHub. Ein Ergebnis der CI
 * und ein Review zählen allein am aktuellen Kopf-Commit; ein geschlossener Pull Request und einer aus einem Fork zählen
 * nie. Der Text des Agenten kommt hier nicht vor.
 */
import * as v from 'valibot'
import { branchName } from '../../../shared/git/checkout-ids'
import { pullRequestNumber } from '../../../shared/pull-request-watch'
import { fillReferences } from '../../../shared/workflows/bindings'
import type { EngineValues } from '../../../shared/workflows/engine'
import type { Fact, FactsCompletion } from '../../../shared/workflows/facts'
import type { WatchedPull } from '../../ports/pull-request-watch'

/** Die Bedingungen mit den Werten des Laufs: welcher Pull Request, welcher Zweig. */
interface FactTargets {
  pull: number | undefined
  conditions: Fact[]
}

/** `running`: Es fehlt nur noch das Ende der CI auf dem aktuellen Commit. */
type Standing = 'met' | 'running' | 'open'

function filled(text: string, values: EngineValues): string | undefined {
  const result = fillReferences(text, (name) =>
    Object.hasOwn(values, name) ? { value: String(values[name]) } : { reason: 'unknown' }
  )
  return 'text' in result ? result.text.trim() : undefined
}

/** Ohne gültige Nummer oder gültigen Zweig gibt es nichts zu prüfen: Der Auftrag geht dann gar nicht erst raus. */
export function factTargets({ pull, conditions }: FactsCompletion, values: EngineValues): FactTargets | undefined {
  const number = pull === undefined ? undefined : v.safeParse(pullRequestNumber, filled(pull, values))
  if (number && !number.success) return undefined
  const resolved: Fact[] = []
  for (const fact of conditions) {
    if (fact.kind !== 'opened') {
      resolved.push(fact)
      continue
    }
    const branch = v.safeParse(v.pipe(v.string(), v.nonEmpty(), branchName), filled(fact.branch, values))
    if (!branch.success) return undefined
    resolved.push({ ...fact, branch: branch.output })
  }
  return { pull: number && Number(number.output), conditions: resolved }
}

function judgedAt({ reviews, commit }: WatchedPull) {
  return reviews.findLast((review) => review.verdict !== null && review.commit === commit)?.verdict
}

/** Wie `fact` am Pull Request steht; `opened` prüft `openedSince`. */
function holds(fact: Exclude<Fact, { kind: 'opened' }>, pull: WatchedPull): Standing {
  switch (fact.kind) {
    case 'checks-passed':
      if (pull.checks === 'running') return 'running'
      return pull.checks === 'passed' ? 'met' : 'open'
    case 'draft':
      return pull.draft === fact.draft ? 'met' : 'open'
    case 'label':
      return pull.labels.includes(fact.label) ? 'met' : 'open'
    case 'review':
      return judgedAt(pull) === fact.verdict ? 'met' : 'open'
  }
}

/** Alle Bedingungen zusammen; `since` ist der Beginn des Schritts. */
export function standingOf({ pull, conditions }: FactTargets, pulls: readonly WatchedPull[], since: number): Standing {
  const own = pulls.filter((item) => item.open && !item.fork)
  const target = own.find(({ number }) => number === pull)
  const standings = conditions.map((fact): Standing => {
    if (fact.kind === 'opened')
      return own.some((item) => item.branch === fact.branch && item.createdAt >= since) ? 'met' : 'open'
    return target ? holds(fact, target) : 'open'
  })
  if (standings.includes('open')) return 'open'
  return standings.includes('running') ? 'running' : 'met'
}
