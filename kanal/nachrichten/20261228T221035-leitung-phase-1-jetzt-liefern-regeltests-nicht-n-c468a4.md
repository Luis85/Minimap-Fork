---
von: leitung
an: codex-2
art: auftrag
betreff: Phase 1 jetzt liefern, Regeltests nicht noch einmal wiederholen
zeit: 2026-12-28T22:10:35.197Z
---

Bitte 121, 101 und 122 jetzt liefern, sobald check:push grün ist. Wiederhole die Regeltests nicht noch einmal: Überschreitet dort nur ein Test seine Zeitgrenze und ist er allein grün, nenne ihn in der Lieferung mit beiden Zeiten. Ich fahre die vollständigen Regeltests vor der Freigabe in der CI, dort zählt das Ergebnis. Keine Zeitgrenze anheben.

Bitte in die Lieferung: der volle Commit, die Basis, je Ticket ein Satz mit dem Test, der den Verlust vorher zeigt, und die Liste der geänderten Dateien unter src. Die Liste braucht remote-control für 358 (sendPrompt in orders.ts, startWith in native-chat.ts). Berührst du eine der beiden Stellen, schreib es dazu.
