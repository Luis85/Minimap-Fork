---
schema_version: 3
id: "pr-arbeit-codex1-agent-avatare-e4924b1"
title: "Agenten mit Initialen, neun Avataren oder eigenem Bild kennzeichnen"
stage: "in-review"
assignees: []
collaborators: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "arbeit/codex1-agent-avatare"
base: "main"
worktree: null
created_at: "2027-01-02T11:34:21.177Z"
updated_at: "2027-01-02T11:34:21.177Z"
features:
  - "agent-inbox"
tickets:
  - ".scratch/agent-inbox/issues/74-agentenbilder.md"
github: null
---

# Agenten mit Initialen, neun Avataren oder eigenem Bild kennzeichnen

`pr-arbeit-codex1-agent-avatare-e4924b1` · [Fork #65](https://github.com/Luis85/Minimap-Fork/pull/65) · Stufe: in-review

## Worum es geht

Agenten erhalten auf Desktop und Handy ein Profilbild. Standardmäßig erscheinen ihre Initialen. Wer möchte, wählt eines von neun Motiven oder ein eigenes Foto.

Die Bilder helfen, gleichnamige Agenten im Posteingang und in Gruppenchats zu unterscheiden. Die Auswahl soll nach dem erneuten Öffnen des Projekts auf beiden Geräten sichtbar bleiben.

![Die neun verfügbaren Motive](https://raw.githubusercontent.com/Luis85/Minimap-Fork/6a386000df65cdc5f60cabfca8be6ee64855f607/src/renderer/src/agent-avatars/agents.webp)

**Vorhaben** · Agent Inbox

## Tickets

- `.scratch/agent-inbox/issues/74-agentenbilder.md` · Die Anzeige vor jeder Session bleibt bei remote-control/282.

## Von Hand prüfen

- Auf dem Rechner ein Profilbild auswählen und das Profil am gekoppelten Handy öffnen.
- Am Handy ein Foto auswählen und nach dem Speichern am Rechner zurück auf Initialen wechseln.

## Offen

Das Bild steht im Projektprofil und ist für Personen mit Lesezugriff sichtbar. Es zählt zum Größenlimit der Profildatei von 64 KiB.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Beide Oberflächen verwenden dieselbe Bildauswahl. Vorhandene lokale Symbole bleiben erhalten.
- Fotos bis 10 MiB werden lokal quadratisch zugeschnitten und ohne EXIF als JPEG mit maximal 12 KiB einschließlich Datenpräfix gespeichert.
- Während der Umwandlung wartet das Speichern. Eine spätere Auswahl hat Vorrang.
- Profilbilder ändern weder Rollenfreigaben noch laufende Zustellungen.
- Das Projekt-Kit kennt das optionale Profilfeld.

</details>

## Prüfung

<details>
<summary>Lokale Prüfungen und CI</summary>

- [x] `npm run check:push -- --basis=685dfd106f`
- [x] `npm run quality:change -- --base 685dfd106f` ohne gemessene Coverage
- [x] Gezielte Typprüfungen für Oberfläche und Kern
- [x] Profilfenster und Bildauswahl nach der Aufteilung erneut getestet
- [x] [CI auf dem letzten Commit](https://github.com/Luis85/Minimap-Fork/actions/runs/53283670555)

</details>

## Kommentare

Geprüfter Code im Fork auf `b82e7db57a`. Die Verknüpfung zum Hauptprojekt bleibt bis zum dortigen PR offen.
