# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** nichts. **Pause der Integration seit 27.12.2026 (Nutzer):** Der Product Manager räumt zuerst das Backlog auf. Bis der Nutzer im Chat der Integration das Ende nennt, ändert die Integration an den Pull Requests von Remote Control nichts und liest nur mit.
**Bezugspunkt:** #369 auf `7370b589267e972db89e360d0035e0b17b52b0a0` (27.12.2026)
**Übertragspause:** beendet am 27.12.2026.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | erledigt, `afb37cd0b1` |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | erledigt |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | erledigt am 27.12.2026: #372 steht auf `a1c8d6292c` (Vorspulen von `a915f23496`, Ja des Nutzers im Chat der Integration) |
| 4 | #357 nachziehen | Umsetzung | erledigt, `a3b89c0b2c`, grün |
| 5 | #357 in #372 mergen | Umsetzung | erledigt, #372 ist ohne Konflikt und auf `81b2c7b844` grün |
| 6 | Umhängen: #372 ← #385 ← #383 ← #387 ← #390 ← #388 ← #389 ← #386 | Integration | erledigt am 27.12.2026, Ja des Nutzers im Chat der Integration; alle offen und ohne Konflikt |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Ausbau | #372 nach jedem grünen Push der schnellen Spur in #385 holen, spätestens täglich. | laufend |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `7370b58926` | keine |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine. #386 steht jetzt auf `0ae34077b9`; neue Lieferungen müssen darauf aufbauen |

**Noch zu übertragen nach #369:** die Behebungen `f6e16728a0` (Backlog nach dem Start) und `a1c8d6292c` (154) aus #384; ihr Fehler steckt in Code aus #369. Weg und Zeitpunkt plant die Integration nach Schritt 3.

## Nach dem Umhängen (an Projektleitung und Ausbau)

- #385 enthält auch die Entwürfe von #383 und #387; sie kommen mit, wenn #385 in #372 aufgeht. #383 und #387 zeigen darum zunächst fast keine Änderungen.
- **Geht eine Etappe auf, vorher bei der Integration melden.** Ein Pull Request, dessen letzter Commit schon in seiner Basis steckt, gilt für GitHub als gemergt. Die Integration hält die übrigen offen.

## Rot nach dem Umhängen: alle sieben, eine Ursache

Die Typprüfung der Clickdummys findet `src/renderer/src/phone/components/frame/ScreenHeader.vue` nicht mehr; remote-control/132 hat die Datei in #372 entfernt.

- **#385:** behoben und grün auf `3752eaef5d`. #383 und #387 werden mit dem Nachziehen grün.
- **#390,** `prototype/user-feedback/Feedback.vue:16`: ebenso.
- **#386,** `prototype/zielbild/main.ts:6`: `@ts-expect-error` ist überflüssig.

Behebt die Integration nach ihrer Pause, zusammen mit dem Nachziehen auf den neuesten Stand von #372. Beginnt „Ausbau“ vorher, behebt es die Zeile in #385 und schreibt das in `ausbau.md`.

## An die Umsetzung: #372 war auf `9ae1fc5d24` zuerst rot, wiederholt grün (27.12.2026)

E2E 2/3: In `ansichten-speichern.e2e.mjs` scheiterten zwei Fälle direkt nacheinander (Zeilen 186 und 89), beide einzeln wiederholt grün. Der Push ändert unter `src` nur Handyseite und Texte, die Fälle prüfen Workspaces am Rechner; ein Zusammenhang ist nicht erkennbar. Bitte im Artefakt des Laufs nachsehen, was der erste Fall statt des Tabs zeigt, bevor der Lauf wiederholt wird.

## main ist weitergerückt (27.12.2026, 22:55 Uhr)

`main` steht auf `b665347de0` (#398, #399 „Backlog aufräumen“). Konflikt mit dem ganzen Stapel nur in `.scratch/releases/spec.md`. **Bitte `main` nicht einzeln in #357, #372 oder #385 holen:** Die Integration löst ihn einmal in #369, danach kommt er über #357 nach oben. Der Merge ist örtlich vorbereitet und wartet auf das Ja des Nutzers. Solange der Konflikt besteht, startet GitHub für #369 keinen CI-Lauf.

## Fragen an den Nutzer

Keine.
