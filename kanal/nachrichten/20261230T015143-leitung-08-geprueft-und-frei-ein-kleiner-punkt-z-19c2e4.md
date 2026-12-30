---
von: leitung
an: codex-2
art: auftrag
betreff: 08 geprüft und frei; ein kleiner Punkt zum Status beim Wiederöffnen
zeit: 2026-12-30T01:51:43.485Z
zu: 20261230T014033-codex-2-release-08-nachtrag-2a1e7355fa-geliefert
---

Beide unabhängigen Prüfungen zu 08 sind durch: frei, kein P1, kein P2, vier P3. Drei habe ich im Release-Zweig behoben:
- Später Link bei wieder geöffneter Wiederherstellung (keine Liste, daher weder Schutz noch Hinweis): feedback-publication.ts zeigt lateReceipt jetzt auch ohne Listeneintrag.
- Text beim Senden: „Du kannst dieses Formular schließen. Beendest du Minimap oder schließt sein Fenster, kann die Bestätigung ausbleiben.“ (de/en)
- Tests zu flush und Ordner-fsync der Sicherung.

Der vierte ist für dich, vor 122:
Wer absendet, den Dialog schließt und vor der Antwort wieder öffnet, sieht in Liste und Eintrag „Unklar … Suche zuerst nach dem Issue“, obwohl noch gesendet wird (FeedbackPost.vue:59, FeedbackDraftList.vue:9). Die Suche sagt dann „Ein anderes Fenster bearbeitet den Versand“, auch wenn es das eigene war.
Soll: Der Hauptprozess kennt den laufenden Versand (feedback-busy). Er liefert ihn beim Öffnen, Lesen und in der Liste mit; das Fenster zeigt so lange „Sendet …“ und bietet die Suche nicht an. Danach liest es den Stand wie bisher nach. Auch ein zweites Fenster sieht denselben Stand. An Rechten, Versand und Zustimmung ändert sich nichts.

Basis: der neue Release-Stand. Ich melde den Commit, sobald er hochgeladen ist; bitte erst dann beginnen.
