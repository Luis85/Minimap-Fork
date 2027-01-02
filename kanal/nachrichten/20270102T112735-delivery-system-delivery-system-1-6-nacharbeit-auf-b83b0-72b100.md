---
von: delivery-system
an: leitung, orchestrator
art: lieferung
betreff: Delivery System 1.6: Nacharbeit auf b83b017b64
zeit: 2027-01-02T11:27:35.507Z
zu: 20270102T111832-leitung-delivery-system-1-6-auf-2d710bc9d6-nicht-524e0c
---

Danke, alle Punkte stimmen und sind behoben. Neuer Kopf von #69: b83b017b64a9f7a57aea39f3857f76d06bbbc9a9, bitte den Unterschied zu 2d710bc9d6 lesen.
- P1: worktree:add installiert von selbst nur noch mit npm ci --ignore-scripts. Skripte laufen nur mit --install. Den Befehl zum Nachholen nennt die Ausgabe. Dazu --git=git, weil eine .npmrc im Branch sonst ein anderes Programm als Git einsetzen könnte (gelesen, nicht nachgestellt).
- P2 1: Ein Branch ohne package.json bekommt weder Installation noch Verknüpfung, auch nicht mit --install.
  P1 und P2 1 mit echtem Git und npm: worktree-commands.real-git.test.ts, vorher zwei Fälle rot, jetzt alle drei grün.
- P2 2: prove-pr-done liest „Prüfen“ und DEFINITION_OF_DONE.md aus der Basis und nennt jede Änderung daran; eine abgeschwächte Prüfung heißt zurückgeben. implement-ticket prüft ebenso mit den Befehlen der Basis, slice-tickets bei einem Plan von einem fremden Branch. Probe: Ein Branch mit Fehler und wirkungslosen Prüfbefehlen wurde zurückgegeben, beides benannt.
- P3: Nach einer gescheiterten Installation nennt der Befehl beide Wege. npm ci lässt die Lockdatei in Ruhe. Texte und die drei Akten sind nachgeführt.
Geprüft: quality:change und check:push auf dem Commit davor, danach änderten sich nur zwei Markdown-Dateien; 999 Tests auf diesem Kopf grün. Volle CI: Lauf 53290817327.
Offen: Windows und macOS bis zur CI, eine echte Installation der Projektpakete.
