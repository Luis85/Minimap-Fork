---
title: "Lokale Checks"
description: "Eigene Prüfungen als kleine YAML-Dateien, die Minimap bei Pull Requests von selbst auf dem eigenen Rechner ausführt und deren Laufzeit es misst."
epic: "pruefen-und-abnehmen"
---

# Lokale Checks

Ein Projekt beschreibt seine Prüfungen in `.minimap/checks/`. Minimap führt sie bei Ereignissen eines Pull Requests auf dem Rechner des Nutzers aus, zeigt das Ergebnis bei den Checks und misst, wie lange jeder dauert. Ausgeführt wird mit der vorhandenen Workflow Runtime.

**Stand am 29. Dezember 2026.** Wunsch und Entscheidungen vom Nutzer, V1 bis V8 hat er am selben Tag angenommen.

## Wunsch des Nutzers (2026-12-29)

„Ich möchte bei den Checks eines PRs auch eine lokale pipeline anbieten. Der user soll in der lage sein eigene skripte als deterministische probe/verification auf seiner lokalen maschine laufen zu lassen. Dazu können in .minimap/checks scripts abgelegt werden die der check runner bei PR events triggern kann. Der User kann grundlegend für sein Projekt checks definieren und schreiben und als Check Definition zur lokalen Verifikation über node ausführen.“

## Entscheidungen des Nutzers (2026-12-29)

- **E1 Von selbst:** Checks laufen automatisch.
- **E2 Definition:** Eine Checkdefinition ist eine einfache YAML-Datei. Sie zeigt auf ein Skript oder auf weitere Checks.
- **E3 Gruppen:** Checks lassen sich verketten und gruppieren. Eine Gruppe ist selbst ein Check.
- **E4 Workflow Runtime:** Ein Workflow führt die Checkdefinitionen aus. Checks führen keine Sonderlocken ein.
- **E5 Metriken:** Checks sammeln Metriken. Die Laufzeit lässt sich zu jedem Check auswerten.
- **E6 Bedienbar durch Agenten:** Agenten können Workflows und Checks vollständig bedienen.
- **E7 Saubere Architektur:** Workflows sind architektonisch sauber gebaut und passen in die [Zielarchitektur](../architecture/specs/zielarchitektur.md). Für Checks gilt dasselbe.

## Nachtrag des Nutzers (2026-12-30)

„wir müssen ausserdem sicherstellen, dass auf daten und prozess ebene ein check nur ein result returned. Checks sind assertions, das System muss die grundlegenden tools liefern um deterministische checks aber auch qualitative checks durchführen zu können. Qualitativ sind meist sichtprüfungen und werden durch einen Menschen ausgeführt. Checks können demnach auch manuell bestätigt werden und sind für Agents gesperrt.“

- **E8 Ein Ergebnis:** Ein Check ist eine Behauptung. Er liefert genau ein Ergebnis, bestanden oder durchgefallen, in den Daten und im Ablauf ([15](issues/15-ein-check-ein-ergebnis.md)).
- **E9 Zwei Arten:** Deterministische Checks führt ein Skript aus, qualitative ein Mensch, meist als Sichtprüfung. Eine Sichtprüfung bestätigt nur ein Mensch, Agenten sind dafür gesperrt ([16](issues/16-manuelle-checks.md)).

„ein check muss auch in der lage sein cli befehle auszuführen. Sprich anstatt der check file steht nur ein cli befehl zum ausführen.“

- **E10 Befehl statt Skript:** Ein Check kann statt eines Skripts einen Befehl für die Kommandozeile nennen, etwa `command: npm run lint` ([17](issues/17-befehl-statt-skript.md)).

## Nachtrag des Nutzers: Checks am Pull Request (2026-12-30)

„Der User und der Agent müssen in der Lage sein, dedizierte Checks am gewählten PR hinzufügen zu können. Agents können die wesentlichen Tests mit einer src files verknüpfen. Checks können kategorisiert und gelabelt werden. Checks können auch als remote markiert werden um ihr vorhandensein zu bestätigen, die Ausführung aber wo anders passiert. Zum Beispiel Tests die nur im CI laufen. Die in den settings denfinierten checks sind in jedem PR vorhanden und können dort nicht editiert werden. Nur am PR erstellte Checks können modifiziert werden im aktiven PR“

- **E11 Checks am Pull Request:** Mensch und Agent legen an einem gewählten Pull Request eigene Checks an ([20](issues/20-checks-am-pull-request.md), [21](issues/21-checks-am-pull-request-am-handy.md)).
- **E12 Projekt-Checks sind fest:** Die in den Einstellungen definierten Checks stehen in jedem Pull Request und lassen sich dort nicht ändern. Ändern lassen sich nur die am Pull Request angelegten, und nur, solange er offen ist ([20](issues/20-checks-am-pull-request.md)).
- **E13 Quelldateien:** Ein Check nennt die Quelldateien, für die er wesentlich ist. Agenten pflegen das ([18](issues/18-kategorie-labels-quelldateien.md), [22](issues/22-wesentliche-tests-zu-geaenderten-dateien.md)).
- **E14 Kategorie und Labels:** Checks lassen sich einordnen und danach filtern ([18](issues/18-kategorie-labels-quelldateien.md)).
- **E15 Remote:** Ein Check kann woanders laufen, etwa nur in der CI. Minimap führt ihn nicht aus, sondern zeigt, dass es ihn gibt ([19](issues/19-checks-die-woanders-laufen.md)).

### Vorschläge dazu, vom Nutzer angenommen (2026-12-30)

```yaml
title: E2E am Handy
remote: E2E (Linux) / Electron (1/3)
category: test
labels: [handy, langsam]
covers: [src/renderer/src/phone/**]
```

- **V9 Ablage im Branch:** Ein Check am Pull Request ist dieselbe YAML-Datei, neben dessen Akte unter `.minimap/pull-requests/<id>/checks/`. Er wandert mit dem Branch und steht im Review. Preis: Jede Änderung ist ein Commit, und der startet die CI neu. Alternative: nur auf diesem Rechner, ohne Commit, aber für niemanden sonst sichtbar.
- **V10 Remote zeigt das Ergebnis:** `remote` nennt den Namen des Checks bei GitHub oder Azure DevOps. Minimap übernimmt sein Ergebnis für den aktuellen Commit. Meldet die Plattform keinen Check dieses Namens, steht da „nicht gefunden“, nie „bestanden“.
- **V11 Quelldateien sind ein Hinweis:** Berührt der Pull Request die Dateien aus `covers`, steht der Check oben als „betrifft diese Änderung“. Übersprungen wird deshalb nichts.
- **V12 Pflicht lockert nur der Mensch:** Agenten dürfen Checks am Pull Request anlegen und ändern. Einen Pflicht-Check löschen oder zur Kür machen darf dort nur der Mensch, sonst räumt ein Agent sich den Weg zum Merge frei.

## Nachtrag des Nutzers: Check mit Dokument (2026-12-30)

„Ich brauche auch einen Check der eine Markdown file als referenz aufnimmt und der manuell bestätigt werden muss. Ich denke an Checklisten in Markdown die dann am PR referenziert und geöffnet werden können. Die Definition of Done ist ein solches Beispiel. Ich will das Dokument nur lesen und gegenchecken und am Ende akzeptieren“

- **E16 Dokument als Check:** Ein Check verweist auf ein Markdown-Dokument. Der Mensch öffnet es am Pull Request, liest es und akzeptiert es am Ende ([24](issues/24-check-mit-dokument.md)).

### Vorschläge dazu, vom Nutzer angenommen (2026-12-30)

```yaml
title: Definition of Done
document: DEFINITION_OF_DONE.md
required: true
```

- **V13 Eigenes Feld:** `document` steht anstelle von `run`, `command`, `confirm`, `checks` oder `remote`. Es gilt für Checks des Projekts und für solche an einem einzelnen Pull Request.
- **V14 Lesen und akzeptieren in einem Zug:** Freigeben und Starten entfallen, weil der Check nichts ausführt.
- **V15 Gilt je Commit:** Ein neuer Commit verlangt eine neue Entscheidung, wie bei der Sichtprüfung. Preis: Nach jedem Push ist das Dokument erneut zu akzeptieren.

## Nachtrag des Nutzers: leere Gruppen (2026-12-30)

„Ich möchte in der Konfiguration auch leere Gruppen anlegen können. Zum Beispiel die Gruppe Akzeptanzkriterien, dort werden dann im PR lifecycle immer wieder Akzeptanzkriterien ergänzt oder editiert“

- **E17 Offene Gruppen:** Eine Gruppe des Projekts darf leer sein. Ihre Checks kommen an jedem Pull Request dazu und lassen sich dort ändern ([25](issues/25-offene-gruppen.md)).

### Vorschläge dazu, vom Nutzer angenommen (2026-12-30)

```yaml
# .minimap/checks/akzeptanzkriterien.yaml, im Projekt
title: Akzeptanzkriterien
checks: []
required: true
```

```yaml
# .minimap/pull-requests/<id>/checks/umlaute.yaml, am Pull Request
title: Umlaute stimmen
confirm: Der Export öffnet sich mit richtigen Umlauten.
group: akzeptanzkriterien
```

- **V16 Beitritt am Check:** Ein eigener Check nennt mit `group` die Gruppe, zu der er gehört. So bleibt die Gruppe des Projekts unverändert (E12). Beitreten lässt sich nur einer Gruppe mit `checks: []`.
- **V17 Ergebnis der Gruppe:** Bestanden, wenn jeder ihrer Checks an diesem Pull Request bestanden ist. Jeder wird für sich freigegeben, gestartet und beurteilt; ein durchgefallener hält die übrigen nicht auf, anders als bei V3.
- **V18 Leer ist nicht bestanden:** Eine leere Gruppe heißt „Noch leer“. Ist sie Pflicht, sperrt sie den Merge.
- **V19 Agenten:** Sie dürfen Checks ergänzen und ändern. Eine Änderung verlangt ein neues Ergebnis. Aus einer Pflicht-Gruppe löschen oder herausnehmen darf nur der Mensch (wie V12).

## So sieht eine Definition aus

Der Dateiname ist der Name des Checks. Ein einzelner Check, `.minimap/checks/lint.yaml`:

```yaml
title: Lint
run: .minimap/checks/lint.mjs
timeout: 5m
```

Eine Gruppe, `.minimap/checks/vor-dem-merge.yaml`:

```yaml
title: Vor dem Merge
checks: [format, lint, tests]
on: [opened, commit-pushed, ready-for-review]
required: true
```

| Feld       | Bedeutung                                                 | Ohne Angabe                               |
| ---------- | --------------------------------------------------------- | ----------------------------------------- |
| `title`    | Name in der Oberfläche                                    | Dateiname                                 |
| `run`      | Skript (`.js`, `.cjs`, `.mjs`), Pfad ab dem Projektordner |                                           |
| `command`  | Befehl für die Kommandozeile, eine Zeile, statt eines Skripts |                                       |
| `checks`   | weitere Checks, der Reihe nach                            |                                           |
| `confirm`  | was ein Mensch ansehen und bestätigen soll                |                                           |
| `on`       | Ereignisse des Pull Requests, die ihn starten; am Handy je Projekt anders wählbar | startet nur von Hand oder in einer Gruppe, bis man am Handy Ereignisse wählt |
| `timeout`  | Zeitgrenze                                                | 60 Sekunden; nur bei `run` und `command`       |
| `required` | Pflicht vor dem Merge in Minimap                          | nein                                      |

Genau eines von `run`, `command`, `checks` und `confirm` steht in der Datei. Exit-Code 0 heißt bestanden, jeder andere durchgefallen; bei `confirm` entscheidet der Mensch.

## Vorschläge, vom Nutzer angenommen (2026-12-29)

- **V1 Übersetzen statt neuer Runner:** Minimap übersetzt jede Definition in einen Workflow. Aus `run` wird ein Schritt `script`, aus `command` ein Schritt `command`, aus `checks` werden Aufrufe von Workflows. Es gibt keine neue Schrittart und kein zweites Journal, und eigene Workflows können Checks aufrufen.
- **V2 Durchgefallen ist ein Ergebnis:** Der Lauf eines durchgefallenen Checks endet normal und trägt „durchgefallen“ als Ausgabe. Heute hält ein Skript mit Exit-Code ungleich 0 den Lauf mit ungewissem Ausgang an.
- **V3 Reihenfolge:** Eine Gruppe läuft der Reihe nach und endet beim ersten durchgefallenen Check. Die übrigen heißen „nicht gelaufen“. Parallel läuft zunächst nichts, das schont den Rechner.
- **V4 Pflicht sperrt:** Ein Pflicht-Check sperrt den Merge in Minimap, bis er für den aktuellen Commit bestanden ist. Das gilt heute schon für kritische Prüfungen aus Tickets. Auf GitHub sperrt er nichts.
- **V5 Freigabe je Inhalt:** Ein Check läuft von selbst, sobald der Nutzer ihn auf diesem Rechner freigegeben hat. Ändert sich die YAML-Datei oder ihr Skript, fragt Minimap erneut.
- **V6 Node des Nutzers:** Checks nutzen `node` aus dem PATH, wie jeder Skriptschritt. Fehlt es, steht das als Grund da. Bringt Minimap später Node mit ([agentenrechte/10](../agentenrechte/issues/10-optionale-werkzeuge.md)), gilt es auch hier.
- **V7 Ergebnis bleibt lokal:** Ein Status auf GitHub kommt frühestens danach. Er wäre für alle sichtbar, ließe sich aber nur auf einem Rechner nachvollziehen.

- **V8 Rechte bleiben beim Menschen:** „Vollständig bedienbar“ (E6) heißt alles außer Rechte erteilen, Geheimnisse ablegen, Auslöser einschalten, menschliche Freigabeschritte beantworten und Workflows als Skill in die Dateien der Agentenwerkzeuge schreiben. So ist es heute gebaut (workflow-board/87, 89, 91), nach der Regel A23 der Zielarchitektur. Ein Agent kann aber darum bitten, und der Nutzer entscheidet mit einem Klick.

## Einordnung in die Zielarchitektur

- **Checks sind eine Kern-Erweiterung** `checks` mit eigenem Vertrag, Operationen, Ereignissen und Ansichten. Sie lässt sich abschalten (A10).
- **Die Runtime kennt keine Checks.** Die Erweiterung liefert ihr übersetzte Definitionen über einen allgemeinen Beitrag, so wie heute `pull-requests` Vorlagen für Autopiloten beiträgt. Andere Erweiterungen können ihn ebenso nutzen.
- **API zuerst (L2, A2):** Jede Fähigkeit ist zuerst eine Operation des Katalogs. Fenster, CLI, MCP und Handy rufen dieselbe durch dasselbe Tor.
- **Keine Abkürzungen:** `pull-requests` liest Ergebnisse über eine Operation von `checks`, nicht aus dem Journal. Heute greift `src/main/pull-requests/checks.ts` direkt auf die Läufe zu.
- **Ohne Fenster:** Checks laufen auch unter `minimap serve` (A1).

## Was Agenten bedienen können

| Aufgabe                  | Workflows heute                                                           | Checks                                                                              |
| ------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Finden und lesen         | ja                                                                        | `checks.list`, `checks.inspect` ([04](issues/04-checks-als-workflow-ausfuehren.md)) |
| Anlegen, ändern, löschen | ja, auch veröffentlichen                                                  | `checks.source`, `checks.save`, `checks.remove` ([09](issues/09-checks-ueber-die-agenten-api.md))    |
| Starten und abbrechen    | ja, nach Freigabe                                                         | `checks.run`, `checks.cancel` ([04](issues/04-checks-als-workflow-ausfuehren.md))   |
| Lauf und Ergebnis lesen  | nur als Strom, über MCP nicht ([10](issues/10-laeufe-ueber-mcp-lesen.md)) | `checks.results` ([04](issues/04-checks-als-workflow-ausfuehren.md))                |
| Laufzeiten auswerten     | nein                                                                      | `checks.metrics` ([08](issues/08-laufzeiten-auswerten.md))                          |
| Um Freigabe bitten | `workflows.request-grant` ([11](issues/11-um-freigabe-bitten.md)) | Inbox, Workflows und Handy; erteilen bleibt beim Menschen |
| Rechte erteilen          | nur der Mensch                                                            | nur der Mensch                                                                      |

### Ansicht und Operation

Was die Ansichten für Checks anbieten, kann ein Agent über dieselbe oder eine gleichwertige Operation ([09](issues/09-checks-ueber-die-agenten-api.md)):

| In der Ansicht | Operation |
| --- | --- |
| Laufzeiten: Zeitraum, Check wählen, Verlauf | `checks.metrics` |
| Pull Request: Ergebnis, Commit, Dauer, Ausgabe | `checks.results` |
| Pull Request: Pflicht-Check und Fassung | `checks.inspect` |
| Workflows: Check als Workflow ansehen | `workflows.effect-plan`, `checks.source` |
| Workflows: starten, abbrechen, Lauf ansehen | `checks.run`, `checks.cancel`, `workflows.show-run` |
| Inbox: Bitte lesen | `workflows.list-grant-requests` (nur die eigenen) |

Ausnahmen nach V8, nur für den Menschen: freigeben oder ablehnen (`workflows.grant`, `workflows.decide-grant-request`), Freigabe entziehen (`workflows.revoke`), Geheimnisse speichern (`workflows.save-secret`), den Start bei Pull Requests einschalten (`workflows.activate`) und menschliche Freigabeschritte in einem Lauf. Um eine Freigabe bitten Agenten mit `workflows.request-grant`.

## Offene Architekturarbeit an den Workflows

Fenster und Agenten rufen Workflows bereits über Katalog und Tor (workflow-board/85 bis 91, gebaut, Abnahme offen). Es fehlen diese vorhandenen Tickets. Sie bleiben in ihren Bereichen und blockieren Checks nicht:

- [oberflaechen-architektur/50](../oberflaechen-architektur/issues/50-workflows-zieht-um.md): Die Oberfläche der Workflows wird eine eigene Erweiterung.
- [sessions/109](../sessions/issues/109-autopilot-und-workflows-starten-durch-das-tor.md): Workflows starten Sessions durch das Tor.
- [erweiterungen/81](../erweiterungen/issues/81-pull-requests-und-inbox-rufen-board-workflows-arbeitsstaende.md): Pull Requests und Inbox rufen Workflows über den Katalog.
- [geteilte-domaene/04](../geteilte-domaene/issues/04-domaene-ohne-vertrag.md): Die Domäne hängt nicht mehr am Vertrag. Wartet auf Triage.

[workflows/25](../workflows/issues/25-workflow-zugriff-ueber-mcp.md) und [workflows/54](../workflows/issues/54-agenten-api-bereich-workflows.md) stammen aus der Zeit vor diesem Umbau und sind vermutlich teilweise überholt. Vor dem Bau abgleichen.

## Was die Workflow Runtime schon kann

- Skripte mit Zeitgrenze und Abbruch ausführen, Workflows aufrufen, Kreise im Lauf erkennen.
- Bei `pull-requests.opened`, `commit-pushed` und `ready-for-review` starten. Forks lösen nichts aus ([workflows/71](../workflows/issues/71-pull-request-ereignisse.md)).
- Einen eigenen Worktree vom Stand des Pull Requests anlegen ([workflows/74](../workflows/issues/74-unbeaufsichtigter-agentenschritt.md)).
- Je Lauf und Schritt Zeitpunkte ins Journal schreiben. Daraus folgt die Laufzeit.
- Ergebnisse je Commit bei den Checks zeigen, bisher nur für Prüfungen aus Tickets ([native-pull-requests/11](../native-pull-requests/issues/11-checks.md)).

## Was ihr fehlt

Diese Lücken werden für alle Workflows geschlossen, nicht nur für Checks (E4).

- **Exit-Code:** Ein Skript mit Exit-Code ungleich 0 oder mit mehr als 64 KB Ausgabe gilt als „ungewiss“ (`src/main/workflows/services/local.ts`). → [02](issues/02-exit-code-als-ergebnis.md)
- **Neuer Commit:** Das Ereignis `pull-requests.commit-pushed` gibt es erst mit [PR #372](https://github.com/MichaelKayos/Minimap/pull/372). Bis dahin startet ein weiterer Commit nichts. → [05](issues/05-bei-pull-requests-starten.md)
- **Wachsendes Journal:** Alle Läufe liegen in einem Speicher, den jeder Prüfpunkt neu liest und schreibt. Eine Obergrenze war im Code nicht zu finden. Häufige Checks lassen ihn schnell wachsen. → [07](issues/07-laufzeiten-aufbewahren.md)

## Grenzen

- **Die Freigabe deckt nicht alles ab.** Sie gilt für YAML-Datei und Skript. Was das Skript aufruft, etwa `npm test`, kommt aus dem Branch und läuft mit allen Rechten des Benutzerkontos. Darum startet bei Forks nichts von selbst. Eine Abschottung ist Sache von [agentenrechte](../agentenrechte/spec.md).
- **Start von Hand teilt den Ordner.** Ein von einem Menschen oder Agenten gestarteter Check läuft neben offenen Sessions in demselben Ordner. Ändert sein Skript Dateien, kann es ihnen dazwischenkommen ([ADR 0024](../../docs/adr/0024-geteilter-ordner-informiert-statt-zu-blockieren.md#nachtrag-vom-29-dezember-2026-bewusst-gestartete-skripte)).
- **Minimap muss laufen.** Ist die App zu, wartet der Check.
- **Verzögerung:** Minimap liest GitHub in Abständen. Ein Check beginnt darum nicht sofort.
- **Frischer Worktree:** Dort fehlen zunächst die Abhängigkeiten. Sie kommen über die vorhandene Vorbereitung (`.minimap/worktree.json` oder die Lockdatei).

## Abgrenzung

- [workflows](../workflows/spec.md): die Runtime. 02 schneidet den Exit-Code aus [workflows/45](../workflows/issues/45-befehle-als-vollwertige-schritte.md) heraus.
- [entwicklungsmetriken](../entwicklungsmetriken/spec.md): Zahlen je Woche aus Git und GitHub. Hier geht es um die Laufzeit einzelner Checks auf diesem Rechner.
- [verified-delivery](../verified-delivery/spec.md): Prüfungen, die an einem Abnahmekriterium hängen. Hier gelten sie für das ganze Projekt.

## Reihenfolge

| Ticket                                             | Inhalt                                                         | Wartet auf     |
| -------------------------------------------------- | -------------------------------------------------------------- | -------------- |
| [12](issues/12-adr-checks-als-kern-erweiterung.md) | ADR: Checks als Kern-Erweiterung                               |                |
| [01](issues/01-checkdefinitionen-lesen.md)         | YAML lesen und prüfen                                          |                |
| [02](issues/02-exit-code-als-ergebnis.md)          | Exit-Code als Ergebnis eines Schritts                          |                |
| [10](issues/10-laeufe-ueber-mcp-lesen.md)          | Agenten lesen Läufe auch über MCP                              |                |
| [11](issues/11-um-freigabe-bitten.md)              | Agenten bitten um eine Freigabe                                |                |
| [03](issues/03-clickdummy.md)                      | Clickdummy                                                     |                |
| [04](issues/04-checks-als-workflow-ausfuehren.md)  | Checks und Gruppen ausführen, als Operationen und mit Freigabe | 01, 02, 12     |
| [05](issues/05-bei-pull-requests-starten.md)       | Von selbst bei Pull Requests                                   | 04             |
| [06](issues/06-ergebnis-beim-pull-request.md)      | Ergebnis und Pflicht beim Pull Request                         | 03, 04         |
| [07](issues/07-laufzeiten-aufbewahren.md)          | Laufzeiten aufbewahren, Journal begrenzen                      | 04             |
| [08](issues/08-laufzeiten-auswerten.md)            | Laufzeiten auswerten                                           | 03, 07         |
| [09](issues/09-checks-ueber-die-agenten-api.md)    | Ein Agent bedient Checks von Anfang bis Ende                   | 04, 08, 10, 11 |
| [13](issues/13-im-worktree-des-agenten-pruefen.md) | Checks prüfen den Worktree des Agenten                         | 09             |
| [14](issues/14-checks-in-den-einstellungen-am-handy.md) | Checks in den Einstellungen am Handy                           | 13, PR #372    |
| [15](issues/15-ein-check-ein-ergebnis.md) | Genau ein Ergebnis je Check | 04, 07 |
| [16](issues/16-manuelle-checks.md) | Sichtprüfungen, die nur ein Mensch bestätigt | 15 |
| [17](issues/17-befehl-statt-skript.md) | Ein Befehl statt eines Skripts | 15 |
| [18](issues/18-kategorie-labels-quelldateien.md) | Kategorie, Labels und Quelldateien | |
| [19](issues/19-checks-die-woanders-laufen.md) | Checks, die woanders laufen | 06 |
| [20](issues/20-checks-am-pull-request.md) | Eigene Checks an einem Pull Request | 06, 09 |
| [21](issues/21-checks-am-pull-request-am-handy.md) | Checks am Pull Request am Handy anlegen | 18, 19, 20 |
| [22](issues/22-wesentliche-tests-zu-geaenderten-dateien.md) | Wesentliche Tests zu geänderten Dateien | 18, 20 |
| [23](issues/23-pr-checks-am-handy-bedienen.md) | Eigene Checks am Handy freigeben, starten und beurteilen | 21 |
| [24](issues/24-check-mit-dokument.md) | Check mit einem Markdown-Dokument, das ein Mensch akzeptiert | 23 |
| [25](issues/25-offene-gruppen.md) | Leere Gruppen im Projekt, die jeder Pull Request füllt | 23 |

Nach 04 ist der erste nutzbare Stand erreicht: Mensch und Agent starten Checks von Hand. Nach 05 und 06 ist E1 erfüllt, nach 08 E5, nach 09 E6.
