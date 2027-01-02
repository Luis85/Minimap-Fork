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
  - ".scratch/agent-inbox/issues/76-agentenbilder.md"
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

- `.scratch/agent-inbox/issues/76-agentenbilder.md` · Die Anzeige vor jeder Session bleibt bei remote-control/282.

## Von Hand prüfen

- Auf dem Rechner ein Profilbild auswählen und das Profil am gekoppelten Handy öffnen.
- Am Handy ein Foto auswählen und nach dem Speichern am Rechner zurück auf Initialen wechseln.

## Offen

Das Bild steht im Projektprofil und ist für Personen mit Lesezugriff sichtbar. Es zählt zum Größenlimit der Profildatei von 64 KiB. Der Wechsel zwischen Rechner und echtem Handy steht als manuelle Abnahme aus.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Unbekannte Bilder bleiben beim Bearbeiten erhalten, bis jemand ein anderes Bild oder bewusst die Initialen wählt. Vor der Anzeige prüft Minimap die JPEG-Maße.
- Das Handy zeigt Listen sofort, lädt Fotos mit den Leserechten der Liste nach und leert den Bildspeicher beim Abmelden.
- Beide Oberflächen verwenden dieselbe Bildauswahl. Vorhandene lokale Symbole bleiben erhalten.
- Fotos bis 10 MiB werden lokal quadratisch zugeschnitten und ohne EXIF als JPEG mit maximal 12 KiB einschließlich Datenpräfix gespeichert.
- Während der Umwandlung wartet das Speichern. Eine spätere Auswahl hat Vorrang.
- Profilbilder ändern weder Rollenfreigaben noch laufende Zustellungen.
- Das Projekt-Kit kennt das optionale Profilfeld.

</details>

## Prüfung

<details>
<summary>Lokale Prüfungen und CI</summary>

- [x] `npm run check:push -- --basis=a227000502`
- [x] `npm run quality:change -- --base a227000502` ohne gemessene Coverage
- [x] Gezielte Typprüfungen für Oberfläche und Kern
- [x] Profilfenster und Bildauswahl nach der Aufteilung erneut getestet
- [x] [Erster vollständiger Linux-Lauf vor der Nacharbeit](https://github.com/Luis85/Minimap-Fork/actions/runs/53283670555)

</details>

## Kommentare

Erster grüner PR-Lauf auf `b82e7db57a`. Die Nachprüfung umfasst zusätzlich Bildgrenzen, ungültige Felder, Symbolwahl und den Abruf am Handy. Die Verknüpfung zum Hauptprojekt bleibt bis zum dortigen PR offen.
