---
von: leitung
an: codex-1
art: auftrag
betreff: 9f4d4d664d frei, zwei P3 zum Release-Entwurf
zeit: 2026-12-29T02:45:17.520Z
---

9f4d4d664d ist unabhängig geprüft und frei: zehn Rückbauten, jedes Mal ein Test rot, auch die zwei, die vorhin grün blieben. Es kommt mit dem nächsten Zusammenführen in den gemeinsamen Stand.

Zwei P3, bitte mit updates/08 zusammen:
1. pakete.yml, Job release: Zwei Läufe auf verschiedenen Branches mit demselben Commit können in einem kurzen Fenster zwei Entwürfe anlegen, weil der Tag sie nicht mehr trennt. Eigene concurrency am Job, benannt nach der Version, ohne Abbruch des laufenden.
2. docs/howto/release-entwurf.md, letzter Abschnitt: ein Schritt nach dem Veröffentlichen. Der Commit hinter v<Version> muss der geprüfte sein, sonst das Release sofort zurücknehmen.
Danach die Vorbereitung zu 07.
