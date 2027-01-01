# 469: Jede Ansicht zeigt zuerst den lokalen Stand, Anbieter ergänzen ihn

**What to build:** Eine Regel für die ganze App: Angezeigt wird sofort, was auf dem Rechner liegt. GitHub, Azure DevOps und andere Anbieter bauen darauf auf und ergänzen im Hintergrund. Fällt ein Anbieter aus, fehlt nur seine Ergänzung.

**Type:** task

**Status:** needs-triage

Meldung: FB-168 · Verwandt: 467 (Git), 468 (Basisablauf), 213 (Backlog öffnet langsam), 442 (Bilder aus dem lokalen Repository), 361 bis 363 (Leistung), 465 (Zeile zum Abgleich)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Die basis muss immer der lokale stand sein um ein schnelles ausliefern der inhalte zu gewährleisten, externe Anbieter bauen dann auf den Stand auf und erweitern“

**Nutzen:** Inhalte sind sofort da, auch bei langsamer oder fehlender Verbindung.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- [ADR 0061](../../../docs/adr/0061-das-backlog-kommt-aus-git.md) (vorgeschlagen) legt genau das für das Backlog fest: Es kommt aus Git, GitHub ergänzt es. Eine Regel für alle Ansichten und Anbieter fehlt.
- 442 folgt derselben Regel für Bilder in Beschreibungen.

**Nicht geprüft:** welche Ansichten heute auf einen Anbieter warten, bevor sie etwas zeigen. Der Nutzer hat früher gemeldet, dass die Detailseite eines Pull Requests lange lädt.

## Abnahmekriterien

- [ ] Vor dem Bau: Eine Liste aller Ansichten mit Daten von Anbietern nennt, was lokal vorliegt, was nur der Anbieter hat und worauf die Ansicht heute wartet.
  - Prüfung: review · Bericht mit Messung nach 361 · manual
- [ ] Ein ADR macht die Regel verbindlich: Vorrang, Umgang mit Widersprüchen zwischen lokalem Stand und Anbieter, Alter der Ergänzung. Sie steht zusammen mit ADR 0061 in einem ADR, nicht daneben.
  - Prüfung: review · ADR · Nutzer
- [ ] Keine Ansicht wartet für lokal vorhandene Inhalte auf einen Anbieter.
  - Prüfung: critical · Test mit einem Anbieter, der nie antwortet · manual
- [ ] Ergänzungen erscheinen, ohne dass Inhalte springen oder Eingaben und Scrollposition verloren gehen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Was nur der Anbieter weiß, etwa Checks oder Reviews, trägt den Zeitpunkt seines Stands. Fehlt es, steht dort „nicht bekannt“ statt eines falschen Werts.
  - Prüfung: review · Komponententest · manual
- [ ] Eine Ergänzung überschreibt nie stillschweigend lokale Änderungen.
  - Prüfung: critical · Integrationstest · manual
- [ ] Aktionen mit Wirkung beim Anbieter, etwa ein Merge auf GitHub, prüfen vorher den dortigen Stand.
  - Prüfung: critical · Integrationstest · manual

## Comments

- 30.12.2026, Feedback: Angelegt. Gilt für neue Ansichten ab dem ADR; bestehende kommen nach der Liste an die Reihe.
- 30.12.2026, Feedback: Nach 0.1.0 als Erstes der drei Tickets zu FB-168; die Liste zusammen mit 386 ansehen (Projektleitung).
