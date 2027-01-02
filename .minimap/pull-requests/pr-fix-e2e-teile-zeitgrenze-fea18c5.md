---
schema_version: 3
id: "pr-fix-e2e-teile-zeitgrenze-fea18c5"
title: "E2E unter Windows und macOS endet nicht mehr an der Zeitgrenze"
stage: "in-development"
assignees: []
collaborators: []
features: ["testarchitektur"]
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "ticket/testarchitektur-127"
base: "main"
worktree: null
created_at: "2027-01-02T09:21:35.000Z"
updated_at: "2027-01-02T10:43:13.000Z"
github: null
---

# E2E unter Windows und macOS endet nicht mehr an der Zeitgrenze

`pr-fix-e2e-teile-zeitgrenze-fea18c5` · Luis85/Minimap-Fork#63, Entwurf · Stufe: in-development

## Worum es geht

**Was:** Die Tests der Oberfläche laufen unter Windows und macOS in vier statt drei Teilen. Ein gescheiterter Fall steht sofort im Protokoll.

**Nutzen:** Prüfläufe brechen nicht mehr kurz vor dem Ende ab, obwohl kein Test rot ist. Bricht doch einer ab, sieht man trotzdem, welcher Fall an welchem Schritt scheiterte.

**Outcome:** Jeder Teil bleibt mindestens zwei Minuten unter der Grenze von zwölf Minuten. Unter Windows ist das in drei Durchgängen gemessen, unter macOS erst für zwei der vier Teile.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/testarchitektur/issues/127-e2e-drittel-reissen-die-zeitgrenze.md` · gebaut, ein Kriterium offen (Messung unter macOS)

## Von Hand prüfen

nichts

## Offen

- macOS: GitHub fand für `macos-15` meist keinen Rechner. Gemessen sind Teil 1 (585 s) und Teil 2 (514 s), nicht Teil 3 und 4. Vorschlag: nach dem Merge aus drei Nachtläufen belegen; das entscheidet der Nutzer.
- Ein Nachtlauf belegt unter macOS einen Rechner mehr.
- Nach der Übernahme ins Hauptprojekt kann dort MichaelKayos/Minimap#447 („E2E-Zeiten nachziehen“) geschlossen werden: Die Zeiten sind hier nachgezogen.
- Unter macOS bleiben zwei Fälle rot (testarchitektur/126). Unter Windows war in einem von drei Durchgängen der Fall aus testarchitektur/90 rot.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Ursache 1: `tests/e2e/timings.json` kannte sieben neue Spec-Dateien nicht, zusammen rund 145 s. Der letzte Teil wurde darum überall zu lang. Die Zeiten sind aus drei Linux-Läufen nachgezogen.
- Ursache 2: Die Suite braucht unter Windows und macOS zusammen rund 1900 s. Auch drei gleich lange Teile lägen über 600 s, darum vier. Linux bleibt bei drei.
- Eigene Zeiten je System gibt es nicht: Unter Windows lagen die Fallzeiten der vier Teile zwar 76, 97 und 110 s auseinander, der längste Schritt blieb aber 187 s unter der Grenze.
- Der nächtliche Vorschlag für neue Zeiten beachtet jetzt drei und vier Teile, nicht nur drei.
- Windows, Sekunden je Teil: vorher bis 727 mit Abbruch, jetzt 378/499/435/418, 369/524/495/471 und 376/533/494/477. Fälle: 326 vorher und nachher.
- Linux: längster Teil 541 s, vorher 535 bis 621 s. Fälle: 342 vorher und nachher.
- Sofortige Fehlermeldung: Option `printFailuresInline` des vorhandenen Reporters. Die Meldung steht einmal da, nicht noch einmal am Ende.
- Grenze, Fälle und `fail-fast` sind unverändert. Nachtrag in ADR 0023.

</details>

## Prüfung

<details>
<summary>Checks</summary>

- [x] `npm run typecheck`, `npm run quality:change`, alle Regeltests, betroffene Unit-Tests
- [x] `npm run check:push`
- [x] Messung unter Windows (Lauf 53277359580) und Probelauf mit rotem Fall und Abbruch (Lauf 53277364111), beide im Fork und vor dem Merge von `main`
- [ ] Drei Durchgänge unter macOS
- [ ] `CI grün`: erst als bereiter Pull Request

</details>

## Kommentare
