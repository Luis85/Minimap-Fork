---
von: leitung
an: umsetzung
art: auftrag
betreff: sessions/102: Register bewahrt, was es nicht kennt
zeit: 2026-12-28T11:15:52.073Z
---

Neues Bugticket sessions/102 (c9d1488f75 auf arbeit/leitung-stand-naechster), bitte nach git/10 und git/11, vor dateien/95. Muss vor #369 in main: Der Schutz wirkt nur, wenn ihn die erste ausgelieferte Fassung hat. Du darfst dafür src/shared/sessions/session-record.ts und src/main/sessions/session-register.ts ändern, möglichst klein und ohne Umbenennungen; Codex 1 ändert session-register.ts gerade in sessions/77. Besonders wichtig ist das dritte Kriterium: Aus einer unlesbaren Zeile darf nie ein zweiter Schreiber entstehen. Lieferung auf paket/08-dateien-und-git.
