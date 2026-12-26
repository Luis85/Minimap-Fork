---
stage: verify
---

# 80: Board schreiben: Features und Epics

**What to build:** Ein Aufrufer mit `control` legt Features an, ändert sie, ordnet sie Epics zu, stellt sie ein und verknüpft Sessions mit Features und Epics, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 72

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 124, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (7): `workflow.createFeature`, `workflow.editFeature`, `workflow.linkFeatureSession`, `workflow.linkEpicSession`, `workflow.unlinkFeatureSession`, `workflow.assignEpic`, `workflow.sunsetFeature`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B3. Präfix der Operationen: `board.*` (E146).

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `board-feature-parity.test.ts` (gleiche Dateien über Fenster und CLI je Operation, alte Antwortform) und `serve-core.board-features.test.ts` (Kern ohne Fenster) grün · e0fe42ca
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · 0f4316e2
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-features.test.ts` grün: jede Operation wirkt ohne Fenster und nur im eigenen Ordner · e0fe42ca
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-feature-parity.test.ts` grün: unter „Steuern“ ändert die CLI nichts, jede Ablehnung mit Grund, Abbruch mitten im Schreiben · e0fe42ca
- [x] Die Operation zu `workflow.editFeature` nimmt kein Feld `autopilot`: Die Autopilot-Marke setzt nur `workflow.setFeatureAutopilot` aus 86 (E124). Das Fenster setzt die Marke beim Bearbeiten eines Features darüber.
  - Prüfung: critical · Test: Schema ohne `autopilot`; Komponententest: „Feature bearbeiten“ setzt und entfernt die Marke weiter · manual
  - Beleg: test · `board-feature-parity.test.ts` „die Marken setzt nur der Mensch“ und `EditFeatureDialog.test.ts` grün · e0fe42ca
- [x] `workflow.createFeature` mit `startSession` legt nur das Ticket „Erstes Konzept“ an und startet keine Session. Der Wächter eines neu angelegten Basisordners gehört zur Umgebung, nicht zu einem Fenster.
  - Prüfung: standard · Test ohne Fenster: Feature in einem neuen Basisordner, der Strom des Boards aus 71 meldet es · manual
  - Beleg: test · `serve-core.board-features.test.ts` grün: keine Operation startet eine Session; ein Feature in einem neuen Basisordner erscheint im Strom, ohne Fenster · e0fe42ca
- [x] `workflow.linkEpicSession` schreibt nur ins Profil (`epic-sessions.json`), nie ins Repository.
  - Prüfung: standard · Test: kein geänderter Pfad im Projektordner · manual
  - Beleg: test · `board-feature-parity.test.ts` „die Session eines Epics steht nur im Profil“ grün · e0fe42ca

## Comments

- 2026-12-25 (ABGLEICH-4): Die Marke `fastlane` setzt nur der Mensch, wie `autopilot` (E258; für Pull Requests E264). `workflow.editFeature` nimmt seit #333 auch das Feld `fastlane` (`src/shared/contract/workflow.ts`). Für die Operation gilt dasselbe wie im fünften Kriterium für `autopilot`: Sie nimmt es nicht; die Marke setzt nur `workflow.setFeatureFastlane` (86).
- 2026-12-25 (Einordnung von #284): Kein neues Kriterium. Das Feature „Ohne Feature“ ist ein gewöhnlicher Ordner mit `imported_bucket: "without-feature"` in `spec.md`; Bearbeiten, Epic und Einstellen gehen im Fenster wie bei jedem anderen, und die Operationen halten es ebenso. Beim Vergleich der Dateien gehört ein solches Feature dazu: Das Feld muss jede Änderung überstehen, sonst legt das nächste Ticket ohne Feature einen zweiten Ordner an.
- 2026-12-26, vor dem Bau am Dienst bestätigt (`src/main/workflow/write-feature.ts`, `write-spec.ts`, `write-sunset.ts`, `src/main/adapters/app-data/epic-sessions.ts`): Alle sieben Einträge sind schreibend mit `control`, Antwortform Ergebnis, und brauchen kein Fenster. Die Kennungen stehen im Nachtrag „Umzug der Features und Epics“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflow.sunsetFeature` wird zu `board.sunset-feature` und `board.revive-feature`. Heute entscheidet allein, ob `reason` fehlt; wer das Feld vergisst, belebte das Feature sonst wieder.
  - `startSession` heißt in `board.create-feature` `firstTicket`, weil keine Session startet.
  - Weder `autopilot` noch `fastlane` nimmt eine dieser Operationen (E124, E258).
  - Einstellen setzt die offenen Tickets auf `wontfix`, obwohl `wontfix` am einzelnen Ticket nur der Mensch setzt (72). Tabelle und Ticket geben das Einstellen ausdrücklich jedem mit `control`; dabei bleibt es, denn jedes Ticket merkt seinen Status und `board.revive-feature` holt ihn zurück.
- 2026-12-26, gebaut (`e0fe42ca`):
  - Neu ist der Dienst `boardFeatures`. Änderungen an einem Feature warten je Feature in `serially` aufeinander; ohne die Warteschlange bekam im Test eines von vier gleichzeitigen Verknüpfungen einen Konflikt.
  - Scheitert das Anlegen, gehen `spec.md` und Ordner wieder weg (vorher blieb ein leerer Ordner stehen und das Fenster bot an, ihn zu ergänzen). Der Basisordner bleibt.
  - Einstellen und Wiederbeleben berühren mehrere Dateien. Jede ist ganz alt oder ganz neu; scheitert eine, bleibt `spec.md` und damit das Feature, wie es war (beim Wiederbeleben ist es schon aktiv), die Einzelheit nennt in `file.done`, wie viele Tickets schon geändert sind, und derselbe Aufruf macht weiter. Zurückgenommen werden diese Tickets nicht, das war schon so.
  - „Feature bearbeiten“ mit geänderter Marke schreibt `spec.md` jetzt zweimal: erst die Operation, dann die Marke über den vorhandenen Weg. Scheitert nur die Marke, sind Name und Beschreibung schon gespeichert; der Dialog zeigt den Fehler. Das endet mit 86.
  - `board.show` nennt je Feature `revision`; sonst käme ein Aufrufer ohne Strom (MCP) nicht an den Stand, den Bearbeiten und Zuordnen verlangen.
  - Ob ein Epic in der Konfiguration steht, prüft keine Operation, wie das Fenster; die Beschreibungen sagen es.
- Nicht geprüft: E2E, die laufende App, Windows und macOS. Rot blieben `git-panel-native` und `package-sources` (echtes Git, dieser Container hat 2.43). `quality:static` nennt weiter nur `useAgentSteeringStore.follow`, wie davor.
- 2026-12-26, unabhängige Prüfung, zwei Befunde behoben: `board.create-feature` mit `complete` nennt jetzt auch dann den Stand der `spec.md`, wenn sie schon da war (vorher `''`, und das nächste Bearbeiten scheiterte). Dem zweiten Kriterium fehlte der Beleg.
