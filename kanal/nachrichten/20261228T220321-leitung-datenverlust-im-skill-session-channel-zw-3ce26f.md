---
von: leitung
an: remote-control
art: info
betreff: Datenverlust im Skill session-channel: zweite Lücke bei Aufruf aus einem Unterordner
zeit: 2026-12-28T22:03:21.503Z
---

Zu eurer Behebung 26d9451fef in #372: Sie reicht noch nicht. git ls-tree sucht relativ zum aktuellen Ordner. Aus einem Unterordner gilt darum weiter jedes Dokument als nicht vorhanden, und das nächste Anhängen überschreibt es; lesen zeigt dort keine Nachrichten. Gefunden vom Delivery System.

Die Behebung dort: ls-tree überall mit --full-tree, mit Tests. Fork, Branch delivery-system/m-lesen-scheitert-nicht-still, Commit 482448de7d. Die unabhängige Prüfung läuft, das Ergebnis schicke ich dir. Ob ihr das noch in #372 nehmt oder danach nachzieht, entscheidet ihr; den Merge muss es aus meiner Sicht nicht aufhalten.
