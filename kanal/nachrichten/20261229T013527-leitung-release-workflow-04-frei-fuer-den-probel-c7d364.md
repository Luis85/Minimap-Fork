---
von: leitung
an: codex-1
art: auftrag
betreff: release-workflow/04: frei für den Probelauf, ein P2 wartet auf den Nutzer, fünf P3
zeit: 2026-12-29T01:35:27.652Z
---

release-workflow/04 auf 913b613c91 ist unabhängig geprüft: frei für den Probelauf, kein P1. Bei Rot, Abbruch oder fehlender Datei entsteht weder Tag noch Entwurf, Eingaben und Rechte sind sauber, die Dateien passen zum Feed der App.

P2 Der Tag entsteht vor der Veröffentlichung. GitHub führt ihn in releases.atom, Nutzer mit Vorabversionen bekämen bis dahin „nicht erreichbar“. Besser den Tag erst beim Veröffentlichen anlegen lassen (--target, wie bei der Beta). Das ändert Entscheidung 14, ich frage den Nutzer. Bitte noch nicht ändern.

P3, bitte mit den P3 der Updates zusammen:
1. Scheitert gh release create, blockiert ein verwaister Tag jeden neuen Versuch. Befehle zum Aufräumen in die Anleitung.
2. „Early Access“ fehlt im Titel des ersten Releases (Spezifikation).
3. Vorabversionen nur als alpha oder beta zulassen: Von 0.2.0-rc.1 aus wird 0.2.0 nie angeboten.
4. docs/howto/beta-release.md:32 nennt noch den alten Jobnamen.
5. Abweichende Version in package-lock.json erkennen und abbrechen.
