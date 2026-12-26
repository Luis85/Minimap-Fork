/**
 * Port „Projektkarte“ (workflow-board/71): Ideen, Features, Tickets, Sessions, Worktrees und Pull Requests einer
 * Umgebung mit ihren Bezügen, ohne Fenster. Umgesetzt in `src/main/project-map/`; den Dienst gibt es über
 * `EnvironmentServices` unter `projectMap`.
 */
import type { MapData, FeaturePlan } from '../../shared/project-map'
import type { Refused } from '../../shared/file-problem'
import type { Feed } from './feed'

export interface ProjectMap {
  /** Die Karte und jede Änderung; Sessions nur, die in den letzten `days` Tagen etwas taten. */
  map(days: number): Feed<MapData>
  /** Die Pläne eines Features mit Kennungen, jedes Mal neu gelesen; ein unbekanntes Feature hat keine. */
  plans(feature: string): Promise<{ plans: FeaturePlan[] } | Refused<'unavailable'>>
}
