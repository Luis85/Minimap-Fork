# 213: Das Backlog öffnet langsam und reagiert träge

**What to build:** Das Backlog zeigt beim Öffnen sofort den letzten bekannten Stand und bleibt bedienbar, während der Rechner im Hintergrund neu liest.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-016 · Verwandt: 128 (Last im Hauptprozess), 19, 32, 33, 214 (Einzelansicht)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 26, 28, 31

## Was passiert

Der Nutzer am 26.12.2026: „Das öffnen und der Umgang mit dem Backlog und den PRs ist sehr clunky. Die Seiten haben sehr hohe Ladezeiten, sind sehr unresponsiv“.

**Nutzen:** Wer unterwegs kurz nachsieht, bekommt eine Antwort statt eines Ladezeichens.

## Was passieren sollte

Die Liste steht sofort da, mit dem Alter ihres Stands. Neues kommt nach, ohne dass die Seite springt oder Eingaben warten.

## Schritte zum Nachstellen

1. Handyseite neu öffnen, während am Rechner mindestens ein Chat arbeitet und das Projekt viele Worktrees hat.
2. „Backlog“ antippen: Es steht ein Ladezeichen da, bis der Rechner geantwortet hat.

## Ursache

**Belegt** (Code gelesen, Rechner nur lesend beobachtet):

- Das Handy behält die Liste nur im Speicher der Seite (`use-pulls.ts`). Nach jedem Neuladen beginnt sie leer.
- Jedes Lesen der Liste liest und parst die Datensätze aus allen Worktrees neu (`scan` in `src/main/pull-requests/files.ts`), je Ordner Datei für Datei. Im Projekt des Nutzers sind das rund 950 Dateien in 17 Ordnern, meist Kopien derselben Datensätze. Was aus Commits kommt, merkt sich `pr-branches.ts` dagegen.
- Das Ergebnis gilt 5 Sekunden (`LIST_FRESH_MS`), die offene Liste fragt alle 15. Also liest jede Abfrage alles neu.
- Auf GitHub wartet die Liste nicht: Der Abgleich läuft daneben (`refresh` in `src/main/remote-control/pulls.ts`).
- Der Hauptprozess, der auch dem Handy antwortet, belegte am 26.12.2026 gegen 19 Uhr rund 1,6 GB und in kurzen Stichproben 8 bis 110 % eines Kerns. Die laufende App (`47454cfa7e`) enthält die Korrekturen aus 128 noch nicht.

**Vermutet:** Das ständige Neulesen und die Last aus 128 machen zusammen den größten Teil der Wartezeit aus. Antwortzeiten am Handy sind nicht gemessen; darum steht die Messung am Anfang.

## Abnahmekriterien

- [ ] Vor der Änderung stehen in den Comments gemessene Zeiten auf einem Stand mit 128: Antwortzeit der Liste kalt und warm, aufgeteilt in Datensätze, Branches und Tickets.
  - Prüfung: standard · Messung im Projekt mit mindestens 15 Worktrees · manual
- [ ] Nach dem Neuladen der Seite steht der letzte bekannte Stand sofort da, mit seinem Alter; Neues ersetzt ihn, ohne die Leseposition zu verschieben.
  - Prüfung: standard · Komponententest · manual
- [ ] Der am Gerät gemerkte Stand verschwindet, wenn das Gerät abgemeldet oder der Zugang entzogen wird.
  - Prüfung: critical · Unit-Test
- [ ] Unveränderte Datensätze werden bei einer weiteren Abfrage nicht erneut gelesen und geparst; ein geänderter steht in der nächsten Antwort.
  - Prüfung: standard · Unit-Test, der die Lesezugriffe zählt
- [ ] Fragen mehrere Stellen zugleich (Liste, Zahl am Reiter, Sessions), liest der Rechner nur einmal.
  - Prüfung: standard · Unit-Test
- [ ] Im selben Projekt antwortet der Rechner warm in unter 300 ms und kalt in unter 2 s, auch während ein Chat arbeitet. Sind die Werte nach der Messung nicht sinnvoll, stehen begründete neue in den Comments.
  - Prüfung: standard · Messung vorher und nachher · manual
- [ ] Reiterwechsel, Filter und das Öffnen einer Zeile reagieren auch, während eine Abfrage läuft.
  - Prüfung: standard · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahmen: die Zielwerte für die Antwortzeit und dass der letzte Stand am Gerät gespeichert werden darf (Titel und Status, wie die Liste sie zeigt).
- 26.12.2026, Feedback: Vorschlag zur Reihenfolge: erst nach dem Neustart mit 128 messen. Ein Teil der Trägheit kann damit schon weg sein.
- 26.12.2026, Projektleitung: angenommen, nach 214. Zuerst messen, auf einem Stand mit 128.
