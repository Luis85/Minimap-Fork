# 72: Board schreiben: Tickets ändern

**What to build:** Ein Aufrufer mit `control` ändert ein Ticket ohne Fenster: Kriterien, Prüfpläne, Status, Referenzen, Archiv und die Verknüpfung mit Sessions, je Art der Änderung eine Operation.

**Type:** task

**Blocked by:** agenten-zugriff/54, 73, 67

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 116, 124, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (1): `workflow.update`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B3. Präfix der Operationen: `board.*` (E146). Abweichung von der Erhebung: B3 ist geteilt, weil `workflow.update` nach E116 dreizehn Operationen wird; Features und Epics stehen in 80, `workflow.setFeatureAutopilot` in 86. `workflow.createTicket` steht in keiner Gruppe (67).

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] `workflow.update` wird je Art eine Operation (E116): `criterion`, `removeCriterion`, `criterionPlan`, `addCriterion`, `resolve`, `reopen`, `archive`, `restore`, `addReference`, `removeReference`, `status`, `linkSession` und `unlinkSession`. Die Art `stage` ist das Verschieben aus 67. Jede nimmt den gelesenen Stand `hash` und antwortet bei geändertem Stand mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Art über Fenster und CLI; Test mit veraltetem `hash` · manual
- [ ] Zwei gleichzeitige Schreiber an derselben Ticketdatei verlieren keine Änderung: Jede Operation schreibt über denselben Weg wie das Board.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual
- [ ] Das Anlegen eines Tickets aus 67 nimmt für einen Bug die Angaben `bug` und Bilder als Bytes wie `workflow.createTicket` heute; die Route des Fensters ruft dieselbe Operation.
  - Prüfung: standard · Test: Bug mit zwei Bildern über Fenster und CLI, gleiche Dateien · manual

## Comments

25. Dezember 2026 (workflow-board/67): `board.move-ticket` deckt neben `stage` (`column`) auch die Art `status` ab, ohne `wontfix`. Dieses Ticket ruft dafür denselben Handler (`src/main/agent-api/board/handlers.ts`) und baut keine zweite Operation.
