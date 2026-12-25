## Worum es geht

**Was:** Der Rahmen der App (Titelzeile, Leisten, Felder, Tabs, Statusleiste) wird eine Hülle, die keinen Fachbereich mehr kennt. Sessions, Board, Explorer und die anderen Bereiche melden ihre Ansichten an, so wie es die Erweiterungen schon tun. Dieser Pull Request hält den Plan, die Tickets und den Bau; fertig sind die Vorarbeiten (Stufe 0) und der Entwurf der nächsten Stufe.

**Nutzen:** Heute ändert eine neue Ansicht in einem Feld und in der rechten Leiste neun Dateien des Rahmens und eine der Plugin-API, und viele Änderungen treffen sich in denselben Dateien. Danach entsteht sie, ohne den Rahmen anzufassen, und eine Erweiterung kann eine einzelne Ansicht ersetzen. Dieser Umbau ändert in der App bis jetzt fast nichts: Nach dem Schließen eines Dialogs landet die Tastatur öfter wieder dort, wo man war.

**Outcome:** Eine Probe-Erweiterung mit eigener Ansicht in Feld und rechter Leiste und einem eigenen Bereich ändert 0 Dateien des Rahmens und der Plugin-API (heute 10, gelesen, nicht versucht). Nach dem ersten Inkrement entscheidet der Nutzer an festen Schwellen, ob der Umbau weitergeht.

**Vorhaben:** neben der Roadmap

## Tickets

Die Tickets liegen unter `.scratch/oberflaechen-architektur/issues/`, Stufen und Reihenfolge im Plan `.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`.

| Stufe | Was | Stand |
| --- | --- | --- |
| 0 | Grenze des Rahmens messen und einfrieren: 03, 04, 07, 16 bis 20; dazu Dialoge, Ladehinweis und Ansage von Fehlern: 73 bis 75 | gebaut |
| Entwurf | Versuch mit dem Terminal, Entwurf je Art von Beitrag, ADR, Urteil: 12 bis 15 | erledigt |
| 1 | Register der Ansichten, Vertrag und schmale API des Rahmens: 21 bis 26 | als Nächstes |
| 3 | Felder und rechte Leiste aus dem Register: 34 bis 38 und 83; danach entscheidet der Nutzer „weiter oder parken“ (39) | offen |
| 2, 4 bis 7 | Seiten (27), linke Leiste, Statusleiste, Titelzeile, Umzug der Bereiche, leere Ausnahmeliste | offen, erst nach „weiter“ |
| Bibliothek | Eigener Plan für die Basis-Komponenten: 67 und 69 bis 71 | offen, der Rahmen wartet nicht darauf |

**Gebaut wird zusammen mit #369** (Umbau der Zielarchitektur) nach gemeinsamen Meilensteinen. Dieser Branch enthält dessen ersten Meilenstein; bis #369 in `main` ist, zeigt GitHub seine Änderungen hier mit. #369 geht zuerst nach `main`, dieser Pull Request danach.

## Von Hand prüfen

- Eine Datei aus dem Explorer in ein Feld, ein Terminal und auf eine Session ziehen (die Zugdaten sind umgezogen), unter macOS und Windows.
- Einen Dialog aus dem Board, aus einem Menü und aus der Seitenleiste mit Esc und mit dem Knopf schließen und weitertippen.
- Ein neues Whiteboard über das Plus der Seitenleiste anlegen und gleich Tasten benutzen.

## Offen

- **Als Nächstes:** Stufe 1 (21 bis 26). Bis dahin melden die Kernbereiche sich noch nicht an; der Rahmen importiert sie weiter, die Prüfung hält nur fest, dass es nicht mehr wird.
- **Fokus geht noch verloren:** nach einem Dialog aus einem Menü (77), nach „Prototyp erstellen …“ im Studio, nach dem ersten Release und beim Schließen eines Feldes mit ✕ (app-rahmen/144). Shells und Sessions: terminal/82 und terminal/83.
- **Tasten im Board:** Nach einem Dialog aus der Seitenleiste bleibt der Fokus dort; N und / wirken im Board erst, wenn es ihn wieder hat.
- **Kleine Texte veraltet:** ADR `0060` nennt die Entscheidungen 129 bis 131 noch nicht, Plan und Akte des Pull Requests sind an einzelnen Stellen älter als dieser Stand.
- **Gates (die Prüfpunkte des Plans):** Problem (G1) und Bedienung (G4) erfüllt; Ziel (G2), Anforderungen (G3) und Entwurf (G5) erfüllt mit Auflage. Einzelheiten im Plan, Abschnitt „Gates“.
- **Fehler, die schon in `main` stecken** und hier gleich geblieben sind, je mit Ticket. Drei verlieren Daten: native-pull-requests/27 (Skript verliert Felder einer Akte), 28 (Skript stuft eine neuere Akte zurück), 29 (App speichert eine beschädigte Akte und verliert Felder). Fünf weitere schwere: azure-devops/20, reliability/17, design-studio/41 und agent-inbox/66 (eine präparierte Datei hält Minimap für Sekunden an), agent-driven-interactions/82 (Quiz verliert Antworten).
- **Nicht geprüft:** macOS, Windows, das gebaute Paket. Das volle `CI grün` kommt erst am bereiten Pull Request.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Grenze des Rahmens als Prüfung: eine Regel in fallow (statische Prüfung) und Listen der heutigen Ausnahmen unter `scripts/quality/app-frame/`, die nur kürzer werden. 357 Importe in Bereiche; einer mehr als beim ersten Zählen kam mit #333 aus `main` und fällt mit Ticket 62.
- Liste der Dateien, die Stores des Rahmens importieren (498), für die Sperre ab Stufe 1.
- Reine Module des Rahmens liegen unter `src/renderer/src/frame/` (`drag-data.ts`, `content-queries.ts`, `split-view.ts`, `alt-alone.ts`); der Store `terminals` ist geteilt (`session-panes.ts`, `attach-turns.ts`).
- `ModalDialog` gibt den Fokus von sich aus zurück; Regeln für die Ansage von Fehlern und für Ladehinweise stehen in den Rezepten.
- Entwurf der nächsten Stufe: ADR `0060`, Ansichts-Vertrag im Plan, Abschnitt „Zielarchitektur“ in `docs/architecture.md`, Begriffe „Ansicht (Oberfläche)“ und „Region“ in `GLOSSARY.md`.
- Prüfberichte zu Plan und Entwurf unter `docs/review/`; Belege und Freigaben im Fork `Luis85/Minimap-Fork`, in dem gebaut wird.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Commit `bee4e796d27995f3b5687cf65bb4d0de10d498bd`, geprüft unter Linux im Fork `Luis85/Minimap-Fork`:

- [x] Unit-Tests: 39.509 grün, 78 übersprungen, keiner rot in `Entwurf grün` (Lauf 51856718776 im Fork)
- [x] E2E: 264 von 264 im selben Lauf
- [ ] `npm run check:fast -- 4881e884f`: auf der Cloud-Maschine 57 von 39.587 rot, 50 davon auch einzeln wiederholt (die Maschine hat Git 2.43, ein Root-Konto und kein `ssh-keygen`); dieselben Fälle sind in der CI grün
- [x] `npm run check:push -- --voll`: bestanden; `oxlint` wegen des Speichers allein gefahren
- [ ] `npm run quality:change`: auf diesem Commit nicht gelaufen; `quality:static` ist in `check:push -- --voll` grün
- [x] `npm run wertstrom:spur -- .scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`: 21 von 21 Anforderungen mit Ticket
- [ ] `Entwurf grün` in diesem Repository: nach dem Übertrag
- [ ] `CI grün`: erst am bereiten Pull Request
- [ ] Regeln aus `DEFINITION_OF_DONE.md`: erst am Ende des Umbaus

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-app-rahmen-als-huelle-6344940 -->
