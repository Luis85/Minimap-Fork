/**
 * Port „Features und Epics des Boards“ (workflow-board/80): anlegen, bearbeiten, zuordnen, einstellen und Sessions
 * verknüpfen, ohne Fenster. Umgesetzt in `src/main/workflow/board-features.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `boardFeatures`, mit den Dateien, wie sein Aufrufer sie sieht.
 */
import type { SessionId } from '../../shared/brands'
import type { CreateResult, FeatureEditResult, FeatureMark, SunsetResult } from '../../shared/workflow/model'

/** Ein Ergebnis, an dessen Erfolg der Stand der `spec.md` nach dem Schreiben steht; leer, wenn es keine gibt. */
export type Revised<Result extends { kind: string }> = Result extends { kind: 'saved' | 'created' }
  ? Result & { revision: string }
  : Result

export type FeatureWrite = Revised<FeatureEditResult>

/** Ein neues Feature. */
interface NewBoardFeature {
  slug: string
  title: string
  description: string
  epic?: string | undefined
  /** Ersetzt die Einstellung `featureSession`: das Ticket „Erstes Konzept“. Eine Session startet nie. */
  startSession?: boolean | undefined
  /** Einen vorhandenen Ordner nur um Fehlendes ergänzen. */
  complete?: boolean | undefined
}

export interface BoardFeatures {
  /** Kennt das Board die Worktrees der Umgebung? Sonst gilt für die Tickets der Hauptordner allein. */
  worktreesKnown(): boolean
  /** Legt Ordner, `spec.md` und `issues/` an; scheitert es, geht das Angefangene wieder weg. */
  create(input: NewBoardFeature): Promise<Revised<CreateResult>>
  /** Name, Beschreibung und, wenn genannt, das Epic (`''` entfernt es), wenn `spec.md` noch den Stand `hash` hat. */
  edit(input: {
    feature: string
    hash: string
    title: string
    description: string
    epic?: string | undefined
  }): Promise<FeatureWrite>
  /** Setzt oder entfernt (`''`) nur das Epic, je Feature über seinen Stand; ein Fehler hält die anderen nicht auf. */
  assignEpic(
    epic: string,
    features: readonly { feature: string; hash: string }[]
  ): Promise<{ feature: string; result: FeatureWrite }[]>
  /**
   * Setzt oder entfernt eine Marke an den genannten Features oder an jedem aktiven eines Epics, für den Stand beim
   * Schreiben; ein Fehler hält die anderen nicht auf. Dass nur der Mensch sie setzt, prüft das Tor.
   */
  mark(
    mark: FeatureMark,
    on: boolean,
    target: { features: readonly string[] } | { epic: string }
  ): Promise<{ feature: string; result: FeatureWrite }[]>
  /** Offene Tickets werden `wontfix`, dann ist das Feature eingestellt. */
  sunset(feature: string, reason: string): Promise<Revised<SunsetResult>>
  /** Das Feature ist wieder aktiv; mit `restoreTickets` auch seine Tickets. */
  revive(feature: string, restoreTickets: boolean): Promise<Revised<SunsetResult>>
  linkSession(feature: string, session: SessionId): Promise<FeatureWrite>
  unlinkSessions(feature: string, sessions: readonly SessionId[]): Promise<FeatureWrite>
  /** Nur im Profil (kosten/13), nie im Repository. */
  linkEpicSession(epic: string, session: SessionId): { kind: 'saved' | 'failed' }
}
