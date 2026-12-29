---
stage: verify
---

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

- [x] Vor der Änderung stehen in den Comments gemessene Zeiten auf einem Stand mit 128: Antwortzeit der Liste kalt und warm, aufgeteilt in Datensätze, Branches und Tickets.
  - Prüfung: standard · Messung im Projekt mit mindestens 15 Worktrees · manual
- [x] Nach dem Neuladen der Seite steht der letzte bekannte Stand sofort da, mit seinem Alter; Neues ersetzt ihn, ohne die Leseposition zu verschieben.
  - Prüfung: standard · Komponententest · manual
- [x] Der am Gerät gemerkte Stand verschwindet, wenn das Gerät abgemeldet oder der Zugang entzogen wird.
  - Prüfung: critical · Unit-Test
- [x] Unveränderte Datensätze werden bei einer weiteren Abfrage nicht erneut gelesen und geparst; ein geänderter steht in der nächsten Antwort.
  - Prüfung: standard · Unit-Test, der die Lesezugriffe zählt
- [x] Fragen mehrere Stellen zugleich (Liste, Zahl am Reiter, Sessions), liest der Rechner nur einmal.
  - Prüfung: standard · Unit-Test
- [ ] Im selben Projekt antwortet der Rechner warm in unter 300 ms und kalt in unter 2 s, auch während ein Chat arbeitet. Sind die Werte nach der Messung nicht sinnvoll, stehen begründete neue in den Comments.
  - Prüfung: standard · Messung vorher und nachher · manual
- [x] Reiterwechsel, Filter und das Öffnen einer Zeile reagieren auch, während eine Abfrage läuft.
  - Prüfung: standard · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahmen: die Zielwerte für die Antwortzeit und dass der letzte Stand am Gerät gespeichert werden darf (Titel und Status, wie die Liste sie zeigt).
- 26.12.2026, Feedback: Vorschlag zur Reihenfolge: erst nach dem Neustart mit 128 messen. Ein Teil der Trägheit kann damit schon weg sein.
- 26.12.2026, Projektleitung: angenommen, nach 214. Zuerst messen, auf einem Stand mit 128.
- 26.12.2026, Umsetzung: **Gemessen vor der Änderung** (außerhalb der App mit ihrem Code und den echten Daten, nur gelesen; Projekt mit 17 Worktrees, 950 Datensatzdateien, davon 79 verschiedene; Stand mit 128):

  | Abschnitt | kalt | warm |
  | --- | --- | --- |
  | Datensätze aller Worktrees | 792 ms, 950 Dateien gelesen | 676 ms, 950 Dateien gelesen |
  | Branches aus Git | 434 ms | 13 ms |
  | Tickets (Texte aus Git, Summe paralleler Aufrufe) | 258 ms | gemerkt |
  | Liste ganz (Branches schon gemerkt) | 787 ms | 720 bis 765 ms |
  | Ein Pull Request aus Git (214) | 1408 ms | 1398 ms |

  Rund 85 % der Zeit für die Datensätze war das Parsen: derselbe Inhalt bis zu 17-mal, bei jeder Abfrage neu.
- 26.12.2026, Umsetzung: gebaut. Der Rechner liest nur Datensätze, deren Datei sich geändert hat, und parst gleichen Inhalt einmal (`record-memory.ts`). Wer zugleich fragt, wartet auf dasselbe Lesen; nach einer eigenen Änderung liest der Nächste neu. Das Handy merkt sich die letzte Liste im `localStorage`, zeigt sie nach dem Neuladen sofort mit gealterten Zeiten und löscht sie mit dem Zugang (`pulls-store.ts`). Die Leseposition hält `ScreenContent` für Liste und Pull Request.

  **Nachher**, gleiche Messung: Datensätze kalt 241 ms, warm 36 ms ohne einen Lesezugriff auf Datensätze; Liste ganz 350 ms beim ersten Mal, dann 109 bis 114 ms; ein Pull Request aus Git 231 bis 235 ms. Branches unverändert (437 / 14 ms).

  Noch offen: dieselbe Messung in der laufenden App, während ein Chat arbeitet, nach dem nächsten Neustart; Öffnen am iPhone.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Antwortzeit in der laufenden App, während ein Chat arbeitet, und das Öffnen am iPhone.
