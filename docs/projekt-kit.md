# Das Projekt-Kit: ein Projekt ohne Minimap abfragen

Wer ein Projekt klont, das mit Minimap geführt wird, kann Board, Tickets, Blocker und Pull Requests auch ohne Minimap abfragen: mit einer Datei, `.minimap/kit.mjs`, und Node ab Version 20. Das Kit liest nur. Es schreibt nichts, startet nichts und öffnet keine Verbindung. Entscheidung: [ADR 0055](adr/0055-projekt-kit-als-datei-im-projekt.md).

## Einrichten, aktualisieren, entfernen

In Minimap: „Datei“ → „Projekt einrichten …“, Abschnitt „Projekt-Kit“. Er steht auch da, wenn der Ordner schon eingerichtet ist. Jeder Knopf zeigt erst den Diff; geschrieben oder gelöscht wird mit der Antwort darin und nur, wenn die Datei noch so ist, wie der Diff sie zeigte. „Einrichten“ unten im Dialog schreibt das Kit nicht mit, und beim Öffnen oder Aktualisieren von Minimap ändert sich die Datei nie von selbst.

| Zustand | Heißt | Knöpfe |
| --- | --- | --- |
| nicht eingerichtet | Es gibt keine Datei `.minimap/kit.mjs`. | Einrichten … |
| aktuell | Sie gleicht der Vorlage dieses Minimap; Windows-Zeilenenden zählen nicht. | Entfernen … |
| veraltet | Ein unverändertes Kit einer früheren Fassung oder eines früheren Baus. | Aktualisieren …, Entfernen … |
| abweichend · von Hand geändert | Der Kopf ist da, der Text passt nicht zur Prüfsumme. | Ersetzen …, Entfernen … |
| abweichend · neuer als dieses Minimap | Ein unverändertes Kit mit höherer Fassung, etwa von einem Kollegen. | Ersetzen …, Entfernen … |
| abweichend · nicht von Minimap | Die erste Zeile ist nicht die eines Kits. Minimap löscht die Datei nicht. | Ersetzen … |
| abweichend · Verweis oder nicht lesbar | `.minimap` oder die Datei ist ein Verweis, oder dort liegt keine lesbare Textdatei. Minimap fasst sie nicht an. | keine |

Lässt der Ordner keine Einrichtung zu (Git fehlt oder ist zu alt, oder die Regeln des Ordners verbieten es), steht statt des Diffs „Nicht geändert: nicht erlaubt“ da.

Ein Agent liest den Zustand mit `project-kit.status` (`minimap project-kit status`). Diff, Schreiben und Entfernen (`project-kit.preview`, `project-kit.write`, `project-kit.remove`) löst nur der Mensch im Fenster aus; jeder andere bekommt `human-only`.

### Von Hand

Ohne Minimap: die Vorlage [`packages/project-kit/kit.mjs.txt`](../packages/project-kit/kit.mjs.txt) aus diesem Repository in das Projekt kopieren und dabei umbenennen.

```sh
cp <minimap-repository>/packages/project-kit/kit.mjs.txt <projekt>/.minimap/kit.mjs
```

Der Ordner `.minimap/` muss dafür da sein. `version` nennt die vorhandene Fassung.

Eingecheckt hat das Kit jeder, der das Projekt klont. Minimap checkt es nicht selbst ein.

## Benutzen

```sh
cd <projekt>
node .minimap/kit.mjs hilfe               # alle Befehle
node .minimap/kit.mjs stand               # Bereiche, Tickets je Spalte, offene Pull Requests je Stufe
node .minimap/kit.mjs tickets --blockiert # was gerade wartet
node .minimap/kit.mjs stand --json        # dieselbe Antwort für Skripte und Agenten
```

Exit-Code 0, 1 bei unlesbaren Dateien oder Lücken mit `spur … --streng`, 2 bei falschem Aufruf. Sessions, Terminals, Autopilot und Harness kennt das Kit nicht, ihr Zustand liegt nicht im Projektordner; die Antwort sagt das unter „Minimap nötig für“.

**Nur GitHub:** Ist die Akte eines Pull Requests mit Azure DevOps gekoppelt (Fassung 4, [ADR 0058](adr/0058-pull-requests-ueber-eine-plattform.md)), liest das Kit sie noch nicht. `stand`, `blocker`, `prs` und `pr` nennen die Datei dann unter „Nicht lesbar“ mit „hat eine unbekannte Fassung“, zählen den Pull Request nicht mit und enden mit 1. Minimap selbst liest sie. Das Kit zieht mit geteilte-domaene/18 nach.

## Die Formate der Projektdateien

Das Kit liest dieselben Dateien wie Minimap, mit denselben Funktionen. Alle sind Text im Repository; wer sie von Hand oder mit einem Skript ändert, hält sich an die verlinkte Beschreibung.

| Datei | Format | Befehle des Kits | Beschreibung |
| --- | --- | --- | --- |
| `.scratch/<bereich>/spec.md` | Markdown mit freiwilliger Frontmatter: Titel, Beschreibung und Status des Bereichs | `stand`, `board` | [Feature](agents/issue-tracker.md#feature-specmd) |
| `.scratch/<bereich>/issues/<NN>-<name>.md` | Markdown: Titel `# NN: …`, Zeilen `**Status:**`, `**Type:**` und `**Blocked by:**`, Kriterien als `- [ ]`; Spalte und Sessions in der Frontmatter | `stand`, `board`, `tickets`, `ticket`, `blocker` | [Ticket](agents/issue-tracker.md#ticket-issuesnn-slugmd) |
| `.scratch/<bereich>/specs/<plan>.md` | Markdown: Anforderungen `- **A1** · muss · …`, `## Gates` und `## Wirkung` | `spur` | [Wertstrom](wertstrom.md) |
| `.minimap/workflow.json` | JSON: `version`, `root` (Ordner der Tickets, Vorgabe `.scratch`), `columns` (`id`, `title`, `color`), `mapping` (Status auf Spalte), `epics` und die Vorgaben für Sessions | `stand`, `board` | [Konfiguration des Boards](agents/issue-tracker.md#workflow-configuration-minimapworkflowjson) |
| `.minimap/pull-requests/<id>.md` | Markdown mit YAML-Frontmatter: `schema_version` (2 oder 3 mit `github`, 4 mit `azure_devops`), `id`, `title`, `stage`, `branch`, `base`, `claim`, `blocked_by`, freiwillig `features` und `tickets`; der Text ist die Beschreibung | `stand`, `prs`, `pr`, `blocker` | [Pull Requests](agents/pull-requests.md), [ADR 0036](adr/0036-ideen-und-pull-requests-in-markdown.md) |
| `.minimap/workflows/*.bpmn` | BPMN 2.0 (XML). `<name>.bpmn` ist ein Entwurf, `<SHA-256>.published.bpmn` eine veröffentlichte Fassung, die sich nicht mehr ändert | `workflows` | [Workflows](workflows.md) |
| `.minimap/agents/<id>.md` | Markdown mit YAML-Frontmatter: `schema_version`, `id`, `name`, `description`, `provider`, `model`, `effort`, `activation`; der Text ist die Anweisung | `agenten` | [Agent-Inbox](agents/agent-inbox.md) |
| `ENVIRONMENT.md` | Markdown mit YAML-Frontmatter: `version`, `name`, `docs`, `backlog`, `whiteboards`, `setup` | `umgebung`, `stand` | [ADR 0038](adr/0038-environment-md-beschreibt-und-konfiguriert-die-umgebung.md) |

**Features eines Pull Requests** (remote-control/324): `features` im Kopf der Akte nennt die Bereichsordner, zu denen er gehört, zum Beispiel `features: [kosten, git]`.

- Minimap belegt es beim Anlegen aus den Tickets vor. Danach gilt nur, was dort steht, auch wenn Tickets dazukommen.
- Fehlt das Feld oder ist es keine Liste von Namen, gelten die Bereiche der verknüpften Tickets. Ohne Tickets beim Anlegen bleibt es weg.
- Eine leere Liste heißt „bewusst keinem Feature zugeordnet“.
- Unbekannte Namen, etwa nach dem Umbenennen eines Bereichs, bleiben stehen, zählen aber nicht. Fließtext wird nie gedeutet, und bestehende Akten schreibt niemand um.
- Ändern: am Rechner unter „Bearbeiten“ im Pull Request, in Skripten und Skills mit `node .claude/skills/claim-pr/pr-record.mjs --set --id <id> --features kosten,git` (`""` für keines). Die Regel im Code: `src/shared/pull-request-features.ts`.

**Tickets eines Pull Requests** (remote-control/530): `tickets` im Kopf der Akte nennt die verknüpften Tickets als Pfade, zum Beispiel `tickets: [.scratch/kosten/issues/07-export.md]`. Danach richtet sich der Fortschritt, ohne GitHub.

- Steht das Feld da, gilt nur diese Liste, auch leer. Ohne es gelten wie bisher die Pfade unter `## Tickets` in der Beschreibung.
- Beim ersten Verknüpfen übernimmt Minimap die Tickets aus der Beschreibung in das Feld. Bestehende Akten schreibt sonst niemand um.
- Steht dort etwas anderes als eine Liste von Pfaden, ändert Minimap die Tickets nicht, sondern nennt die Akte beschädigt.
- Ändern: in der Ansicht des Pull Requests am Rechner und am Handy unter „Fortschritt“, für Agenten und Skripte über die Operation `pull-requests.link-tickets`, mehrere Pull Requests und Tickets je Aufruf. Die Regel im Code: `src/shared/pull-request-record.ts`.

Was sich nicht lesen lässt, nennt das Kit unter „Nicht lesbar“ mit Datei und Grund. Welche Namen seiner Ausgabe fest sind, steht unter [Projekt-Kit](breaking-changes.md#projekt-kit).

## In einem fremden Klon ist die Datei fremder Code

`.minimap/kit.mjs` in einem Projekt, das jemand anders geschrieben hat, ist ein Programm von dort, auch wenn es wie das Kit aussieht. `node` führt es mit allen Rechten des eigenen Benutzerkontos aus. Die Prüfsumme in der ersten Zeile steht in der Datei selbst und beweist nicht, dass sie von Minimap stammt. Auch „aktuell“, „veraltet“ und „von Hand geändert“ in Minimap sind kein Urteil über die Herkunft; nur bei „aktuell“ gleicht der Text der Vorlage. Wer sicher gehen will, vergleicht sie mit der Vorlage aus diesem Repository oder ersetzt sie dadurch:

```sh
diff <minimap-repository>/packages/project-kit/kit.mjs.txt .minimap/kit.mjs
```

Minimap führt ein Kit aus einem Projekt nie aus. Wie man das Kit ändert und neu bündelt, steht bei `npm run kit:build` in den [Entwicklungsbefehlen](howto/entwicklungsbefehle.md).
