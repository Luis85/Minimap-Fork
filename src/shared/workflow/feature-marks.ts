/**
 * Die Markierungen eines Features, „Autopilot“ (always-on-agents/20, Spec Q86, Q93) und „Fastlane“ (workflows/87):
 * `autopilot: true` und `fastlane: true` im Frontmatter seiner `spec.md`, neben `epic:`.
 * Gelesen in `featureInfo` (`markdown.ts`), gesetzt und entfernt in `spec-write.ts`; hier, welche Features
 * „Alle Features des Epics“ meint. Reine Funktionen; geschrieben wird in `src/main/workflow/write-marks.ts`.
 */
import type { Feature } from './model'

/**
 * „Alle Features des Epics“ (Q86, Q116): die Features mit diesem `epic:`, in
 * der Reihenfolge des Boards, ohne eingestellte (deren Schalter ist gesperrt).
 */
export function epicFeatureIds(features: readonly Pick<Feature, 'id' | 'epic' | 'sunset'>[], epic: string): string[] {
  if (!epic) return []
  return features.filter((one) => one.epic === epic && !one.sunset).map(({ id }) => id)
}

/**
 * Der Schalter am Epic (Q116): wie viele seiner Features (`epicFeatureIds`) den
 * Autopilot an haben, von wie vielen. `isOn` sagt es je Feature, die Ansicht
 * etwa mit dem Wert, der gerade geschrieben wird.
 */
export function epicAutopilot<F extends Pick<Feature, 'id' | 'epic' | 'sunset'>>(
  features: readonly F[],
  epic: string,
  isOn: (feature: F) => boolean
): { on: number; of: number } {
  const members = features.filter((one) => !!epic && one.epic === epic && !one.sunset)
  return { on: members.filter(isOn).length, of: members.length }
}
