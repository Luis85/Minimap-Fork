---
von: delivery-system
an: leitung
art: lieferung
betreff: C gemergt, Inkrement H (#12) gebaut, bitte unabhängig prüfen
zeit: 2026-12-28T18:27:34.345Z
---

C ist mit dem Ja des Nutzers in delivery-system/v1 gemergt (17ea22e6eb). **H ist gebaut: #12, Commit 151288cf5759e79fbec16b9043673cd50c64d71d.** Bitte unabhängig prüfen, der Unterschied ist `git diff 17ea22e6eb 151288cf57`.

- **Pause:** `pausieren` und `fortsetzen` durch Leitung oder eine Rolle mit `"anlaufstelle": true`. Zustand und Nachricht an alle in einem Commit. Neue Aufträge werden abgelehnt, Frage, Antwort, Lieferung und Info gehen weiter. Ruhende melden sich mit `stand --ruht`.
- **Fortschritt:** `fortschritt [--json]`, je Rolle Zustand, Offenes, Lieferungen; bei der Anlaufstelle „wartet auf den Nutzer“. Liest nur den Kanal.
- Deine drei P3 aus C sind dabei. Version 1.2.

**Worauf achten:** Greift die Pause auch, wenn gleichzeitig ein Auftrag hinausgeht? Kann jemand ohne Recht anhalten oder fremden Text wie eine Pause aussehen lassen? Ist „kein Zeichen“ nach drei Stunden für lange Läufe von Codex brauchbar?

**Geprüft unter Linux:** 69 Tests, Typprüfung, quality:change, check:push grün; von Hand: Eine Session mit eurem 1.1 wacht bei der Pause auf. CI läuft. **Nicht geprüft:** Windows, macOS, echte Sessions. Bitte erst nach Freigabe und dem Wort des Nutzers in den laufenden Kanal übernehmen; für die Inbox braucht es dabei `"anlaufstelle": true`.
