---
stage: verify
---

# 279: Backlog: Status als farbiges Symbol vor dem Titel, Stufe als farbiges Badge

**What to build:** Jede Zeile eines Pull Requests im Backlog beginnt mit dem PR-Symbol in der Farbe seines Status, wie auf GitHub. Seine Stufe steht als farbiges Badge darunter.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-087 · Verwandt: 12, 48, 135, 266

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Mir gefällt auf github gut, dass der status eines PRs nur mit icon und Farbe dargestellt wird. Ich möchte das auch so, PR symbol vor titel, gefärbt nach status. Dann möchte ich die stage des jeweiligen PRs farblich und in einem badge haben“

**Nutzen:** Beim Überfliegen der Liste sieht man Status und Stufe, ohne die graue Zeile unter dem Titel zu lesen.

## Befund

- `PullRow.vue` zeigt unter dem Titel alles als grauen Text hintereinander: Nummer, Alter, Tickets, Stufe, „Entwurf“ oder „Offen“, CI, Blocker. Farbe und Zeichen hat nur die CI (`stateWords` in `pull-words.ts`).
- `RowButton.vue` kann schon ein Symbol vor dem Titel zeigen, aber nur in Grau.
- Die Stufe fehlt heute in manchen Zeilen, wenn die Gruppe sie schon andeutet (`told` in `PullRow.vue`).
- Das Backlog zeigt offene Pull Requests, Entwürfe und solche, die nur auf dem Rechner liegen. Gemergte und geschlossene Pull Requests stehen nicht darin.
- Die Labels der Stufen auf GitHub sind fünf Abstufungen von Violett (`.minimap/pr-labels.json`). Nebeneinander sind sie schwer zu unterscheiden, und Violett heißt auf GitHub „gemergt“. Das Workflow-Board hat eigene, ruhigere Töne (`--stage-…` in `styles/tokens.css`).

## Vorschlag

| Status | Symbol | Farbe |
| --- | --- | --- |
| Offen | Pull Request | Grün |
| Entwurf | Pull Request, Entwurf | Grau |
| Nur auf dem Rechner | eigenes Symbol | Grau |
| Gemergt | Merge | Violett |
| Geschlossen | Pull Request, geschlossen | Rot |

Für die Stufen je ein Ton des Workflow-Boards, der weder dem Grün noch dem Rot oder Violett der Symbole gleicht. „Idee“, „Design“, „Refinement“, „Entwicklung“ und „Review“ bleiben als Wort im Badge.

## Abnahmekriterien

- [x] Vor jedem Titel eines Pull Requests im Backlog steht das Symbol seines Status in seiner Farbe. Das Wort „Offen“ oder „Entwurf“ entfällt in der Zeile.
  - Prüfung: standard · Komponententest je Status · Nutzer
- [x] Die Status unterscheiden sich auch in der Form des Symbols, nicht nur in der Farbe. Vorleser hören den Status als Wort.
  - Prüfung: standard · Komponententest · manual
- [x] Jede Zeile mit bekannter Stufe zeigt sie als farbiges Badge mit Wort, in jeder Gruppe und Sortierung. Ohne Stufe steht kein leeres Badge da.
  - Prüfung: standard · Komponententest je Stufe und Gruppe · Nutzer
- [ ] Alle fünf Stufen sind nebeneinander zu unterscheiden, und keine sieht aus wie ein Status, eine CI-Angabe oder „Braucht dich“. Bilder aller Stufen und Status liegen dem Nutzer vor dem Merge vor.
  - Prüfung: review · Bilder bei 390 px · Nutzer
- [ ] Text im Badge hat mindestens 4,5 zu 1 Kontrast, Symbole mindestens 3 zu 1, in jedem Farbschema der Handyseite.
  - Prüfung: standard · Messung · manual
- [x] Nummer und Alter bleiben lesbar. Was sonst in der Zeile steht, regelt 315: Titel in einer Zeile, CI und Blocker nur als Besonderheit in der dritten.
  - Prüfung: standard · Test im Browser bei 390 und 320 px · manual
- [x] Der Kopf eines geöffneten Pull Requests zeigt Status und Stufe mit demselben Symbol und demselben Badge. Der volle Titel ist dort zu lesen; bei langen Titeln darf der Kopf höher werden (320).
  - Prüfung: standard · Komponententest, Bild · Nutzer
- [x] Symbole, Farben und Stufen sind an einer Stelle festgelegt; Gemergt und Geschlossen gehören dazu, damit andere Ansichten sie übernehmen können.
  - Prüfung: review · Durchsicht

## Comments

- 27.12.2026, Feedback: Annahmen: Gemeint ist das Backlog der Handyseite samt Kopf eines geöffneten Pull Requests, nicht die Liste am Rechner. CI und Blocker behalten ihre Wörter; „nur mit Icon und Farbe“ gilt für den Status. Branches ohne Pull Request bleiben, wie sie sind.
- 27.12.2026, Projektleitung: Freigegeben, nach 274, 275 und 278, vor 272. Die Töne des Workflow-Boards gelten. Die Umsetzung legt die Bilder je unter 300 KB ab und nennt sie in `umsetzung.md`; ich zeige sie dem Nutzer.
- 27.12.2026, Feedback: **Nach der Freigabe geändert:** Der Nutzer hat das Backlog-Konzept bestätigt. CI und Blocker stehen nicht mehr in jeder Zeile, und der Kopf darf höher werden. Vor dem Bau bitte erneut freigeben, am besten mit 315 und 280 in einem Push. Alle offenen Pull Requests sind laut Konzept gerade Entwürfe, ihr Symbol ist also vorerst überall grau.
- 27.12.2026, Projektleitung: Die Änderung nach dem Backlog-Konzept ist freigegeben. Gebaut mit 280 und 315 in einem Push.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Umsetzung: **Gebaut mit 279, 280 und 315, noch nicht gepusht** (`halt/372-279`), kommt nach 312. Bilder: `bilder/279-alle.png` (alle Stufen, offen, Entwurf, nur auf dem Rechner), `279-320-de.png`, `279-offen-320-de.png`. Kontrast im Browser gemessen: Badges 6,3 bis 7,3 zu 1, Symbole mindestens 8,3 zu 1; Violett und Rot (gemergt, geschlossen) kommen in der Liste noch nicht vor und sind nicht gemessen.
  - Die Stufe Review hat wie im Clickdummy ein helles Blau. Das Workflow-Board hatte dafür keinen Ton: Moosgrün läge zu nah am Grün für „Offen“, Violett heißt „gemergt“. Der neue Ton gilt nur für dieses Badge.
  - Lässt sich eine Akte nicht lesen und hat sie keine Nummer, steht ein Fragezeichen mit dem Wort „Unbekannt“ für Vorleser da.
- 27.12.2026, Feedback: Das erweiterte Konzept (FB-118) ändert an Symbol und Badge nichts. Neu sind nur die Wörter, auch für Vorleser: „Arbeit“ statt „Pull Request“, „Übernommen“ statt „Gemergt“. Das regelt 323.
- 28.12.2026, Umsetzung: Gepusht mit `aeea5bf88c`, `Entwurf grün` im Lauf 52185262537, die App läuft darauf. Offen: Bilder beim Nutzer, und der Kontrast für „gemergt“ und „geschlossen“ ist nicht gemessen, weil die Liste sie noch nicht zeigt.
