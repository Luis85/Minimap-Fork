---
schema_version: 3
id: "pr-workspace-roadmap-569-c5a7dcc"
title: "Die Roadmap im Backlog am Handy lesen (remote-control/569)"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
features:
  - "remote-control"
tickets:
  - ".scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md"
claim:
  status: "claimed"
  since: "2027-01-02T09:52:51.850Z"
blocked_by: []
arbeitsstand: null
branch: "workspace/roadmap-569"
base: "ticket/remote-control-570"
worktree: null
created_at: "2027-01-02T09:52:51.850Z"
updated_at: "2027-01-02T09:52:51.850Z"
github: null
---

# Die Roadmap im Backlog am Handy lesen (remote-control/569)

`pr-workspace-roadmap-569-c5a7dcc` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Unter **Backlog → Roadmap** zeigt das Handy, welche Freigabe für das nächste Release noch fehlt und wie viele Tickets zur Abnahme bereitliegen.

**Nutzen:** Die Liste hebt Vorschläge und Wartegründe hervor. Ein Tipp zeigt das Ziel, die Entscheidung und den Ticketstand.

**Outcome:** Wer ein Handy nur zum Lesen koppelt, kann den nächsten Schritt direkt aus den lokalen Projektdateien ablesen. Das funktioniert auch ohne Git und GitHub.

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md` · gebaut, Nachweise in Prüfung

## Von Hand prüfen

- Auf dem eigenen Handy prüfen, ob Wartegrund und Vorschlag schnell zu finden sind. Im Detailblatt die Lesbarkeit längerer Vorhaben beurteilen.

## Offen

- Dieser Entwurf baut auf #66 auf. Die Roadmap stammt aus #51, Ticket 569 aus #43. Beim Zusammenführen mit #43 gilt die hier festgehaltene Layoutentscheidung.
- Die Ansicht liest den Stand beim Öffnen und bei „Roadmap neu laden“. Ordnen und Freigeben gehören in spätere Schritte.
- Der Test läuft unter Linux in einer zweiten Electron-Instanz mit Beispieldaten. Ein physisches Handy steht noch aus.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Die vorhandene Operation `roadmap.read` liefert die Daten über das Gerätetor. Der Lesezugriff verwendet die Kennung des gewählten Projekts. Beim Projektwechsel wird eine laufende Anfrage abgebrochen.
- `Release` und `Wartet auf` stehen als eigene Felder am Vorhaben für 0.1.0. Nur der Releaseplan bestimmt den Umfang.
- Bei offenen Releases zählen die Spalten dieselben Tickets wie der Fortschrittsbalken. Die Abnahme umfasst alle Prüfspalten. Archivierte offene Tickets fallen heraus.
- Bei Vorhaben ohne Release zeigen die Details den Bestand einschließlich älterer Tickets. Ein fehlender Releaseplan bleibt sichtbar.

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

## Kommentare
