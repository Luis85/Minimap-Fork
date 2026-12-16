---
title: "Release-Workflow"
description: "Ein von Hand gestarteter Workflow baut Minimap für macOS, Windows und Linux als Test-Build oder als geprüften Release-Entwurf auf GitHub."
epic: "releasing-and-publishing"
---

# Release-Workflow

Wie aus einem Stand ein veröffentlichtes GitHub-Release wird. Heute baut jeder lokal mit `--publish never`; es gibt keine Tags und keine Releases. Das Feature [Updates](../updates/spec.md) braucht die Pakete und den Update-Feed (`latest*.yml`, Blockmaps) an jedem Release.

## Gesetzt (aus dem Grilling von Updates, 2026-12-12)

- Der Workflow baut macOS, Windows und Linux parallel und lädt Pakete, `latest*.yml` und Blockmaps als **Entwurf** eines Releases hoch. Veröffentlicht wird von Hand; ein öffentliches Release ist eine eigene Entscheidung.
- Nur Pakete aus dem Release-Entwurf haben den Updater an (Kennung beim Bauen, `updates/02`).
- Volle Releases sind der Kanal für alle; Vorabversionen nur mit Einstellung. Das erste öffentliche Release erscheint als volles Release mit „Early Access“ im Titel.
- Ziele: Windows NSIS pro Benutzer, macOS `.zip` (ad hoc signiert), Linux AppImage ([ADR 0020](../../docs/adr/0020-selbst-aktualisieren-mit-electron-updater.md)).

Der Start durch einen Tag `v*` aus dem Grilling von Updates ist durch Entscheidung 2 unten ersetzt.

## Entscheidungen

Aus dem Grilling [01](issues/01-grilling-release-workflow.md), 2026-12-15.

1. **Erst Test-Build, dann Release.** Der Installer entsteht zuerst ohne Release-Ablauf als Test-Build (Ticket 02). Version, Tag und Release-Entwurf folgen danach (Ticket 04).
2. **Nur von Hand.** Der Workflow startet nur über „Run workflow“ (`workflow_dispatch`), nie durch einen Push und nie durch einen Tag.
3. **Ein Workflow, zwei Arten.** `pakete.yml` fragt beim Start nach der Art: **Test-Build** oder **Release-Entwurf**. Beide nutzen dieselben Bau-Jobs.
4. **Alle drei Plattformen.** Windows NSIS-Installer x64, macOS `.zip` für Apple silicon (ad hoc signiert, ohne Developer ID), Linux AppImage x64. Keine `.dmg`, `.deb` oder `.rpm`.
5. **Windows-Installer.** Pro Benutzer, One-Click, ohne Administratorrechte. Startmenü-Eintrag, keine Desktop-Verknüpfung. Benutzerdaten bleiben beim Deinstallieren erhalten.
6. **Prüfen, was Nutzer bekommen.** Nach dem Bau installiert Windows den Installer still (`/S`), prüft mit `check-win-package.mjs`, startet mit `smoke-win-package.mjs`, deinstalliert still und prüft, dass Programmordner und Eintrag in der Registry weg sind. macOS entpackt die `.zip` (ohne Download-Markierung; Gatekeeper bleibt eine Prüfung von Hand) und führt `check-mac-package.mjs` und `smoke-mac-package.mjs` aus. Linux startet das AppImage mit `smoke-linux-package.mjs` unter `xvfb-run`.
7. **Version im Test-Build.** Der Workflow setzt sie nur für den Bau auf `<Version aus package.json>-ci.<Laufnummer>`, etwa `0.1.0-ci.12`. `package.json` im Repository bleibt unverändert. Test-Builds haben den Updater aus.
8. **Ablage des Test-Builds.** Workflow-Artefakte mit `SHA256SUMS.txt`, kein Release, kein Tag. Eine Anleitung für Tester gibt es vorerst nicht.
9. **`appId`.** Test-Builds behalten `local.minimap`. Vor dem ersten Release-Entwurf wird sie dauerhaft geändert (Ticket 03); wer davor einen Test-Build installiert hat, deinstalliert ihn unter Windows von Hand, unter macOS beginnt die App mit leeren Einstellungen.
10. **Versionsschema.** SemVer mit `0.x`, solange Minimap Early Access ist: `0.2.0`, Korrekturen `0.2.1`, Vorabversionen `0.3.0-beta.1`.
11. **Version erhöhen.** Ein Release-PR gegen `main` erhöht die Version in `package.json`. Danach startet jemand den Release-Entwurf auf diesem Commit und gibt die Version ein. Passt sie nicht zu `package.json`, bricht der Workflow ab. Der Workflow committet nie selbst.
12. **Wer startet.** Alle Collaborators des Repositorys, ohne weitere Freigabe. Der gewählte Commit muss in `main` liegen, sonst bricht der Workflow ab.
13. **Prüfungen vor dem Release-Entwurf.** Der Workflow ruft `checks.yml` und `electron-e2e.yml` am gewählten Commit auf (`workflow_call`) und baut erst, wenn beide grün sind. Test-Builds überspringen sie und prüfen nur nach Entscheidung 6.
14. **Alles oder nichts.** Die Bau-Jobs veröffentlichen nichts (`--publish never`) und legen ihre Dateien als Artefakte ab. Ein letzter Job sammelt sie und legt erst dann den Tag `v<Version>` und den Entwurf an. Scheitert eine Plattform, auch Linux, entstehen weder Tag noch Entwurf. Ein Tag entsteht so nur für einen gelungenen Bau.
15. **Vorabversionen.** Enthält die Version einen Bindestrich, markiert der Workflow den Entwurf als Pre-release.
16. **Prüfsummen und Herkunft.** Der Entwurf trägt eine `SHA256SUMS.txt` und eine Herkunftsbescheinigung von GitHub (`actions/attest-build-provenance`), prüfbar mit `gh attestation verify`. Sie ersetzt keine Signatur.
17. **Text des Releases.** Englisch. Vorerst kein `CHANGELOG.md` (Ticket 05). Der Workflow legt einen festen Text an: Version, Hinweise zu SmartScreen und Gatekeeper, wie man Prüfsummen und Herkunft kontrolliert. Wer veröffentlicht, ergänzt den Inhalt vorher im Entwurf von Hand. Der Text erscheint später in der App (`updates/05`).
18. **Rechte.** Nur der letzte Job bekommt `contents: write` und `attestations: write` (mit `id-token: write`), alle Bau-Jobs lesen nur. Actions von Fremden werden auf einen Commit-SHA festgelegt. Signier-Secrets aus `technik/107` kommen später in eine Umgebung `release`.

## Tickets

[issues/](issues/)

- [02](issues/02-test-build-fuer-drei-plattformen.md) Test-Build für drei Plattformen
- [03](issues/03-app-id-festlegen.md) `appId` dauerhaft festlegen
- [04](issues/04-release-entwurf.md) Release-Entwurf
- [05](issues/05-changelog.md) Changelog
