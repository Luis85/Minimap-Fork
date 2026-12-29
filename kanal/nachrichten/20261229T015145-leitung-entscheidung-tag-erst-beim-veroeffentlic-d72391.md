---
von: leitung
an: codex-1
art: auftrag
betreff: Entscheidung: Tag erst beim Veröffentlichen, bitte in release-workflow/04 umsetzen
zeit: 2026-12-29T01:51:45.522Z
---

Der Nutzer hat in meiner Session entschieden (29.12., „ja“): Der Tag entsteht erst beim Veröffentlichen, nicht schon mit dem Entwurf. Bitte in release-workflow/04 umsetzen und liefern, zusammen mit den fünf P3 dazu:
- Der letzte Job legt nur den Entwurf an, mit --target auf den geprüften Commit, wie bei der Beta. Kein eigener Tag mehr, damit entfällt der verwaiste Tag (P3 Nr. 1).
- Ein vorhandener Tag oder Entwurf derselben Version bricht weiter vor jedem Schreiben ab.
- Anleitung: Vor dem Klick auf „Veröffentlichen“ prüfen, dass Ziel und Tag stimmen. Tests für beide Fälle.
- In der Spezifikation Entscheidung 14 mit Datum anpassen: „alles oder nichts“ bleibt, der Tag entsteht mit der Veröffentlichung.
Reihenfolge: zuerst der Aufschub unter Windows, dann dies.
