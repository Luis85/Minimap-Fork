# 82: Board schreiben: Belege, Prüfablauf, Prüfnotizen und Rücknahme

**What to build:** Ein Aufrufer mit `control` schreibt, was zur Prüfung eines Tickets gehört: Belege, Prüfablauf, Prüfnotizen, den Auftrag zum Beginn, Entscheidungen zu Änderungen außerhalb des Auftrags, ein Bug-Ticket aus der Prüfung und die Rücknahme einer schnellen Abnahme. Die Abnahme selbst gehört nicht dazu.

**Type:** task

**Blocked by:** agenten-zugriff/54, 81, 75

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 124, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (7): `workflow.undoQuick`, `workflow.reportBug`, `workflow.changePointEvidence`, `workflow.chooseExtra`, `workflow.saveRunbook`, `workflow.changeReviewNotes`, `workflow.beginAssignment`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B5. Präfix der Operationen: `board.*` (E146).

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] `workflow.undoQuick` nimmt das Token aus 75 von jedem Aufrufer mit `control` und antwortet nach der Frist oder mit unbekanntem Token mit `expired`.
  - Prüfung: critical · Test: Abnahme im Fenster, Rücknahme über die CLI innerhalb der Frist und danach · manual
- [ ] Den Autor einer Prüfnotiz (`workflow.changeReviewNotes`) setzt die Operation aus dem Aufrufer, nie aus einem Argument; für das Fenster bleibt er `human`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Keine Operation der Gruppe nimmt ein Ticket ab oder gibt es zurück: `workflow.decide`, `workflow.quickAccept` und `workflow.adoptReview` stehen in 86 (E124).
  - Prüfung: review · Liste der Operationen im Diff · manual

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt: Alle sieben Einträge sind schreibend mit `control`, Antwortform Ergebnis, und brauchen kein Fenster. Die Kennungen stehen im Nachtrag „Umzug der Gruppe B5 ohne Abnahme“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflow.changeReviewNotes` hat zehn Arten, `workflow.changePointEvidence` drei; nach E116 wird je Art eine Operation daraus.
  - Eine Prüfnotiz speichert keinen Autor. Der „Autor“ ist heute das Argument `actor` von `src/main/workflow/review-notes.ts`: Ein Agent darf Notizen nur beginnen und als behoben melden, alles andere ist dem Menschen vorbehalten. Diese Regel bleibt. Darum tragen die acht übrigen Arten `callers: 'human'`, und der Dienst setzt den Autor zusätzlich selbst aus dem Aufrufer.
  - Ein Token der Rücknahme galt nur für den Aufrufer, der abnahm; das fünfte Kriterium verlangt jeden mit `control`.
