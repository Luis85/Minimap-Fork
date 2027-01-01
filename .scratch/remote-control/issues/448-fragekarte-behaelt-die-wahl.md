# 448: Fragekarte am Handy behält die Wahl und bleibt frei bedienbar

Area: [remote-control](../spec.md)

**What to build:** Wer eine Frage eines Agenten am Handy beantwortet, verliert seine Wahl nicht beim Seitenwechsel, und nichts liegt über den Knöpfen der Karte, auch nicht im Querformat mit offener Tastatur.

**Blocked by:** 431

**Type:** task

**Status:** ready-for-agent

Fassung: 0.1.2 · Verwandt: 431 (Fragen am Handy), 433 (Entwurf wandert mit)

- [ ] Eine gewählte Möglichkeit steht nach einem Seitenwechsel noch da, solange die Frage dieselbe Fassung hat.
  - Prüfung: review · Test mit Wechsel zur Liste und zurück
- [ ] „Zum Ende“ verdeckt keinen Knopf der Karte.
  - Prüfung: review · Bild bei 390 und 320 px
- [ ] Im Querformat mit offener Tastatur bleiben Textfeld und Knöpfe der Karte erreichbar.
  - Prüfung: review · Probe am iPhone
- [ ] Es ist klar, dass das Nachrichtenfeld unter einer offenen Frage nicht die Frage beantwortet.
  - Prüfung: review · Bild und Probe am Handy

## Comments

- 30.12.2026, Umsetzung: Angelegt aus der Prüfung der Cloud zu `656efc34da` (Bedienung, „Als Ticket für 0.1.2“), auf Wunsch der Projektleitung als ein Ticket. Nicht für #372.
- 01.01.2027, Product Manager: Zum Bau frei, keine Entscheidung offen. Paket in `.scratch/releases/specs/arbeitspakete.md`.
