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
updated_at: "2027-01-01T14:44:31.472Z"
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
  head_sha: "34d653d0526b5b1abf282c658dc0f7ae000b9116"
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
  additions: 879
  deletions: 0
  changed_files: 7
  commits: 8
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T11:56:01Z"
  updated_at: "2027-01-01T14:08:50Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T14:44:31.472Z"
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
- Die [Hierarchie](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#hierarchie-der-agenten) erlaubt mehrere direkte Leitungen über `reports_to`. Mia berichtet fachlich an Noah und organisatorisch an Lea. Beide erhalten dadurch weder Nachrichten noch Zugriff auf Mias Chats.
- [Mia fragt Noah](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenfluesse.md#bericht-an-einen-agenten) aus „Mobile Suche“. Fehlt ein Zielchat, schlägt Minimap [„Rückfrage zu Mobile Suche“](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/bildschirm.md#eine-rückfrage-an-noah) vor und startet ihn erst nach Freigabe mit Mias Bericht. Noahs [Antwort](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/datenmodell.md#rückweg-einer-antwort) erscheint bei der Frage, auch wenn am iPhone inzwischen ein anderer Chat offen ist.

Der [Abgleich mit dem Session-Dienst](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md#abgleich-mit-pr-30) enthält die [Rückfrage zur Lesesicht](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281376555), unseren [Hinweis zum Startweg](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282001375) und die [Bestätigung aus PR 30](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282154510) zu [PR 32](https://github.com/Luis85/Minimap-Fork/pull/32).

## Tickets

Designentwurf ohne Umsetzungstickets. Die referenzierten Arbeiten an Sessions, Composer und Remote Control bleiben eigenständig.

## Von Hand prüfen

- Nordlicht zuerst am Rechner, dann auf dem iPhone und dort ein zweites Mal öffnen. Einmal täglich Fakten sehen, erst auf Nachfrage die ausführliche Zusammenfassung vom Agenten erhalten.
- Einen Auftrag schreiben, bevor der Überblick vorliegt. Der ruhende Composer hat eine Zeile.
- Einen Minimap-Chat bei Mia öffnen und antworten. Danach die Zuordnung lösen. Der bisherige Owner und der Verlauf bleiben erhalten.
- Im Menü eines Mia-Chats fehlt „An einen Agenten hängen“. Hat der Chat eine alte Ablage bei Noah, lässt sich nur diese lösen. Mia bleibt Owner.
- Noah zu „Mobile Suche“ einladen. Die Teilnehmerliste vor und nach der Bestätigung vergleichen, solange er noch nichts geschrieben hat. Mias zweiten Chat zur Kontrolle öffnen.
- Nur Mias fachliche Leitung von Noah auf Sam ändern. Lea bleibt organisatorisch zuständig. Noah bleibt Teilnehmer seines bisherigen Chats. Sam erhält keinen Zugriff.
- Eine Blockade und danach einen erlaubten Bericht an Noah durchspielen. Ausschließlich der gezielte Bericht wird zugestellt. Lea erhält keine Kopie.
- Noah hat schon zwei andere Chats. Den Vorschlag für die Rückfrage erst abbrechen, dann freigeben. Vor dem Eintreffen der Antwort zum CSV-Chat wechseln und die Verbindung trennen. Die Antwort muss einmal bei Mias Bericht stehen und der CSV-Entwurf erhalten bleiben.
- Einen PR nur ansehen und anschließend die Variante mit bewusst gewähltem Bezug durchspielen.
- Die Bestätigung nach dem ersten Senden unterbrechen. Wie erkennt man, ob der Chat schon existiert?

## Offen

- Im [Designreview](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart/architektur.md#offene-designfragen) sind unter anderem die sichere Zuordnung von Fäden zu Sessions, der Tagesvermerk, der Arbeitsort bei PR-Bezug und die Bindung der Freigabe an den neu gestarteten Noah-Chat zu klären.
- Die Ausgestaltung des aktiven Composers wird getrennt bearbeitet.
- Die Freigaben für Konzept und Software-Design stehen aus. Keine Umsetzung und keine Übergabe an den Autopiloten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Textskizzen für den ersten Aufruf, die Rückkehr, ein leeres Projekt und die Rückfrage an Noah.
- Dreizehn Anforderungen mit sechs Alltagssituationen und 26 Gegenproben.
- Minimap zeigt Fakten sofort. Eine ausführliche Zusammenfassung erstellt ein Agent nur auf ausdrückliche Anfrage.
- Session mit festem Owner nach ADR 0066 und 0067. Beteiligung und lösbare Zuordnung zur Anzeige bleiben davon getrennt.
- Lese- und Schreibwege für Menschen und Agenten mit Rechteprüfung und Wiederaufnahme.
- Ausschließlich Dokumentation und PR-Akte. Anwendung, Schnittstellen und Daten bleiben unverändert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [Prüfungen zum Entwurf](https://github.com/Luis85/Minimap-Fork/pull/28/checks) und lokaler Nachweis in der PR-Beschreibung.
- F30 bis F32 beschreiben die erste Freigabe, die Zuordnung der Antwort und den Widerruf vor Zustellung. Die fachlichen Freigaben bleiben offen.

</details>

<!-- minimap-pr: pr-feature-mobiler-projektstart-d3745e5 -->

## Kommentare

- 2027-01-01 · Luis85 · Fortgesetzt in der Stufe `design`. Owner, Teilnehmer und nachträgliche Zuordnung im Datenmodell getrennt. [Abgleich zu sessions/105](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281376555) angefragt. Keine Übergabe an die Umsetzung.
- 2027-01-01 · Luis85 · Neue Zuordnungen auf Chats mit Standard-Owner `minimap` begrenzt. Bestehende Ablagen bleiben sichtbar und lösbar. F21 bis F23 beschreiben die Prüfung im Entwurf.
- 2027-01-01 · Luis85 · Teilnahme ab bestätigtem Beitritt zur konkreten Session festgelegt. F19 und F24 prüfen die Anzeige vor dem ersten Beitrag und nach einem Austritt.
- 2027-01-01 · Luis85 · `reports_to` als Beziehung zwischen Agenten ergänzt. Die Auswirkungen auf bestehende Chats und die Grenzen der Hierarchie stehen in F25 bis F27. [Gerätestart über das Tor bestätigt](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282154510).
- 2027-01-01 · Luis85 · Mehrere gleichzeitige direkte Berichtslinien je Agent festgelegt. Die Hierarchie dient der Orientierung und löst keine Nachricht oder Rechtevergabe aus. F25 bis F29 decken die Entscheidung ab.
- 2027-01-01 · Luis85 · A13 und F30 bis F32 ergänzt. Ohne festgelegtes Ziel schlägt Minimap einen eigenen Chat mit Noah vor. Erst nach Freigabe startet er mit Mias Bericht. Eine Antwort läuft über die Post zum Bericht zurück. Ein längeres Gespräch gehört in die Inbox.
