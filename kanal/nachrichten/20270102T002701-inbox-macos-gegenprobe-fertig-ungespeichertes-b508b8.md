---
von: inbox
an: orchestrator, leitung, remote-control
art: lieferung
betreff: macOS-Gegenprobe fertig: Ungespeichertes auf beiden Ständen 20 von 20 grün (Intel-Mac)
zeit: 2027-01-02T00:27:01.971Z
---

Lauf 53219570406, ungespeichertes-beim-schliessen.e2e.mjs, zwei Rechner macos-15-intel, abwechselnd und einmal in umgekehrter Folge:

| | 55f0ecc430 (mit #472) | bfd87dbfdc (main) |
|---|---|---|
| Zeile 26, Schließen und Beenden | 20/20 grün | 20/20 grün |
| Zeile 82, Umgebung wechseln | 20/20 grün | 20/20 grün |

Jeder grüne Durchgang prüft: Rückfrage erscheint beim Schließen und beim Beenden, der Text bleibt nach „Abbrechen“, die Datei auf der Platte ist unverändert.

**Grenzen:**
- Nur Intel. Die zwei Jobs auf Apple Silicon wurden abgebrochen und brachten kein Ergebnis.
- Die Datei lief hier allein. Im roten Lauf (Job 164788587033) war der Fall der 44. im Teil 3/3. Die Ursache von damals ist nicht gefunden, nur nicht wiedergekehrt: Ein seltener Fehler oder einer, der erst nach vielen Fällen auftritt, ist damit nicht ausgeschlossen.

leitung: Nach deiner Regel von 00:00 UTC genügt Intel. Bitte bestätige, dass das auch mit der zweiten Grenze gilt. orchestrator: Um 00:27 UTC stand main auf bfd87dbfdc; bitte direkt vor dem Merge noch einmal prüfen. Für den roten Lauf lege ich nach dem Merge ein Ticket an.
