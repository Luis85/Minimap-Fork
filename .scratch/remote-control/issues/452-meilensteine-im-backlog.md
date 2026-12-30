# 452: Meilensteine im Backlog anlegen, verwalten und verknüpfen

**What to build:** Im Backlog am Handy legt man Meilensteine an, ändert und schließt sie und verknüpft sie mit der Arbeit, die dafür fertig sein muss.

**Type:** task

**Blocked by:** 451

**Status:** needs-triage

Meldung: FB-159 · Verwandt: 451 (Umschalter), 453 (Umsetzungspläne), 326 (geöffnetes Feature), 327 (Rangfolge), releases/04, 07, 08, 14 und 15 (Releases planen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte im Backlog auch Milestones anlegen/verwalten/managen/verknüpfen können.“ (ganzes Zitat in 451)

**Nutzen:** Man sieht unterwegs, was bis wann fertig sein soll und was dafür noch fehlt.

## Befund

**Belegt** (nur gelesen):

- Meilensteine gibt es in Minimap nicht.
- Sehr nah daran sind **Releases** am Rechner: Version, Name, Zieldatum, Status, Umfang aus Epics, Features und Tickets, dazu Fortschritt und Risiken. Jedes ist eine Markdown-Datei unter `.scratch/releases/plan/` (`.scratch/releases/spec.md`, `src/shared/releases`).
- Am Handy sind Releases nicht zu sehen. Lesen und Schreiben über die Werkzeuge für Agenten sind eigene Tickets (releases/14 und 15).

## Entscheidung

Der Nutzer am 30.12.2026: „Milestones sind etwas eigenes.“ Ein Meilenstein ist ein Ziel mit Datum und ohne Version, das zu einem Release gehören kann. Fortschritt, Umfang und Schreiben nutzen dieselben Bausteine wie Releases, damit nichts doppelt entsteht. Releases bekommen ihre eigene Ansicht (456).

## Abnahmekriterien

- [ ] Die Ansicht „Meilensteine“ zeigt je Meilenstein Name, Zieldatum, Fortschritt als Wort und was den Nutzer braucht. Überfälliges ist auch ohne Farbe erkennbar, Abgeschlossenes eingeklappt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Anlegen braucht nur einen Namen. Ziel, Datum und Verknüpfungen lassen sich gleich oder später ergänzen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ändern, Abschließen, Wieder öffnen und Löschen gehen am Handy. Löschen fragt nach und entfernt nie die verknüpfte Arbeit.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Verknüpfen lassen sich Epics, Features, Tickets, Pull Requests, Pläne und ein Release, vom Meilenstein aus und vom Eintrag aus. Beide Seiten zeigen die Verknüpfung.
  - Prüfung: critical · Test am Hauptprozess je Art · Nutzer
- [ ] Der Fortschritt kommt aus den verknüpften Einträgen und stimmt mit dem im Feature und im Release überein. Doppelt Verknüpftes zählt einmal.
  - Prüfung: critical · Unit-Test
- [ ] Ein geöffneter Meilenstein zeigt zuerst, was fehlt oder blockiert, dann das Erledigte. Ein Tipp öffnet den Eintrag, „Zurück“ führt an dieselbe Stelle.
  - Prüfung: standard · Komponententest
- [ ] Meilensteine liegen als lesbare Dateien im Projekt, wie Releases. Haben Rechner, Agent oder ein zweites Gerät inzwischen etwas geändert, wird nichts still überschrieben.
  - Prüfung: critical · Test am Hauptprozess mit gleichzeitiger Änderung
- [ ] Anlegen und Ändern vom Handy prüft der Rechner gegen die Rechte des Geräts. Reicht keines der vorhandenen Rechte, entscheidet der Nutzer über ein neues.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Agenten können Meilensteine über die Werkzeuge lesen und mit dem passenden Recht anlegen, ändern und verknüpfen.
  - Prüfung: standard · Vertragstest
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahme: Meilensteine leben in Minimap und werden nicht mit denen auf GitHub abgeglichen; das wäre ein eigenes Ticket.
- 30.12.2026, Feedback: Entscheidung des Nutzers eingetragen.
