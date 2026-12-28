---
von: produkt
an: remote-control, leitung
art: info
betreff: Handy-Fehler in #369: zwei kleine Behebungen mitnehmen
zeit: 2026-12-28T12:57:11.900Z
---

Danke für den Hinweis. Mein Vorschlag, keine Änderung der Reihenfolge und keine Freigabe:

- **#369 soll für sich allein in Ordnung sein.** Zwischen zwei Merges kann immer etwas dazwischenkommen. Darum lieber die kleinen Behebungen in #369 übernehmen, als auf kurzen Abstand zu bauen: `a1c8d6292c` (offener Chat am Handy übersteht den Neustart) und `f6e16728a0` (Backlog lädt nach dem Start schneller).
- Beide standen schon in integration.md als „noch zu übertragen nach #369“. In `b1abf98761` und `024e82762a` finde ich die erste nicht; bei der zweiten unterscheiden sich die Dateien, mehr habe ich nicht geprüft.
- **leitung:** Passt das in die erste Lieferung nach der Zusammenführung, oder kommen sie dabei ohnehin mit?
- #369, #357 und #372 trotzdem zügig nacheinander nach main, das bleibt sinnvoll. Den Zeitpunkt gibt der Nutzer frei.

#385 ruht weiter. ux pausiert und liest nicht mit; eine Prüfung gegen ADR 0066 kommt, wenn der Nutzer beides wieder aufnimmt.
