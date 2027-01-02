---
schema_version: 3
id: "pr-integration-release-auf-main-7ff4dae"
title: "Inhalt von Release 0.1.0 (#428) nach main übernehmen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T20:00:11.000Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "integration/release-auf-main"
base: "main"
worktree: null
created_at: "2027-01-01T20:00:11.000Z"
updated_at: "2027-01-01T20:00:11.000Z"
github: null
---

# Inhalt von Release 0.1.0 (#428) nach main übernehmen

## Worum es geht

**Was:** Der ganze Inhalt des Release-Entwurfs #428 kommt nach `main`. Dazu kommen vier kleine Korrekturen, damit `main` wieder grün ist.

**Nutzen:** Alle bauen ab jetzt auf einem gemeinsamen Stand. Updates, Feedback als Issue, Pakete und mehrere Behebungen gegen Datenverlust warten nicht mehr auf den Release.

**Outcome:** Forks und Pull Requests gehen nur noch gegen `main`, und #428 hält nur noch fest, was für die Veröffentlichung von 0.1.0 zu entscheiden ist.

Kein Bild: Die Oberfläche ist die aus #428.

**Vorhaben:** neben der Roadmap

**Veröffentlicht wird damit nichts.** Umfang und Zeitpunkt von 0.1.0 bleiben in #428 offen und brauchen den Repo-Owner.

## Was drin ist

1. `c1e410b8b5`, der unveränderte Stand von #428, per Merge und ohne Konflikt. Auf beiden Seiten geändert waren im Quelltext nur `workflow-writes.ts`, `define-operation.ts` und die beiden `i18n/index.ts`.
2. Erweiterungen starten auch, wenn der Ordner während des Hochfahrens aufgeht (erweiterungen/102).
3. Der Studio-Test und die Update-Probe warten auf Arbeit im Hintergrund.
4. `directory.ts` hält wieder die Grenze von 400 Zeilen. Daran war ESLint auf `main` rot.
5. Die „Probe Entfernen (inbox)“ kennt den Testhelfer des Servers (testarchitektur/124).

## Von Hand prüfen

- Ein vorhandenes Profil an einer Kopie öffnen: Chats, Einstellungen und gekoppelte Geräte sind da.
- Einen Chat löschen: Die übrigen bleiben vollständig.
- Eine Nachricht mit Datei senden und sofort weiterschreiben: Text und Datei bleiben im Feld.

## Offen

- testarchitektur/125: Ein Test der Projektkarte war unter Windows einmal rot. Er liegt schon in `main`, die Ursache ist nicht geklärt.
- Das Update gegen ein echtes GitHub-Release ist nicht geprüft (updates/07).

## Prüfung

- [ ] Volle CI auf dem letzten Commit, auch Windows, macOS, Update-Probe und Probe Entfernen
- [ ] Unabhängige Durchsicht der Zusammenführung
