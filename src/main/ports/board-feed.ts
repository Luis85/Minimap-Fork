/**
 * Port „Dem Board folgen“ (workflow-board/71): Board, Konfiguration und Session-Vorlagen einer Umgebung, je als Stand mit
 * Änderungen, ohne Fenster. Umgesetzt in `src/main/workflow/board-feed.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `boardFeed`. Jeder Aufrufer bekommt seine eigene Sicht: Was in Minimaps Datenordner
 * liegt, gehört nur dem Besitzer (agenten-zugriff/65).
 */
import type { BoardChange } from '../../shared/workflow/board-change'
import type { WorkflowConfigState, WorkflowSnapshot } from '../../shared/workflow/model'
import type { TemplateLists } from '../../shared/workflow/templates'
import type { Feed } from './feed'

export interface BoardFeed {
  /** Das Board mit den geltenden Fassungen aus den Worktrees; mit `feature` nur dieses, auch bevor es entsteht. */
  board(feature?: string): Feed<WorkflowSnapshot, BoardChange>
  /** Die Konfiguration und woher sie kommt. */
  config(): Feed<WorkflowConfigState>
  /** Die Session-Vorlagen aus dem Repository und die lokalen, noch nicht zusammengeführt. */
  templates(): Feed<TemplateLists>
}
