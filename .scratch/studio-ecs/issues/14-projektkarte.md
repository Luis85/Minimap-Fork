# 14: Projektkarte mit Studio verbinden

**What to build:** Karte und Liste öffnen das Produktverhalten eines Features oder Tickets. Der Rückweg stellt Herkunft, Auswahl, Zoom, Scrollposition und Tastaturfokus wieder her.

**Type:** task

**Plan:** [Entscheidungen D1, D7, D14](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 09, 13, projektkarte/04, projektkarte/05

**Status:** ready-for-agent

## Umsetzungsschnitt

An Details und Listenansicht aus projektkarte/04 und /05 anschließen. Keine zweite Karte bauen. Die Navigation merkt Auswahl, Ansicht, Zoom und Scrollposition pro Fenster. Ohne Bezug kein automatisch erzeugter Entwurf. Bei 700 Pixeln dürfen Übersicht und Detailansicht die Auswahl nicht überdecken.

## Abnahmekriterien

- [ ] Aus Design-Studio und Ticket 19 ist dieselbe Funktion erreichbar. Ein Objekt mit zwei Platzierungen zählt nur einmal.
  - Prüfung: standard · Zurück stellt das vor dem Öffnen gewählte Element wieder her · studio
- [ ] Bei fehlendem Bezug gibt es eine benannte Lücke. Die Navigation schreibt weder Ticket noch Systemmodell.
  - Prüfung: standard · Ein leerer Bezug löst keinen Schreibaufruf aus · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Rundgang in Weit, Nah und Liste bei 1280, 1030 und 700 Pixeln · studio

## Comments

21.12.2026 · 97657302c verbindet die Karte über das optionale Frontmatter-Feld `studio` mit der Bibliothek. Der Wert `studio:assignTarget` steht am Feature Design Studio und an Ticket 19. Beide Wege, die benannte Lücke, Rückkehr und unveränderte Dateien sind in der Electron-Journey projektkarte.e2e.mjs geprüft.

21.12.2026 · Übergabe an den Autopilot. Wartet auf beide produktiven Ansichten aus #268.
