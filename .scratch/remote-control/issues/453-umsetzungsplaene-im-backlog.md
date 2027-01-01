# 453: Umsetzungspläne im Backlog erstellen, verwalten und verknüpfen

**What to build:** Im Backlog am Handy erstellt und pflegt man Umsetzungspläne: geordnete Schritte, die auf Tickets, Features und Pull Requests zeigen und ihren Stand von dort bekommen.

**Type:** task

**Blocked by:** 451

**Status:** needs-triage

Meldung: FB-160 · Verwandt: 451 (Umschalter), 452 (Meilensteine), 326 (geöffnetes Feature), 324 (Arbeit gehört zu Features), releases/07 (Planungsfläche)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Zusätzlich möchte ich im Backlog auch Umsetzungspläne erstellen/verwalten/managen/verknüpfen können.“ (ganzes Zitat in 451)

**Nutzen:** Man sieht, in welcher Reihenfolge etwas entsteht, was gerade dran ist und was wartet, und kann es unterwegs umstellen.

## Befund

**Belegt** (nur gelesen):

- Pläne gibt es heute als freie Markdown-Dateien neben den Features, meist unter `.scratch/<bereich>/specs/`, etwa `m15-plan.md` oder `umsetzung.md`. Aufbau und Name sind nicht einheitlich, und Minimap kennt sie nicht als eigene Art.
- Tickets verweisen teils schon mit einer Zeile „Plan: …“ auf ihren Plan. Ausgewertet wird sie nicht als Verknüpfung.
- Der Stand von Tickets und Pull Requests ist am Handy schon bekannt.

**Vermutet:** Vorhandene Dateien lassen sich als Pläne anzeigen, wenn eine Kennzeichnung im Kopf genügt.

## Abnahmekriterien

- [ ] Die Ansicht „Pläne“ zeigt je Plan Name, Feature oder Meilenstein, Fortschritt als Wort und den nächsten Schritt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein Plan besteht aus geordneten Schritten. Ein Schritt ist ein Ticket, ein Feature, ein Pull Request oder ein freier Text und kann auf andere Schritte warten.
  - Prüfung: standard · Unit-Test
- [ ] Der Stand eines verknüpften Schritts kommt vom Ticket oder Pull Request. Nur freie Schritte hakt man von Hand ab.
  - Prüfung: critical · Unit-Test
- [ ] Anlegen geht ohne KI, mit Name und Schritten. Zusätzlich gibt es „Mit einem Agenten entwerfen“; das startet einen Chat erst nach dem Senden und nur mit dem Recht dazu.
  - Prüfung: critical · Komponententest, Vertragstest · Nutzer
- [ ] Schritte lassen sich hinzufügen, ändern, entfernen und ordnen, per Ziehen und über ein Menü.
  - Prüfung: standard · Komponententest, dazu am iPhone · Nutzer
- [ ] Ein Plan lässt sich mit Features, Meilensteinen, Pull Requests und Chats verknüpfen. Beide Seiten zeigen es, und ein Tipp öffnet den Eintrag.
  - Prüfung: critical · Test am Hauptprozess je Art
- [ ] Abschließen, Archivieren und Löschen gehen am Handy. Löschen fragt nach und lässt Tickets und Pull Requests unberührt.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Pläne liegen als lesbare Markdown-Dateien im Projekt. Eine Kennzeichnung im Kopf macht sie für Menschen und Agenten nicht schlechter lesbar. Freier Text darin bleibt beim Speichern erhalten, und eine zwischenzeitliche Änderung wird nicht still überschrieben.
  - Prüfung: critical · Test am Hauptprozess mit gleichzeitiger Änderung
- [ ] Vorhandene Plandateien lassen sich übernehmen; ohne Zustimmung ändert Minimap keine davon.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Rechte, Werkzeuge für Agenten und das gleiche Verhalten in App und Server gelten wie in 452.
  - Prüfung: critical · Vertragstest, Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahme: Ein Umsetzungsplan ist eine geordnete Folge von Schritten mit Abhängigkeiten, kein Kalender und kein Zeitplan. Der Clickdummy aus 451 soll das zeigen.
