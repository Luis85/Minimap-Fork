# 397: Klären, ob das Lesen des Boards aus dem Hauptthread gehört

**What to build:** Eine Messung und eine Entscheidung: Lohnt es, das Auflisten und Zerlegen der Tickets in einen eigenen Thread zu legen, nachdem die doppelten Lesungen weg sind?

**Type:** research

**Blocked by:** 350

**Status:** needs-triage

Verwandt: 313, 350, architecture/75 (Hauptprozess als dünne Schicht)

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor VIII

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- Anfragen vom Handy und das Lesen der Tickets aller Worktrees teilen sich einen Thread. Git, die Sessionliste und SQLite haben schon eigene (`git-thread.ts`, `session-thread.ts`, `sqlite/thread.ts`), das Board nicht.
- CPU-Profil über 68 Sekunden: `src/main/workflow/read.ts` 7,8 s eigene Zeit, der größte benannte Posten im Code der App; die Müllsammlung 12,0 s. Die Zeiten enthalten auch Warten.
- Weniger zu lesen ist billiger als woanders zu lesen. Darum erst nach 350. Ein Thread kostet eigenen Speicher und das Kopieren der Ergebnisse; der Rechner des Nutzers hat 7,7 GB und lagert schon aus.

## Abnahmekriterien

- [ ] Nach 350 ist neu gemessen, welchen Anteil das Board am Hauptthread noch hat, in Ruhe und mit arbeitendem Chat.
  - Prüfung: standard · CPU-Profil je Lage, Werte im Kommentar · manual
- [ ] Ein Versuch vergleicht Antwortzeit, CPU und Speicher mit und ohne eigenen Thread.
  - Prüfung: standard · gleiche Daten, mindestens fünf Läufe · manual
- [ ] Die Entscheidung steht mit Zahlen im Ticket. Fällt sie für den Thread, gibt es ein Folgeticket mit Kriterien.
  - Prüfung: standard · Entscheidung des Nutzers · manual

## Comments
