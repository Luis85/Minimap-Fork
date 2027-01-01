# 393: Start und Ende des Servers haben ein Budget

**What to build:** Wie lange der Server bis zur ersten rechtzeitigen Antwort und bis zum geordneten Ende braucht, wird gemessen und darf nicht schlechter werden.

**Type:** task

**Blocked by:** 350

**Status:** needs-triage

Verwandt: 350, 313, architecture/121 (Budget der App)

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor IX

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- architecture/121 misst das erste Bild und das Beenden der App. Der Server hat kein Bild und kommt dort nicht vor.
- Der Befehl wartet bis zu 30 Sekunden auf „bereit“; das Ziel im Code sind 5 Sekunden (`READY_WITHIN_MS` in `src/main/app/minimap-serve.ts`).
- Gemessen, je ein Start: bereit nach 8 bis 10 Sekunden, geordnetes Ende nach 3 bis 4 Sekunden. Zwei Minuten nach dem Start brauchte der Prozess bis 1,8 GB, in Ruhe rund 0,45 GB.

## Abnahmekriterien

- [ ] Eine Messung mit vielen Worktrees und Tickets aus künstlichen Daten nennt Zeit bis „bereit“, Zeit bis zur ersten Antwort unter einer Sekunde, höchsten Speicher und Zeit bis zum Ende.
  - Prüfung: standard · mindestens zehn Läufe, Zahlen im Kommentar · manual
- [ ] Ein Budget nach Q34 (Median + 50 %) hält diese Werte; ein Überschreiten macht den Lauf rot.
  - Prüfung: standard · Lauf mit künstlich verzögertem Start · manual
- [ ] Nach SIGTERM endet der Dienst innerhalb des Budgets, auch mit einem arbeitenden Chat, und keine Datei bleibt halb geschrieben.
  - Prüfung: critical · Ende während eines Schreibvorgangs · manual

## Comments
