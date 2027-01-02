---
schema_version: 3
id: "pr-idea-skill-editor-5a29ad0"
title: "Skill-Editor und Skill-Verwaltung"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-25T09:50:26.958Z"
collaborators: []
blocked_by: []
arbeitsstand: "46a1127d-7c2b-48d2-8353-ce3aba02bfd0"
branch: "idea/skill-editor"
base: "main"
worktree: ".claude/worktrees/idea-skill-editor"
created_at: "2026-12-25T09:50:26.958Z"
updated_at: "2026-12-25T10:48:33.873Z"
github:
  number: 1
  url: "https://github.com/Luis85/Minimap-Fork/pull/1"
  node_id: "PR_kwDOWhOD9c8AAAABaF0V-w"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:ideation"
    - "claimed"
  milestone: null
  head_sha: "035726371465ed30dc3159c274fedb8b918491a7"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 109
  deletions: 0
  changed_files: 2
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-25T10:16:47Z"
  updated_at: "2026-12-25T10:16:49Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-25T10:16:51.008Z"
---

# Skill-Editor und Skill-Verwaltung

`pr-idea-skill-editor-5a29ad0` · [#1](https://github.com/Luis85/Minimap-Fork/pull/1) · Stufe: design

## Worum es geht

**Was:** Skills in Minimap in einer eigenen Editor-Ansicht anlegen und bearbeiten und dabei Dateien, Tools und Workflows referenzieren. Eine Übersicht dient zum Finden, Aufräumen und Abgleichen der eigenen Skills zwischen mehreren Agenten. Zuerst zeigt Minimap aus echten Sessions, wo ein Skill lief, und sammelt Notizen dazu, wo er hakte; feste Testaufgaben folgen später.

**Nutzen:** Wer mit Agenten arbeitet, lässt sich Skills nebenbei vom Agenten anlegen, sobald sich eine Aufgabe zum Automatisieren anbietet. Später möchte die Person diese Skills gezielt verfeinern und testen. Dafür gibt es in Minimap heute keinen eigenen Ort.

**Outcome:** Annahme: Vom Agenten angelegte Skills werden über die Zeit nachweislich besser, statt im ersten Entwurf stehen zu bleiben. Man erkennt es an drei Dingen: Der Skill springt zur richtigen Zeit an, der Agent führt alle Schritte richtig aus, und der Weg zum Ergebnis ist nicht unnötig lang oder teuer.

![Clickdummy: Editor mit Anleitung, Notizen, Verweisen und Freigaben eines Skills](https://github.com/Luis85/Minimap-Fork/raw/idea/skill-editor/.scratch/skills/prototype/skills/assets/editor.png)

![Clickdummy: Übersicht der Skills mit offenen Notizen und Abweichungen](https://github.com/Luis85/Minimap-Fork/raw/idea/skill-editor/.scratch/skills/prototype/skills/assets/uebersicht.png)

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/skills/issues/01-abgleich-zwischen-agenten.md` · Fragen geklärt (D6 bis D9)
- `.scratch/skills/issues/02-schreibregeln-und-freigaben.md` · Fragen geklärt (ADR 0056)
- `.scratch/skills/issues/03-maengel-aus-sessions-erkennen.md` · untersucht, nur Gemini braucht noch einen echten Lauf
- `.scratch/skills/issues/04-clickdummy.md` · abgenommen
- `.scratch/skills/issues/05-uebersicht.md` · offen
- `.scratch/skills/issues/06-editor.md` · offen
- `.scratch/skills/issues/07-verweise.md` · offen
- `.scratch/skills/issues/08-freigaben.md` · offen
- `.scratch/skills/issues/09-abgleich.md` · offen
- `.scratch/skills/issues/10-aufraeumen.md` · offen
- `.scratch/skills/issues/11-vom-workflow-loesen.md` · offen
- `.scratch/skills/issues/12-nutzung.md` · offen
- `.scratch/skills/issues/13-notizen.md` · offen

## Von Hand prüfen

- [x] Clickdummy durchklicken: `npm run clickdummy -- skills/skills`, Anleitung in `.scratch/skills/prototype/skills/README.md`

## Offen

Pausiert am 25.12.2026, Umsetzung noch nicht begonnen. Wiedereinstieg: `.scratch/skills/spec.md`, Abschnitt „Wieder einsteigen“.

1. Wie geht es weiter? Vorschlag: zuerst Übersicht, Editor, Notizen und Nutzung bauen (05, 06, 13, 12), dann in der App ausprobieren.
2. Den Branch auf den Stand des Ursprungsprojekts bringen, bevor Code entsteht (316 Commits zurück).
3. Was protokolliert die Antigravity CLI (Gemini) über Skills? Braucht einen Lauf mit Google-Konto; blockiert kein Ticket.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Epic `agentic-development`
- Feature `.scratch/skills`
- Nutzerweg und Story Map: `.scratch/skills/research/nutzerweg/nutzerweg.md`
- ADR 0056: Minimap bearbeitet Projekt-Skills auf Klick, zeigt alles, was ohne Rückfrage läuft, und warnt vor dem Löschen ungesicherter Änderungen
- Idee `.minimap/ideas/pr-idea-skill-editor-5a29ad0.md`
- **D1 Testen in zwei Stufen:** Echte Sessions zeigen, was hakt. Später wird aus einem solchen Fall eine feste Testaufgabe. Grund: Skills werden aus der laufenden Arbeit heraus verbessert. Folge: Die erste Version enthält nur die Auswertung echter Sessions, keine Testaufgaben.
- **D2 Projekt-Skills bearbeiten, persönliche nur anzeigen:** Die Übersicht zeigt beide. Bearbeiten lassen sich nur Skills unter `.claude/skills/` und `.agents/skills/` im Projekt. Grund: Man sieht alles, was der Agent kennt, und jede Änderung bleibt über Git nachvollziehbar. Folge: Minimap schreibt nichts in den Benutzerordner.
- **D3 Verweise sind geprüfter Text, Werkzeuge lassen sich zusätzlich freigeben:** Der Editor fügt Datei, Werkzeug oder Workflow als normalen Text ein, macht ihn anklickbar und meldet fehlende Ziele. Ein Werkzeug kann er außerdem in `allowed-tools` eintragen. Grund: Der Skill läuft in jedem Agenten, und Rückfragen lassen sich sparen. Folge: Eine Freigabe gilt für alle, die das Projekt nutzen, und wirkt je nach Agent verschieden. Die neue ADR muss sie regeln, weil ADR 0035 `allowed-tools` in erzeugten Skills ausschließt.
- **D4 Freigaben sind ein eigener Schritt:** Ein Verweis im Text gibt nie etwas frei. Freigaben stehen im Bereich „Läuft ohne Rückfrage“, eng vorbelegt (`Bash(npm test:*)` statt `Bash`). Breite Freigaben brauchen eine zusätzliche Bestätigung, und vor dem Speichern sieht man den Unterschied. Grund: Volle Kontrolle, ohne aus Versehen zu viel freizugeben. Folge: Die Übersicht zeigt je Skill, ob er etwas ohne Rückfrage ausführen darf.
- **D5 Verwalten heißt finden, aufräumen und abgleichen:** Suchen, filtern, öffnen und anlegen; umbenennen, duplizieren und löschen mit Vorschau und Anzeige betroffener Skills und Workflows; dazu der Abgleich eines Skills zwischen `.claude/skills/` und `.agents/skills/`. Entscheidung des Nutzers, alles von Anfang an zu haben. Folge: Die erste Version wird deutlich größer und braucht einen Schnitt in mehrere Tickets.
- **D6 Beim Abgleich gilt keine Fassung von selbst:** Beide Ordner sind gleichberechtigt. Waren sie gleich, schreibt Minimap beim Speichern beide. Weichen sie ab, zeigt es „abweichend“ und den Unterschied, und der Nutzer übernimmt eine Seite oder führt beide zusammen. Grund: Agenten schreiben selbst in beide Ordner. Folge: Abweichungen brauchen gelegentlich eine Entscheidung.
- **D7 Abgeglichen wird nur, was der Nutzer auswählt:** Im Editor legt man je Skill fest, für welche Agenten er gilt. Kommt einer dazu, legt Minimap die zweite Fassung nach einer Vorschau an. Liegt ein Skill in beiden Ordnern, gilt er als verbunden. Grund: Viele Skills sind nur für einen Agenten geschrieben, auch in diesem Projekt. Folge: Der Ordner allein bestimmt die Zuordnung, Minimap speichert nichts zusätzlich.
- **D8 Gemeinsamer Inhalt, eigene Angaben je Agent:** Name, Beschreibung, Anleitung und Begleitdateien sind in beiden Fassungen gleich. Freigaben und andere Sonderangaben bleiben beim jeweiligen Agenten, der Editor zeigt sie getrennt. Grund: Eine Freigabe wirkt nur dort, wo sie bewusst gesetzt wurde. Folge: „Abweichend“ meint nur den gemeinsamen Teil.
- **D9 Speichern ohne Vorschau, heikle Schritte mit:** Textänderungen gehen beim Speichern sofort in alle verbundenen Fassungen, und Minimap nennt die Dateien. Eine Vorschau mit Bestätigung kommt bei geänderten Freigaben, einer neuen Fassung für einen weiteren Agenten, einer Abweichung sowie beim Umbenennen und Löschen. Grund: Beim Verfeinern speichert man oft, eine ständige Vorschau würde ungelesen weggeklickt. Folge: Minimap schreibt nur auf Klick; Änderungen eines Agenten gleicht es nie von selbst ab.
- **D10 Workflow-Skills sind im Editor nur lesbar:** Die Übersicht zeigt sie als „aus Workflow“. Man öffnet den Workflow und ändert dort, oder löst den Skill vom Workflow; danach ist er ein normaler Skill, den Minimap nicht mehr aus dem Workflow aktualisiert. Grund: Jeder Skill hat genau einen Ort, an dem man ihn ändert. Folge: Das Lösen entfernt den Marker aus ADR 0035, die neue ADR muss es erlauben.
- **D11 Eigene Ansicht mit dem vorhandenen Markdown-Editor:** Name, Beschreibung, Agenten, Freigaben und Begleitdateien bekommen eigene Bereiche. Der Anleitungstext nutzt den vorhandenen Editor, ergänzt um das Einfügen von Verweisen. Grund: Eine eigene Ansicht wie gewünscht, ohne etwas doppelt zu bauen. Folge: Änderungen eines Agenten während des Bearbeitens und nicht gespeicherte Entwürfe behandelt Minimap wie bei jeder anderen Datei.
- **D12 Zahlen plus eigenes Urteil:** Je Skill zeigt Minimap Aufrufe, letzte Nutzung und den zuordenbaren Aufwand. Hakt ein Skill, markiert der Nutzer das in der Session mit einer kurzen Notiz und arbeitet sie im Editor ab. Grund: Session-Daten zeigen ausgelassene Schritte und ausgebliebene Aufrufe nicht zuverlässig. Folge: Präzisiert D1; aus den Notizen können später Testaufgaben werden.
- **D13 Notizen liegen im Projekt:** Als Markdown unter `.minimap/`, mit Text, Datum, Fassung des Skills und Verweis auf die Session, nie mit Auszügen aus dem Gespräch. Grund: Skills gehören zum Projekt, also auch das Wissen darüber, was an ihnen hakt. Folge: Team und Agent können sie lesen; in einem öffentlichen Repository sind sie nach dem Push für alle sichtbar.
- **D14 Eigener Ribbon-Bereich „Skills“:** Die Übersicht bekommt einen eigenen Eintrag in der linken Leiste. Grund: Von überall ein Klick, auch für alle, die keine Workflows nutzen. Folge: Ein weiteres Symbol, das man ausblenden kann.
- **D15 Vergleich vor und nach der letzten Änderung:** Der Editor zeigt Läufe und Notizen seit der letzten Änderung und davor. Grund: So sieht man, ob seitdem seltener etwas hakt. Folge: Der Vergleich braucht Notizen und genug Läufe, bei wenigen sagt er wenig.
- **D16 Alles bis zum nächsten Lauf ist eine Änderung:** Mehrere Speicherungen ohne Lauf dazwischen zählen als eine. Grund: Sonst begänne der Vergleich bei jedem Speichern neu. Folge: Kein zusätzlicher Schritt; auch eine kleine Korrektur zwischen zwei Läufen beginnt ihn neu.
- **D17 Bei Abweichung erst entscheiden, dann bearbeiten:** Weichen beide Fassungen ab, ist der Skill im Editor nur lesbar, bis man eine übernimmt oder beide zusammenführt. Grund: So geht keine Änderung verloren. Folge: Bewusst verschiedene Fassungen pflegt man als Dateien über den Explorer.
- **D18 Seitenleiste mit zwei kurzen Gruppen:** „Zu verbessern“ und „Zuletzt bearbeitet“. Grund: Man sieht auch im Editor, was als Nächstes dran ist. Folge: Die vollständige Liste gibt es nur in der Übersicht.
- **D19 Umbenennen passt Entwürfe an, Veröffentlichtes wird genannt:** Verweise in Skills und Workflow-Entwürfen ändern sich nach der Vorschau mit, veröffentlichte Fassungen nicht. Grund: Veröffentlichte Fassungen sind unveränderlich, und der alte Name soll nicht als zweiter Skill liegen bleiben. Folge: Ein veröffentlichter Workflow findet den Skill erst wieder mit einer neuen Fassung; die Vorschau sagt das vorher.
- **D20 Workflow als Link auf den Entwurf:** `[Name](.minimap/workflows/<name>.bpmn)`. Grund: Normales Markdown, das jeder Agent öffnen kann. Folge: Der Entwurf kann weiter sein als die veröffentlichte Fassung.
- **D21 Eine Notizdatei je Skill:** `.minimap/skill-notes/<skill>.md` enthält alle Notizen untereinander. Grund: Die Notizen lesen sich auch ohne Minimap gut. Folge: Ergänzen zwei Branches Notizen, ist der Konflikt von Hand zu lösen.
- **D22 Zahlen zuerst nur für Claude Code:** Bei anderen Agenten steht „keine Daten“. Grund: Nur dort sind alle Aufrufe zählbar, bei Codex fehlten die selbst gewählten Skills. Folge: Bei Skills für mehrere Agenten steht „nur Claude Code“ dabei.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_012v81oZCBGsXscypHqNpnWi

<!-- minimap-pr: pr-idea-skill-editor-5a29ad0 -->

---
_Generated by [Claude Code](https://claude.ai/code)_

## Kommentare
