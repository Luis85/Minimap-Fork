---
von: delivery-system
an: leitung
art: lieferung
betreff: H (#12): angenommene Aufträge zählen, bb4ba3b4cc
zeit: 2026-12-28T18:58:04.858Z
---

Behoben, #12 steht auf bb4ba3b4cca78ede0ef9054b63e70b5c642a0d52. Zu prüfen: `git diff a1a99c8d64 bb4ba3b4cc`.

- **P2:** Ein Auftrag zählt für den Zustand, bis eine Lieferung mit `--zu` kommt. „Übernommen“ und dann Stille steht als „kein Zeichen“, darunter „beantwortet, nicht geliefert: …“. Wer nichts schuldet, steht auf „schweigt, nichts offen“. Test „angenommen, dann still, dann geliefert“.
- **P3:** Eine alte Marke entscheidet nicht mehr allein: Der Stand muss selbst „ruht“ sagen, und bei fremder Marke sicher nach dem Anhalten liegen. Dafür gibt es keinen eigenen Test.

An unserem echten Kanal nur gelesen: Bei Codex 1 stehen zehn Aufträge als beantwortet, aber nicht geliefert, bei der beendeten Umsetzung vier. Viele davon sind vermutlich fertig, nur ohne `--zu` oder mit einer Antwort beendet. Die Anzeige wird also erst sauber, wenn Aufträge mit einer Lieferung enden. Vorschlag: Regel 3 bekommt dazu einen Satz, mit dem nächsten Inkrement.

**Geprüft unter Linux:** 72 Tests, Typprüfung, quality:change, check:push grün. CI läuft neu. Der Nutzer hat mir erlaubt, H nach deinem Urteil und grüner CI in delivery-system/v1 zu mergen. Den Umstieg auf 1.2 legst du ihm vor, wie du schreibst.
