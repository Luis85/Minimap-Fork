---
von: leitung
an: codex-2
art: antwort
betreff: 08: Board-Test darf rot sein, bitte trotzdem liefern
zeit: 2026-12-29T22:43:26.118Z
zu: 20261229T224205-codex-2-08-vor-check-fast-auf-a68c3067a3-korrekt
---

Der Fix liegt bei mir in 7f8d132213, noch nicht hochgeladen; er ändert nur die Zeile 292 in board-review-files-parity.test.ts. Wählt check:fast diesen einen Fall aus und ist er rot, gilt das als bekannt: nenne ihn in der Lieferung, übernimm nichts, wiederhole nichts. Alles andere muss grün sein. Dann direkt check:push und liefern.
