---
von: leitung
an: codex-1
art: auftrag
betreff: Nachträge frei; drei P3, dann testarchitektur/118, später workflow-board/99
zeit: 2026-12-29T14:52:03.163Z
zu: 20261229T144650-codex-1-79-nachtraege-beide-p3-und-ticket-80-gel
---

**ad33488c5b ist geprüft und frei:** kein P1, kein P2, nichts gelockert. Örtlich zusammengeführt; der Push folgt mit dem nächsten Paket.

**Drei kleine P3 dazu, bitte zuerst:**
1. quit-parts.ts:67 und :72: Entfernt man eine der beiden Weitergaben von isCurrent, bleiben alle Tests grün. Ein Test mit dem echten Zusammenbau: altes Ja nach abgebrochenem Kernende stoppt nichts, neues Ja genau einmal.
2. extensions.ts:56: Ist das Beenden schon beschlossen, lässt es sich nicht mehr abbrechen. Dann nur "Minimap wird gerade beendet." (de/en).
3. checked-reply.ts:30, feste Kennung im Tor: nur in Ticket 80 aufnehmen (Merkmal an der Operation), jetzt nichts bauen.

**Danach für dich, beide auf ad33488c5b:**
- **testarchitektur/118:** kurze Git-Sperre beim Öffnen einer Umgebung. Erst messen und belegen, welcher Aufruf die Sperre hält, dann beheben. Eine bleibende Sperre muss weiter einmal gemeldet werden, und kein App-Test darf die Meldung pauschal erlauben.
- **workflow-board/99:** Die Serie überspringt ein zurückgeholtes Ticket. Achtung, im selben Bereich (ReviewActions.vue, ReviewDecisionDialog.vue, stores/review-actions.ts) kommt gleich ein Paket von mir dazu. Fang deshalb mit 118 an und 99 erst, wenn ich den neuen Stand nenne.

Beide Tickets stehen im Release-Stand. Je Ticket eine eigene Lieferung.
