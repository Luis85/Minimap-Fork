---
stage: build
---

# 50: M15 · Parallele Änderungen verlustfrei sichern

**What to build:** Einträge, Revision, Herkunft, Historie und Konflikte gemeinsam sichern.

**Type:** task

**Blocked by:** 49

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Zwei Fenster ergänzen verschiedene Einträge auf derselben Basis. Beide bleiben nach Neustart mit Urheber, Zeitpunkt und Quellsession erhalten.
- [ ] Widerspruch sowie Löschen gegen Bearbeiten sichern beide Fassungen. Ein offener Nutzerentwurf bleibt bei fremder Änderung und verzögertem Speichern erhalten.
- [ ] Doppelte Vorgangs-ID mit gleichem Inhalt wirkt einmal, abweichender Inhalt wird abgewiesen. Fehler nach dem Schreiben führt zum Abgleich ohne doppelte Revision.
- [ ] Absturz, Speicherfehler und Fensterschluss mit ungesichertem Text prüfen. Letzte bestätigte Fassung bleibt lesbar, Entwurf wird gesichert oder ausdrücklich verworfen.

## Comments

Welle 1 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D04, D13, D23](../specs/m15-entscheidungen.md) · Dachkriterien 39.29, 39.32, 39.34

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 2 (dc2b8e553 bis b59b52afa), Prüfung am Ende. Echtes Fenster schließen und Beenden nur per E2E belegt. Entwürfe eines zweiten Fensters bleiben gespeichert, angeboten wird bisher nur der jüngste (Anschluss in 53).
