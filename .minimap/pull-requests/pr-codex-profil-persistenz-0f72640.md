---
schema_version: 2
id: "pr-codex-profil-persistenz-0f72640"
title: "Profilspeicher hinter fachlichen Ports isolieren"
stage: "in-development"
owner: "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-21T12:53:10.631Z"
blocked_by: []
arbeitsstand: null
branch: "codex/profil-persistenz"
base: "main"
worktree: null
created_at: "2026-12-21T12:53:10.631Z"
updated_at: "2026-12-21T12:53:10.631Z"
github: null
---

# Profilspeicher hinter fachlichen Ports isolieren

`pr-codex-profil-persistenz-0f72640` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

Die Fachmodule für Einstellungen, Sitzungen, Fenster und weitere Profildaten erhalten eigene Speicherports. Dateinamen, Formate und Versionsprüfungen liegen im JSON-Adapter. Der produktive Verlauf bleibt in JSON. SQLite dient für native Sessions weiter ausschließlich der isolierten Migrationsprobe.

## Tickets

- `.scratch/architecture/issues/145-schutz.md` – Nachprüfen
- `.scratch/architecture/issues/146-grenze.md` – Nachprüfen
- `.scratch/architecture/issues/147-einstellungen.md` – Nachprüfen
- `.scratch/architecture/issues/148-verlauf.md` – Nachprüfen
- `.scratch/architecture/issues/149-fenster.md` – Nachprüfen
- `.scratch/architecture/issues/150-sitzungsvorgaben.md` – Nachprüfen
- `.scratch/architecture/issues/151-anbieter.md` – Nachprüfen
- `.scratch/architecture/issues/152-herkunft.md` – Nachprüfen
- `.scratch/architecture/issues/153-nativ.md` – Nachprüfen
- `.scratch/architecture/issues/154-migration.md` – Nachprüfen
- `.scratch/architecture/issues/155-register.md` – Nachprüfen
- `.scratch/architecture/issues/156-worktrees.md` – Nachprüfen
- `.scratch/architecture/issues/157-board.md` – Nachprüfen
- `.scratch/architecture/issues/158-ablaeufe.md` – Nachprüfen
- `.scratch/architecture/issues/159-autopilot.md` – Nachprüfen
- `.scratch/architecture/issues/160-editor.md` – Nachprüfen
- `.scratch/architecture/issues/161-inbox.md` – Nachprüfen
- `.scratch/architecture/issues/162-inbox-rechte.md` – Nachprüfen
- `.scratch/architecture/issues/163-studio.md` – Nachprüfen
- `.scratch/architecture/issues/164-forschung.md` – Nachprüfen
- `.scratch/architecture/issues/165-abschluss.md` – Nachprüfen
- `.scratch/architecture/issues/166-review.md` – unabhängige Prüfung offen

## Änderungen

```text
AppParts.profile
├── Profile → Fachmodule und IPC → JSON-Adapter
└── SupplementaryData → zusätzliche Bestände aus main

SessionMigration → isoliertes Ziel und Zwischenbestand → SQLite oder Speicherersatz
```

- [Plan](.scratch/architecture/specs/persistenz.md) und [Inventar](.scratch/architecture/specs/persistenz-inventar.md) ordnen die 38 festen und sechs dynamischen Bestände den Adaptern zu.
- Die 17 weiteren Bestände sowie Kostenbücher und Erweiterungsdaten aus main erhalten einen begrenzten Übergangszugang. Ereignisse, Arbeitsstände und die neuen Session-Felder bleiben erhalten.
- [Rezept](docs/howto/profilspeicher.md) und Grenztest sichern den Austausch einzelner Adapter.

## Prüfung

Vorher steuerten Aufrufer selbst das Lesen und Ändern der Profildateien. Jetzt prüfen gemeinsame Tests unter anderem Konflikte, verweigerte Änderungen, den letzten Schreibvorgang beim Beenden und dieselben Verläufe in JSON und im Prüfregister.

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

Zwei Fenster öffnen, getrennte Einstellungen ändern, schließen und erneut öffnen. Die Auswahl und Anordnung müssen erhalten bleiben. Eine neue Sitzung allein darf keine Migration auslösen.

## Offen

Der Umbau ist durch Rücknahme des Codes reversibel. Betroffen ist die profilweite Speicherung. Auf dem ursprünglichen Arbeitsstand bestanden lokal 15.663 Tests. Fünf E2E-Fälle lasen leere Zwischenablagen. Das Aufräumen erreichte teils die Zeitgrenze. Beide Beobachtungen stehen in testing/104 und testing/105. Die unabhängige Abnahme bleibt bei architecture/166.
