---
schema_version: 2
id: "pr-codex-studio-ecs-projektkarte-140d1ea"
title: "Studio und Systemmonitor: ECS-Identität, Messspuren und Architekturplan"
stage: "in-development"
owner: null
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/studio-ecs-projektkarte"
base: "main"
worktree: null
created_at: "2026-12-21T07:36:20Z"
updated_at: "2026-12-21T14:59:09.709Z"
github:
  number: 292
  url: "https://github.com/MichaelKayos/Minimap/pull/292"
  node_id: "PR_kwDOWAAyNc8AAAABYn2png"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-development"
  milestone: null
  head_sha: "f09faac2ceed627c16e0aedfa8bd756e04e4dd87"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 13
    failing: 0
    pending: 0
    skipped: 12
    failing_names: []
  additions: 19751
  deletions: 147
  changed_files: 217
  commits: 41
  comments: 0
  closing_issues: []
  created_at: "2026-12-21T07:36:20Z"
  updated_at: "2026-12-21T14:59:08Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T14:59:09.709Z"
---

# Studio und Systemmonitor: ECS-Identität, Messspuren und Architekturplan

`pr-codex-studio-ecs-projektkarte-140d1ea` · [#292](https://github.com/MichaelKayos/Minimap/pull/292) · Stufe: in-development

## Ziel

Das Studio führt von einer Produktidee über Objekte und Abläufe zu einem prüfbaren Auftrag. Das Entity Component System liegt unter der Oberfläche. Technische Kennungen, Laufzeiten, Watcher und die simulierten Schnittstellen bleiben über „Technik“ erreichbar.

Ziel ist main (fe0b5b3ec) einschließlich #125, #276, #288 und #300. Die Projektkarte aus #268 (2058a44da) ist enthalten. #268 bleibt separat offen. Vor einer Übernahme die Reihenfolge beider PRs abstimmen.

## Integration und Laufzeitinventar

[CI grün für f09faac2c](https://github.com/MichaelKayos/Minimap/actions/runs/50825941326). Alle Konflikte sind gelöst. Git bleibt das erste Hauptmodul. Beim fensterlosen Start gelten die Sperren aus #125. Der Systemmonitor erhält seinen Messzugang getrennt von den gemeinsamen Plugin-Ports und veröffentlicht weiter Änderungen des Speicherdrucks. Der Erweiterungs-Host verwendet die Profilports aus #300.

`studio-ecs/06` erfasst im Hauptprozess Sessions, automatische Agentenläufe, Workflows, Terminals und den Erweiterungs-Host. Registrierte Anbieter und laufende Instanzen bleiben getrennt. Bei unklarer Zuordnung erscheint keine Aktivität im zuletzt verwendeten Projekt. Der [Architektureinstieg](https://github.com/MichaelKayos/Minimap/blob/bbfb54ed54ab67c910cc36952eba82a7b9c9819d/docs/howto/architektur-einstieg.md#woher-weiß-das-studio-was-läuft) beschreibt die interne Lesesicht. Eine Anzeige im Studio sowie die Freigabe über IPC, CLI und MCP folgen getrennt.

Der aktuelle Stand besteht alle Linux-E2E-Gruppen, Build, Typen, Lint, Coverage und fallow. Nach der Integration von #300 bestanden lokal 264 gezielte Tests und die Typprüfung für den Hauptprozess. Der Windows-Gesamtlauf auf bbfb54ed5 war fehlgeschlagen. Die erneute Typprüfung mit frischem Cache und alle sechs betroffenen Testdateien bestanden in getrennten Nachläufen. Der MCP-Test richtet seine Unix-Symlinks erst beim Ausführen der Unix-Gruppe ein. Die neu implementierten Tickets bleiben bis zur vollständigen lokalen Prüfung in Arbeit.

## Lesesicht, Varianten und Diagnoseverlauf

- `studio-ecs/03` vereint Beiträge aus sichtbaren Fachquellen. Eingehende Meldungen werden während des Lesens nachgeführt. Bei einer bleibenden Lücke bleibt nur die betroffene Quelle bis zur nächsten Abfrage verborgen.
- `studio-ecs/04` prüft die erwartete Fassung und speichert Varianten je Ziel in der Projektumgebung. Die zweite gleichzeitige Änderung erhält einen Vergleich. Auswahl und Rücknahmestapel bleiben im jeweiligen Bearbeitungskontext. [Einstieg in beide Dienste](https://github.com/MichaelKayos/Minimap/blob/37a306aed743572aefe71f59bd3806a9166751bb/docs/howto/architektur-einstieg.md#vom-fachobjekt-zur-variante)
- `systemmonitor/09` zeigt den Verlauf der drei Monitormessungen pro Fenster. Im Systemmonitor „Diagnoseverlauf“ öffnen, nach Quelle, Zeitraum und Ergebnis filtern und einen Ablauf auswählen. Die Auswahl bleibt bei weiteren Messungen bestehen.

[CI grün für 37a306aed](https://github.com/MichaelKayos/Minimap/actions/runs/50801758417). Lokal bestanden 54 Tests und das Qualitätsaudit gegen 18fc0a716. Der Tastaturtest in der deutschen Live-App bei 1030 und 1280 Pixeln ergänzte den zweisprachigen Komponententest. Die Anbindung produktiver Fachquellen, der visuelle Editor und die Diagnose weiterer Plugins folgen in eigenen Aufträgen.

## Zur Abnahme

`studio-ecs/01`, `studio-ecs/02`, `systemmonitor/05` und `systemmonitor/06` stehen mit zwölf belegten Kriterien in Verify. [Messspur in der Live-App](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/systemmonitor/issues/assets/05-erste-messspur-1.png)

Die [CI des geprüften Codes](https://github.com/MichaelKayos/Minimap/actions/runs/50792199537) war auf 8d97b1267 grün. 18fc0a716 ergänzt nur Ticketstände, Belege und ein Bild. Windows verwendet die plattformgerechte Testvariante aus 9c768d2b3. Der lokale Gesamtcheck lief beim Laden der Inbox in ein Zeitlimit. Die Datei bestand separat zweimal mit 19/19, einmal mit Coverage. Mit dem ergänzten Messbericht meldete die Qualitätsprüfung null Funktionen über dem Grenzwert. Der lokale Gesamtlauf war nicht als Ganzes grün.

## Erste Umsetzung im Produkt

- `studio-ecs/01` führt stabile Objekt- und Platzierungskennungen sowie aktuelle und fixierte Referenzen ein. Auflösung und Kopie sind reine Funktionen. Bestehende Dateien werden nicht migriert.
- `systemmonitor/05` trennt Messung, Diagnose, Vertrag und Darstellung. Die Diagnose der letzten Messung zeigt Zeitstempel, Dauer, Status, Stufe und die zwei parallelen Schritte unter derselben Trace-ID. Keine weitere Messschleife. Die Anbindung weiterer Plugins und die Filter für den Verlauf folgen in 07–10.
- Der Architektureinstieg führt am Beispiel des Systemmonitors durch die Schichten. Für die gemeinsame Plugin-Architektur liegen 19 zusätzliche Tickets vor. Die Gegenprobe am gemeinsamen Stand von #288 und #289 reproduziert weiter zehn Abweichungen. Die Prüfung dieses fremden Standes bleibt offen.

[Schichten und Zuständigkeiten](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/docs/howto/architektur-einstieg.md) · [Diagnostik](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/systemmonitor/specs/diagnostik.md) · [Integrationsplan](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/architecture/specs/plugin-app-core.md) · [Prüfung der Fremdstände](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/architecture/research/plugin-app-core/ausgangsstand.md)

## Zweiter Umsetzungsschritt

- `studio-ecs/02` prüft die Definitionen eines Anbieters vor der gemeinsamen Übernahme. Gleichnamige Einträge verschiedener Anbieter bleiben getrennt. Unbekannte Nutzdaten werden als unveränderter Originaltext weitergereicht. Neuer Dateispeicher und Host-Aktivierung gehören zu späteren Schritten.
- `systemmonitor/06` korreliert die freigegebenen Messungen mit dem bestehenden Anfragekontext. Die Messdaten bleiben im Speicher. Nur der zugehörige Haupt-Teil erhält seine Zugangsfabrik. Beim Abmelden werden ausstehende Messungen des jeweiligen Fensters beendet. Der Monitor zeigt weiterhin die letzte eigene Messung.
- Die Windows-Tests für den Dateiwächter bestehen auf dem neueren Ereigniszweig #288. Der separat geprüfte gemeinsame Stand aus #289 enthält diese Korrektur noch nicht.

## Prüfung des Produktcodes

- Für 29135ad7a sind 203 gezielte Tests, Typprüfung, Qualitätsaudit gegen 9567906cf und die beiden E2E-Fälle zum Abschalten von Erweiterungen bestanden. Das Testprogramm meldete im ersten Lauf eine verzögerte Beendigung der App. Der Wiederholungslauf blieb ohne diese Meldung. Die Live-App zeigte die drei Diagnoseschritte in einem leeren Testordner. Die frühere [CI für 9567906cf](https://github.com/MichaelKayos/Minimap/actions/runs/50782063175) ist grün.

- 80 gezielte Tests, Typprüfung und Qualitätsaudit gegen b08253b41 bestanden. Zwei E2E-Fälle zum Abschalten und Einschalten von Erweiterungen bestanden. Die Messspur wurde zusätzlich in der laufenden App mit leerem Testordner geprüft.
- Der breite lokale Schnelllauf für die Identitätsänderung hatte einen Timeout in `EnvironmentView.keys.test.ts` bei `beforeAll(loadInbox)`. Der Einzellauf bestand mit 19/19. Die CI entscheidet über den gemeinsamen Stand. Keine Abnahme und kein automatischer Merge.

## Rundgang im Clickdummy

`npm run clickdummy:build -- projektkarte/projektkarte` erzeugt `.scratch/projektkarte/prototype/projektkarte/dist/clickdummy.html`. Die HTML-Datei lokal öffnen.

1. „Idee entwickeln“ und einen Ablauf aus einem Vorschlag übernehmen. „Simulieren“ läuft bis zur nächsten Bestätigung.
2. Unter „Objekte“ eine Anfrage mit Absender, Frist und Status anlegen. Den erzeugten Index, die Formulare und die Details für Eigenschaften und Aktionen prüfen.
3. Unter „Übergabe“ Erfolg, Fehlerfall und Grenzen beschreiben. Offene Fragen verhindern die Bestätigung. Den geprüften Auftrag als JSON exportieren.
4. Über „Workflows“ die zehn Bereiche mit 56 Ticketbezügen erkunden. Das eigenständige BPMN-Beispiel aus #276 ist als solches gekennzeichnet.
5. Über „Design-Studio“ die Regel für Markierungen kopieren. Der Mindestabstand 32 ändert bei 95 und 64 Punkten das Ergebnis nur in der Kopie.

## Umfang und Grenzen

- 48 neue, offene Umsetzungstickets mit 144 Kriterien und Prüfplänen unter `.scratch/studio-ecs/`. 40 sind `ready-for-agent`, sechs `needs-info`, zwei `ready-for-human`. 01 und 02 stehen zur Prüfung. Die Folgetickets bleiben bis zur jeweiligen Abnahme blockiert. Die lokale Konfliktprüfung liegt bei 04 und 24. Ticket 26 wartet auf den Teamdienst, 29 auf die produktive Abnahme aus dem Studio-Methoden-Bereich. Der Marktplatz hat eine eigene Entscheidungsaufgabe.
- Die Projektdaten, Agentenvorschläge, Ereignisse und Schnittstellen sind lokal simuliert. Die Bestandsaufnahme findet statische Hinweise in vier Git-Ständen. Die Inventardaten sind keine Liste aktiver Prozesse.
- Die Eintragsformulare verwenden Textfelder. Die strukturierten Aufträge sind ein Formatvorschlag. Die App startet daraus keinen Orchestrator.
- Anschlüsse an #115, #125, #163, #276, #280 und #288 sind dokumentiert.

## Prüfung des Clickdummys

- Zwei unabhängige Impeccable-Assessments, Verbesserung und Feinschliff. Die heuristische Erstbewertung lag bei 24/40. Bei 700 Pixeln Breite liegt der erste Workflow-Eintrag 242 Pixel höher. Der Browserdetektor meldete in der Lastansicht nach der Korrektur bei 700 und 1280 Pixeln keine Treffer mehr.
- Statischer Build und gezielte Vue-Typprüfung des Clickdummys bestanden.
- Chromium mit 700, 1030 und 1280 Pixeln Breite. Durchgeklickt wurden alle 56 Workflow-Tickets, Regelkopie, Eintragsverwaltung, Vorschau ohne Schreibwirkung und Übergabe mit erneuter Prüfung.
- Nummern, Prüfpläne und Abhängigkeiten geprüft. Kein produktiver Agentenlauf, kein Screenreader-Test und kein vollständiger Repository-Check.

[Review mit Bildern](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/studio-ecs/research/review.md) · [Umsetzungstickets](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/studio-ecs/spec.md) · [Prüfwege](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/projektkarte/prototype/projektkarte/README.md) · [Prüfbericht und Freigaben](https://github.com/MichaelKayos/Minimap/blob/18fc0a71630b6d778c420d00104afc8f153a0227/.scratch/studio-ecs/specs/autopilot.md)

## Kommentare
