---
title: "Updates"
description: "Minimap erkennt ein neues Release auf GitHub und aktualisiert sich selbst, ohne laufende Sessions zu gefährden."
epic: "releasing-and-publishing"
---

# Updates

Wird auf GitHub ein neues Release von Minimap veröffentlicht, erfährt die installierte App davon und kann sich selbst aktualisieren. Heute gibt es keine Aktualisierung aus der App: Updates gehen nur von Hand (`git pull`, `npm run install-app`, siehe `technik/02`).

## Ausgangslage

- Pakete: electron-builder 27 (`electron-builder.yml`), macOS arm64 als `dir`-Ziel (keine `.dmg`, keine `.zip`), Windows x64 als `--dir`, Linux als `dir` und AppImage. Alle Builds mit `--publish never`.
- Signieren: macOS ad hoc, ohne Hardened Runtime und Notarisierung; Windows unsigniert. Die Entscheidung steht in `technik/107` aus und bestimmt, was ein Auto-Update auf macOS überhaupt kann.
- Veröffentlichung: `release/02` (Pakete auf GitHub Releases mit SHA256) und `release/01` (Release-Stand) sind offen.
- Version: `package.json` trägt `0.1.0`; es gibt noch keine Tags und keine Releases.

## Entscheidungen

Aus dem Grilling ([01](issues/01-grilling-updates.md)), Runde 1, 2026-12-12.

1. **Umfang.** Die App lädt ein Update im Hintergrund und installiert es beim Neustart. Sie startet nie von selbst neu.
2. **macOS ohne Entwicklerkonto.** Squirrel.Mac verlangt dieselbe Signatur wie die installierte App; ad hoc signiert scheitert das. Solange `technik/107` nicht anders entscheidet, bleibt macOS ad hoc und bekommt nur den Hinweis auf die neue Version mit Link zum Release. Windows und Linux (AppImage) aktualisieren sich selbst. Mit Developer ID bekommt macOS denselben Weg. Kein eigener Updater, der die `.app` tauscht.
3. **Mechanismus.** `electron-updater` mit dem GitHub-Provider. Jeder Release-Build legt `latest*.yml` und Blockmaps ans Release. Die Ziele ändern sich: Windows bekommt einen NSIS-Installer, macOS eine `.zip`, Linux behält das AppImage.
4. **Kanal.** Angeboten werden nur volle GitHub-Releases; Vorabversionen nur mit einer Einstellung „Vorabversionen einbeziehen“. Das erste öffentliche Release (Early Access, `release/01`) erscheint darum als volles Release mit „Early Access“ im Titel, nicht als Pre-release.
5. **Wann prüfen.** Beim Start und danach alle 6 Stunden, dazu „Nach Updates suchen …“ im App-Menü. Das automatische Prüfen lässt sich abschalten (jede Prüfung fragt GitHub an); voreingestellt ist es an.
6. **Anzeige.** Ein ruhiger Eintrag mit Wort und Version („Update bereit · 0.2.0“), ein Klick zeigt Details und Release-Notes. Keine Systembenachrichtigung, kein Dialog.
7. **Installieren bei laufender Arbeit.** Das Update installiert sich beim nächsten normalen Beenden (`autoInstallOnAppQuit`) oder sofort über „Neu starten und aktualisieren“. Dieser Knopf geht durch die vorhandene Rückfrage beim Beenden: laufende Sessions und Terminals mit Status als Wort, Abbrechen möglich.

## Tickets

[issues/](issues/)
