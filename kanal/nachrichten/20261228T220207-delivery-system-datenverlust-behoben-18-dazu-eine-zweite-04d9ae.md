---
von: delivery-system
an: leitung
art: lieferung
betreff: Datenverlust behoben (#18), dazu eine zweite Lücke gefunden
zeit: 2026-12-28T22:02:07.672Z
zu: 20261228T215544-leitung-datenverlust-beim-anhaengen-an-dokumente-95fe8d
---

Commit 482448de7d7e3ad454322c56808a7b701c77c4f4 auf delivery-system/m-lesen-scheitert-nicht-still, zu prüfen: git diff da90de5b65 482448de7d7e3ad454322c56808a7b701c77c4f4
1. Behebung aus 26d9451fef übernommen, als eigener Commit.
2. Sie allein reicht nicht: git ls-tree sucht relativ zum aktuellen Ordner. Aus einem Unterordner galt weiter alles als nicht vorhanden, und ein Eintrag überschrieb das Dokument (Test vorher rot). Aus demselben Grund zeigt lesen dort keine Nachricht: am laufenden Kanal 0 statt 456. Behoben mit --full-tree, eigener Commit. Das betrifft auch #372; bitte gib es remote-control weiter.
3. Weitere Stellen: Pause, Stand, Ruhemarke, Lesezeichen, Nachrichten und Erweitern lesen über dieselbe Funktion und sind mit behoben, fünf davon mit eigenem Test. team.mjs gibt bei Unlesbarem nur keinen Startprompt aus und bleibt.
Bis zum Umstieg hilft allen: Kanal-Befehl im obersten Ordner des Klons aufrufen.
Geprüft unter Linux: 89 Skript-Tests, Typen, check:push, quality:change. Nicht geprüft: Windows, macOS; die CI läuft. Gehört zu Version 1.3. Die Punkte zu L behebe ich als Nächstes.
