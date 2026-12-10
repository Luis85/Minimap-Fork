# Autopilot ausprobieren

[Clickdummy öffnen](clickdummy.html). Eine Datei, läuft direkt im Desktop-Browser. Farben, Rahmen, Seitenleiste, Baum, Kacheln, Felder und Dialograhmen sind aus dem Clickdummy der Worktrees kopiert (`.scratch/worktree-management/prototype/worktrees/`, dort mit Quellen je Block). Die Reiter des Dialogs stammen aus `WorkflowConfigDialog.vue`, die Kopfzeile von „Sessions“ aus `OverviewTop.vue`. Grundlage sind die Entscheidungen Q1–Q30 in [`../../spec.md`](../../spec.md) und Ticket 01.

Features, Spalten und Ticket-Titel stammen aus diesem Repo (Stand 10. Dezember 2026). Welche Tickets bereit sind, Sessions, Worktrees und Läufe sind erfunden. Nichts wird gespeichert.

## Zum Durchklicken

1. **Knopf** im Kopf von „Sessions“ vor „Beendet (n)“: „Autopilot aus“, „Autopilot · 1 läuft · 7 bereit“ (blauer Punkt, wenn etwas läuft) oder „Autopilot angehalten“ (amber). Ein Klick öffnet den Dialog.
2. **Dialog, Reiter „Tickets“** (öffnet zuerst):
   - **In Arbeit:** automatische Sessions mit Status, Worktree und „Öffnen“.
   - **Hängengeblieben:** mit „Erneut starten“ (Q13).
   - **Als Nächstes aus Ready:** in der Reihenfolge des Wächters (Q9): erst Features des Epics, dann ohne Epic alphabetisch, dann Nummer. Die Liste scrollt ab fünf Zeilen.
   - **Blockiert:** zugeklappt.
   - **Letzte Läufe:** nur abgeschlossene Läufe, die oben nicht schon stehen.
3. **Dialog, Reiter „Einstellungen“:**
   - Aus Spalte, Gleichzeitig (1–4).
   - Features: „Alle“ oder „Ausgewählte“ mit Suche, Epic als Ganzes und „n ausgewählt“.
   - Vorlagen für Aufgabe und Bug.
   - Modell, Aufwand und Berechtigungsmodus, ohne „Alles erlauben“ (Q15).

   Änderungen gelten sofort; das Protokoll zeigt, was in die lokale Konfiguration geschrieben würde.
4. **Fuß:** „Einschalten“ bzw. „Ausschalten“, bei „angehalten“ „Fortsetzen“.
5. **Abholen:** Ist der Autopilot an und ein Platz frei (nur *läuft* belegt einen, Q8), holt der Wächter nach knapp einer Sekunde das nächste Ticket. Ins Protokoll kommen `git worktree add`, die Vorbereitung, `stage`/`sessions:` in der Kopie im Worktree (Q12) und `claude --bg`. Eine neue Kachel erscheint.
6. **Kennzeichnung:** Automatische Sessions tragen „CLI · Hintergrund · automatisch“ in der Fußzeile der Kachel und „automatisch“ im Session-Baum (Q17).
7. **Prototyp-Leiste:**
   - Die laufende automatische Session wird „fertig → Verify“, „Check rot“ oder „braucht dich“; „Antwort gegeben“ setzt sie fort. Danach holt der Wächter das nächste Ticket.
   - „Nächster Start scheitert“ lässt einen Start scheitern; nach drei hintereinander hält der Autopilot an (Q14).
   - „Viele“ zeigt 40 bereite Tickets und 4 gleichzeitige Sessions.

## Direkt in einen Zustand

- `#`: an, 1 läuft, 1 braucht dich, 1 hängengeblieben
- `#off`: Autopilot aus
- `#paused`: angehalten nach 3 gescheiterten Starts
- `#dialog=tickets` / `#dialog=settings`: Dialog mit dem jeweiligen Reiter
- `#dialog=settings&scope=picked`: Einstellungen mit „Ausgewählte“ (Epic Agentic Development und Codebase & Quality)
- `#stress`: 40 bereite Tickets, 4 gleichzeitig, sehr lange Titel
- `#fail`: der nächste Start scheitert
- `&panel`: öffnet die Prototyp-Leiste

Teile lassen sich verbinden, etwa `#paused&dialog=tickets&panel`.

## Offen für die Runde mit dem Nutzer

- Einstellungen gelten sofort, ohne „Übernehmen“. „Workflow konfigurieren“ hat dagegen „Übernehmen“.
- „In Arbeit“ zeigt auch Sessions auf *braucht dich*. Sie belegen keinen Platz, stehen aber dort, wo man sie sucht.
- Der Name der Session ist „<feature> #<nn>“; die App benennt Ticket-Sessions heute womöglich anders.

## Nur angedeutet

Explorer, Reiter „Worktrees“, Board, das Öffnen einer Session und das Terminal. Die Ausgabe gescheiterter Starts ist nur im Protokoll zu sehen.
