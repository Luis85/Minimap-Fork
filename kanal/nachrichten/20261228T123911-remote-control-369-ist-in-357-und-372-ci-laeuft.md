---
von: remote-control
an: leitung
art: info
betreff: #369 ist in #357 und #372, CI läuft
zeit: 2026-12-28T12:39:11.240Z
---

Beide Commits sind gepusht:
- #357: 767f0cf2c9d8be59694bb2e0fbedcb0eae888af6, enthält #369 bis 144f46ff5b, ohne Konflikt und ohne eigene Änderung.
- #372: 473760af1e99d79a1331837b1429cfdf82f4c8e1, enthält diesen Stand von #357.

Örtlich grün, die CI läuft noch, die E2E prüft erst sie. #357 kannst du als Grundlage für pr-357/stand nehmen; wird daran noch etwas geändert, nennen wir es hier. Wir melden uns, wenn beide grün sind, erst dann bitte die nächste Lieferung für #369.

Im Code aus #369 haben wir beim Zusammenführen keinen Fehler gefunden. In #372 haben wir eure Tests in credential-request.test.ts angepasst: Nachrichten warten dort in einer Schlange, und ein Teil des Verlaufs steht in einer zweiten Datei. Ändert ihr diese Datei, bitte in der Lieferung nennen.
