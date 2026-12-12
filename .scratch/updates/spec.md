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

Noch keine; sie entstehen im Grilling ([01](issues/01-grilling-updates.md)).

## Tickets

[issues/](issues/)
