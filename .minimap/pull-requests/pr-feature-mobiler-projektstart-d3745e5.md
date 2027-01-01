---
schema_version: 3
id: "pr-feature-mobiler-projektstart-d3745e5"
title: "Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen"
stage: "design"
claim:
  status: "claimed"
  since: "2027-01-01T11:47:40.070Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/mobiler-projektstart"
base: "main"
worktree: ".claude/worktrees/feature-mobiler-projektstart"
created_at: "2027-01-01T11:47:40.070Z"
updated_at: "2027-01-01T13:32:06.930Z"
github:
  number: 28
  url: "https://github.com/Luis85/Minimap-Fork/pull/28"
  node_id: "PR_kwDOWhOD9c8AAAABcEmc8A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:design"
    - "claimed"
  milestone: null
  head_sha: "cd6c548118a299623d9b4951a8df3f28ae39e6f8"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 22
    failing_names: []
  additions: 762
  deletions: 0
  changed_files: 7
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T11:56:01Z"
  updated_at: "2027-01-01T13:25:47Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T13:32:06.930Z"
features:
  - "remote-control"
---

# Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen

`pr-feature-mobiler-projektstart-d3745e5` · [#28](https://github.com/Luis85/Minimap-Fork/pull/28) · Stufe: design

## Worum es geht

**Was:** Nach der Projektwahl auf dem Handy kann ich direkt schreiben, einen Chat fortsetzen oder einen offenen Pull Request ansehen. Beim ersten Öffnen des Tages zeigt Minimap je Projekt und Gerät einen kurzen Überblick aus belegten Projektdaten.

**Nutzen:** Wer schon eine Aufgabe hat, kann sie direkt eingeben. Wer Orientierung braucht, sieht den letzten Stand und einen begründeten nächsten Schritt.

**Outcome:** Wir nehmen an, dass der erste Auftrag ohne Umweg über eine Agentenliste gelingt. Im Durchlauf sollen auch zwei Chats desselben Agenten eindeutig unterscheidbar bleiben.

```mermaid
flowchart TD
    P[Projekt öffnen] --> S[Chat mit freier Eingabe]
    S -. einmal am Tag .-> T[Tagesüberblick aus Projektdaten]
    S --> N[Idee oder Aufgabe schreiben]
    S --> F[Chat fortsetzen]
    S --> R[Offenen PR ansehen]
    R -. auf Wunsch als Bezug .-> N
    N --> A[Erstes Senden bindet den Agenten]
    F --> B[Verlauf und Owner bleiben]
```

**Vorhaben:** Von unterwegs weiterarbeiten

[Überblick](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart.md) · [Bildschirm](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/bildschirm.md) · [Anwendungsfälle](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/anwendungsfaelle.md) · [Datenmodell](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md) · [Architektur](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md) · [Datenflüsse](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenfluesse.md)

**Session-Modell im Review**

- Der [Owner](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#owner-teilnehmer-und-zuordnung) steht beim ersten angenommenen Auftrag fest. Ohne Auswahl ist es Minimap.
- [Teilnehmer](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#ab-wann-zählt-ein-agent-als-teilnehmer) wie Noah erscheinen ab bestätigtem Beitritt zu diesem Chat, auch vor ihrer ersten Nachricht.
- [Neue Zuordnungen](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#wann-ist-eine-zuordnung-sinnvoll) sind nur bei Minimap als Owner möglich. Bisherige Zuordnungen bleiben sichtbar und lösbar.
- Die [Hierarchie](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#hierarchie-der-agenten) verbindet Agenten über `reports_to`. Mia kann an Noah berichten und Owner mehrerer eigener Chats sein.

Der [Abgleich mit dem Session-Dienst](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md#abgleich-mit-pr-30) enthält die [Rückfrage zur Lesesicht](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281376555), unseren [Hinweis zum Startweg](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282001375) und die [Bestätigung aus PR 30](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282154510) zu [PR 32](https://github.com/Luis85/Minimap-Fork/pull/32).

## Tickets

Designentwurf ohne Umsetzungstickets. Die referenzierten Arbeiten an Sessions, Composer und Remote Control bleiben eigenständig.

## Von Hand prüfen

- Nordlicht zuerst am Rechner, dann auf dem iPhone und dort ein zweites Mal öffnen. Einmal täglich Fakten sehen, erst auf Nachfrage die ausführliche Zusammenfassung vom Agenten erhalten.
- Einen Auftrag schreiben, bevor der Überblick vorliegt. Der ruhende Composer hat eine Zeile.
- Einen Minimap-Chat bei Mia öffnen und antworten. Danach die Zuordnung lösen. Der bisherige Owner und der Verlauf bleiben erhalten.
- Im Menü eines Mia-Chats fehlt „An einen Agenten hängen“. Hat der Chat eine alte Ablage bei Noah, lässt sich nur diese lösen. Mia bleibt Owner.
- Noah zu „Mobile Suche“ einladen. Die Teilnehmerliste vor und nach der Bestätigung vergleichen, solange er noch nichts geschrieben hat. Mias zweiten Chat zur Kontrolle öffnen.
- Mia berichtet erst an Noah, später an Lea. Was ändert sich in den beiden Chats, wenn nur Noah einem davon beigetreten ist?
- Einen PR nur ansehen und anschließend die Variante mit bewusst gewähltem Bezug durchspielen.
- Die Bestätigung nach dem ersten Senden unterbrechen. Wie erkennt man, ob der Chat schon existiert?

## Offen

- Im [Designreview](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md#offene-designfragen) sind unter anderem die sichere Zuordnung von Fäden zu Sessions, der Tagesvermerk und der Arbeitsort bei PR-Bezug zu klären.
- Die Ausgestaltung des aktiven Composers wird getrennt bearbeitet.
- Die Freigaben für Konzept und Software-Design stehen aus. Keine Umsetzung und keine Übergabe an den Autopiloten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Drei Textskizzen für den ersten Aufruf, die Rückkehr und ein leeres Projekt.
- Zwölf Anforderungen mit sechs Alltagssituationen und 21 Gegenproben.
- Minimap zeigt Fakten sofort. Eine ausführliche Zusammenfassung erstellt ein Agent nur auf ausdrückliche Anfrage.
- Session mit festem Owner nach ADR 0066 und 0067. Beteiligung und lösbare Zuordnung zur Anzeige bleiben davon getrennt.
- Lese- und Schreibwege für Menschen und Agenten mit Rechteprüfung und Wiederaufnahme.
- Ausschließlich Dokumentation und PR-Akte. Anwendung, Schnittstellen und Daten bleiben unverändert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- `npm run wertstrom:spur -- .scratch/remote-control/specs/projektstart.md` erfasst zwölf Anforderungen. Die Zuordnung zu Umsetzungstickets und die Freigaben bleiben offen.
- 45 bestehende Tests zur Zuordnung, 49 zur Inbox und 33 zu Profilen und Zustellung bestanden. Ein Test für lange Nachrichten überschritt im parallelen Lauf das Zeitlimit. Mit einem Testprozess bestanden alle 49 Inbox-Tests mit unverändertem Zeitlimit. F18 bis F27 sind Prüffälle für den Entwurf.
- Die Links, sieben Diagramme und die Zuordnung aller 27 Anwendungsfälle zu den Anforderungen sind am Entwurf geprüft.
- Laufende [Prüfungen des Drafts](https://github.com/Luis85/Minimap-Fork/pull/28/checks). Ein Produkttest auf dem iPhone gehört nicht zu diesem Entwurf.

</details>

<!-- minimap-pr: pr-feature-mobiler-projektstart-d3745e5 -->

## Kommentare

- 2027-01-01 · Luis85 · Fortgesetzt in der Stufe `design`. Owner, Teilnehmer und nachträgliche Zuordnung im Datenmodell getrennt. [Abgleich zu sessions/105](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281376555) angefragt. Keine Übergabe an die Umsetzung.
- 2027-01-01 · Luis85 · Neue Zuordnungen auf Chats mit Standard-Owner `minimap` begrenzt. Bestehende Ablagen bleiben sichtbar und lösbar. F21 bis F23 beschreiben die Prüfung im Entwurf.
- 2027-01-01 · Luis85 · Teilnahme ab bestätigtem Beitritt zur konkreten Session festgelegt. F19 und F24 prüfen die Anzeige vor dem ersten Beitrag und nach einem Austritt.
- 2027-01-01 · Luis85 · `reports_to` als Beziehung zwischen Agenten ergänzt. Die Auswirkungen auf bestehende Chats und die Grenzen der Hierarchie stehen in F25 bis F27. [Gerätestart über das Tor bestätigt](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282154510).
