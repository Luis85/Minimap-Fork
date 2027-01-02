---
schema_version: 3
id: "pr-feature-tool-analyse-d28300b"
title: "Werkzeugaufrufe und Laufzeiten in Kosten und Analyse auswerten"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T09:47:23.318Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/tool-analyse"
base: "feature/dateien-94"
worktree: ".claude/worktrees/feature-tool-analyse"
created_at: "2027-01-02T09:47:23.318Z"
updated_at: "2027-01-02T13:02:33.446Z"
github:
  number: 64
  url: "https://github.com/Luis85/Minimap-Fork/pull/64"
  node_id: "PR_kwDOWhOD9c8AAAABcSJWnQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "8fec3bc7c6481a5e94d3d4e55701f81788cb52f8"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 10
    failing: 0
    pending: 0
    skipped: 11
    failing_names: []
  additions: 4767
  deletions: 213
  changed_files: 118
  commits: 40
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T09:47:50Z"
  updated_at: "2027-01-02T13:02:32Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T13:02:33.446Z"
---

# Werkzeugaufrufe und Laufzeiten in Kosten und Analyse auswerten

`pr-feature-tool-analyse-d28300b` · [#64](https://github.com/Luis85/Minimap-Fork/pull/64) · Stufe: in-development

## Worum es geht

**Was:** Ein Dashboard in Kosten und Analyse zeigt die Aufrufe von Minimap und anderen Werkzeugen je Session und im Zeitverlauf.

**Nutzen:** Langsame oder häufig fehlschlagende Werkzeuge lassen sich gezielt finden.

**Outcome:** Vor und nach Änderungen ist erkennbar, ob sich Laufzeiten und technische Zuverlässigkeit verbessern.

**Vorhaben:** Minimap rund machen

![Werkzeuganalyse mit 84 Beispielaufrufen über acht Tage](https://github.com/Luis85/Minimap-Fork/blob/252b4adebd898a24a83b356232db1b0e86f16670/.scratch/kosten/issues/assets/26-werkzeuganalyse-1.png?raw=true)

## Tickets

- [kosten/26](https://github.com/Luis85/Minimap-Fork/blob/feature/tool-analyse/.scratch/kosten/issues/26-werkzeuganalyse.md) · [Quellen, Auswertung und Grenzen](https://github.com/Luis85/Minimap-Fork/blob/252b4adebd898a24a83b356232db1b0e86f16670/.scratch/kosten/specs/werkzeuganalyse.md)
- Ergänzt kosten/12 auf Basis von #57. Die neuen Daten gehören zur lokalen Kostenansicht für kosten/24.

## Von Hand prüfen

1. Im Backlog „Kosten“ öffnen, „Nur ich“ und „Alles“ wählen, „Werkzeuganalyse“ aufklappen.
2. Minimap MCP, andere MCP-Server und lokale Werkzeuge vergleichen. Nach Session filtern und ein Werkzeug auswählen.
3. Fehlerquote und mittlere Dauer je Tag mit der Tabelle vergleichen. Ohne bekannte Ergebnisse oder gemessene Zeiten bleibt die entsprechende Kennzahl leer.
4. Unter „Eingaben und Ergebnisse“ die lokale Speicherung einschalten. Ein Werkzeug ausführen, aktualisieren, eine Zeile öffnen und die Maskierung prüfen.
5. Die Auswahl als JSON speichern. „Vorschauen einschließen“ gilt für einen Versuch. Die Datei bleibt nach dem Ausschalten erhalten.
6. Über MCP mit `call-operation` und `{"operation":"analytics.read","input":{"section":"daily","range":7}}` die Messwerte lesen. Für `previews` die eigene Freigabe prüfen, im Fenster widerrufen und dieselbe Seite erneut anfordern.

![Freigabe der Werkzeugvorschauen und JSON-Export](https://github.com/Luis85/Minimap-Fork/blob/252b4adebd898a24a83b356232db1b0e86f16670/.scratch/kosten/issues/assets/26-werkzeuganalyse-2.png?raw=true)

## Änderungen

- Lokale Tageswerte aus Claude-Transkripten und verfügbaren nativen Ereignissen. Die Transkripte haben bei derselben Claude-Session Vorrang. Alte Einträge können nur die Aktionsart nennen.
- Technische Fehlerquote unter den bekannten Ergebnissen, offene Ausgänge und Mittelwert über gemessene Laufzeiten. Beobachtete Zeiten können Wartezeiten enthalten.
- Die zusätzliche Aufzeichnung ist je Umgebung ausgeschaltet. Erst nach Freigabe speichert das Profil bis zu 500 maskierte Vorschauen mit höchstens 2.048 Zeichen je Feld für sieben Tage. Trotz Maskierung können vertrauliche Angaben enthalten sein. Ausschalten löscht die Vorschauen, die Quellprotokolle bleiben erhalten.
- Die Messwerte enthalten keine Eingaben, Befehle, Pfade oder Ausgaben. Neue Teamdateien lassen auch die bisher geteilten Werkzeugnamen, Fehlerzahlen und die Werkzeugzeit weg.
- `minimap.tool-dataset.v1` liefert die Fakten mit Zeit-, Werkzeug- und Sessionfiltern. Für `search-catalog` werden die belegten Treffer in ihrer Reihenfolge erfasst. Kein automatischer Schluss auf Absichten oder Relevanz.
- `analytics.read` in API 1.30 liefert lokale Tages- und Sessionwerte ab `see`. Vorschauen benötigen zusätzlich die Freigabe der Umgebung und können an Modellanbieter gelangen. Der Dienst prüft die Freigabe auf jeder Seite.

## Prüfung

- [x] Kostenübersicht in Electron mit drei Werkzeuggruppen und Beispieldaten geprüft
- [x] Qualität der Änderung gegen #57 und bestehende Architekturgrenzen
- [x] Getrennte Umgebungen im Kern ohne Fenster über CLI und MCP, Widerruf auf Folgeseiten, JSON-Export in Electron
- [x] [Entwurfsprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53298225293)

## Offen

Ältere App-Versionen mit strengem Journalformat können nach einem Downgrade Einträge mit dem neuen Werkzeugnamen ablehnen. Ohne verfügbare Transkripte oder native Werkzeugereignisse gibt es keine rückwirkenden Messwerte.

<!-- minimap-pr: pr-feature-tool-analyse-d28300b -->

## Kommentare

<!-- minimap-pr: pr-feature-tool-analyse-d28300b -->

## Kommentare

<!-- minimap-pr: pr-feature-tool-analyse-d28300b -->

## Kommentare
