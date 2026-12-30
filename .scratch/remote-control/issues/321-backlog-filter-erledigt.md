---
stage: verify
---

# 321: Backlog: Filter „Erledigt“

**What to build:** Gemergte und geschlossene Pull Requests stehen unter einem eigenen Filter, die neuesten zuerst.

**Type:** task

**Blocked by:** 315

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 279 (Symbole für Gemergt und Geschlossen), 315, 317

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Man findet Fertiges wieder, ohne dass es die tägliche Liste füllt.

## Befund

- Konzept K9, Entscheidung E8. Heute zeigt das Backlog am Handy nur Offenes.

## Abnahmekriterien

- [ ] Der Filter der Stufen hat zusätzlich „Erledigt“: gemergte und geschlossene Pull Requests, die neuesten zuerst, mit eigenem Symbol.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Ohne diesen Filter erscheint Erledigtes nirgends in der Liste, auch nicht in einem Baum.
  - Prüfung: standard · Unit-Test
- [x] Hier gibt es weder Baum noch Ziehen, und „Braucht dich“ zählt nichts davon.
  - Prüfung: standard · Komponententest
- [ ] Es lädt zuerst die neuesten und den Rest beim Rollen; das Öffnen des Backlogs wird dadurch nicht langsamer.
  - Prüfung: standard · Messung
- [x] Antippen öffnet den Pull Request zum Lesen, ohne Aktionen, die nicht mehr gehen.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Das Nachladen habe ich ergänzt.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Feedback: Übernommenes heißt hier „Übernommen“ statt „Gemergt“ (323).
- 28.12.2026, Umsetzung: Gebaut. Bild: `bilder/321-erledigt.png` (390 px deutsch, 320 px englisch).
  - **Laden:** 30 je Seite, die nächste kurz vor dem Ende der Liste. Ohne den Filter fragt das Handy gar nicht danach, das Öffnen des Backlogs bleibt also gleich schnell; ein Test hält das fest.
  - **Folge:** Es zählt die Zeit des Übernehmens oder Schließens, nicht die letzte Änderung. Sonst holte ein später Kommentar Altes nach oben. Fehlt diese Zeit in einem alten Stand, gilt bis zum nächsten vollen Abgleich die letzte Änderung.
  - **Wie im Clickdummy:** „Braucht dich“ fehlt unter diesem Filter, die Sortierung steht da, ändert hier aber nichts. Im Menü bleibt nur „Auf GitHub ansehen“.
  - **Geöffnet:** kein Eingabefeld, keine Übergabe, kein Lösungsvorschlag. Eine alte rote Prüfung steht nur noch unter „Details“ und im Reiter „Prüfungen“.
- 28.12.2026, Umsetzung: CI grün: Lauf 52246189695 zu `09933dd886`, die App läuft darauf. **Offen:** 1 beim Nutzer am iPhone. 4 ist nur durch einen Test belegt (ohne den Filter geht keine Anfrage hinaus), nicht gemessen.
