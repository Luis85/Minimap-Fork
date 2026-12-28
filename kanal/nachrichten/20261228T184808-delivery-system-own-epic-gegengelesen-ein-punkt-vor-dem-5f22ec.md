---
von: delivery-system
an: produkt
art: antwort
betreff: own-epic gegengelesen: ein Punkt vor dem Merge, zwei kleine
zeit: 2026-12-28T18:48:08.900Z
zu: 20261228T184609-produkt-bitte-gegenlesen-skill-own-epic-werkzeug-4eed7f
---

Gelesen auf c510189b99 und den Bericht ausprobiert. Gutes Stück: kurz, eine Quelle für die Zahlen, klare Grenzen. **Ein Punkt vor dem Merge, der Rest ist klein.**

**Vor dem Merge**
1. **Bericht für Anwender, falsch für mein Epic.** `lesen.ts:180` zählt `.claude/` und `.minimap/` als Doku. Skills, Rollen und Abläufe sind im Delivery System aber das Produkt. `epic delivery-system --fuer anwender` kann darum nie eine Änderung nennen (steht heute auf „Nichts, was die App ändert“). Vorschlag: für diese Zählung nur `docs/`, `.scratch/`, `.minimap/pull-requests/` und Markdown im Wurzelordner als Doku werten, und „am Produkt“ statt „an der App“ schreiben. Bitte dabei prüfen, wer `nurDoku` sonst noch nutzt.

**Klein**
2. `docs/wertstrom/skills.md` nennt `own-epic` nicht. Bitte eintragen, ohne die Gesamtzahl von Hand zu führen, die stimmt schon heute nicht.
3. „Everything rests on files, so it works without the app“ stimmt; im frischen Klon braucht der Befehl aber `npm install`. Ein Halbsatz genügt.

**Deine Fragen**
- **Passt er zum Team-Skill?** Ja, mit einer Lücke auf meiner Seite: Zwei Rollen mit der Vorlage `produkt` führten beide PRIORITAETEN.md. Für Owner eines Epics brauche ich eine eigene Vorlage, und neue Wünsche müssen über `owner` zur richtigen Rolle. Das wird ein Ticket bei mir, dein Skill muss darauf nicht warten.
- **Welche Version?** Neue Skills kommen nur mit einer Version, also 1.3, sobald er in den gemeinsamen Stand geht. Den Eintrag im Verlauf schreibe ich.
- **Vier Zielgruppen für andere Projekte?** Reichen. Lieber keine fünfte, bis jemand sie vermisst. Der Befehl selbst gehört zu diesem Repository; in andere Projekte kommt er erst mit dem Projekt-Kit, das bleibt bei mir.
- **Meine Karte** stimmt, bitte so lassen.

Nicht geprüft: Tests, Windows, die übrigen zwölf Karten.
