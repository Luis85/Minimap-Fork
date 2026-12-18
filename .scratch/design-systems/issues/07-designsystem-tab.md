---
stage: verify
---

# 07: Designsystem als Tab: Musterseite, Leiste und Spalte

**What to build:** Das Designsystem öffnet als Tab mit Musterseite, Leiste (Standard, „n nicht übernommen“, Zustände, „DESIGN.md öffnen“) und den Reitern „Rückmeldungen (n)“ und „Prototypen (n)“ (D7, D9, D22, D25, D29).

**Type:** task

**Blocked by:** 04, 05

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [x] Musterseite `preview.html` in der Browser-Ansicht; Rückmeldungen, Aufträge und Review wie bei jedem Prototyp (D7, D9).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · erfüllt wie beschrieben · studio
- [x] Fehlt die Musterseite: „Musterseite fehlt“ mit „Session starten …“ (D29).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Leiste mit „Standard“, „n nicht übernommen“ (öffnet „Prototypen“), „Tokens ungültig · Grund“, „Im Worktree geändert · Name“, „DESIGN.md öffnen“, „Standard für neue Prototypen“ (D22, D33).
  - Prüfung: standard · Bilder bei 1280, 1030, 700 px · studio
- [x] Reiter „Prototypen (n)“ sortiert nach Zustand mit Session und Statuswort; bei wenig Platz drei Reiter in der rechten Seitenleiste, Pfeiltasten wechseln (D25, N6).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 4 (515ec8434, 92feb33e5, 28bddc928), Prüfung am Ende. Bilder bei 1280/1030/700 px stehen noch aus.
- 2026-12-18: Ende des Laufs (implement-feature), Stand 1b68713d6. Ergebnisse, je Schritt einzeln, weil `npm run check` als Ganzes auf diesem Rechner (7 GB) am Speicher scheitert: `npm ls` und `format:check` grün; `npm test` 1870 Dateien, 18222 bestanden, 27 übersprungen (mit Lint-Regeln und Abdeckung); Typen (Hauptprozess, Oberfläche, E2E, scripts) grün; oxlint grün; ESLint auf den 161 geänderten Dateien grün (ganzes Repo braucht 6 GB, läuft in der CI); `build` und `budget` grün; `npm run quality` und `quality:change -- --base 2dacd0f12` ohne Befund; E2E fake 178 von 178 bestanden (zweimal, keine Flakes). Darum bleibt das Kriterium „`npm run check` grün“ offen, bis die CI den ganzen Lauf bestätigt. Drei Reviews (Spezifikation, Zusammenspiel, Standards) ohne P0; alle P1 behoben.

- 2026-12-18: Das Bild-Kriterium bleibt offen: In der echten App (`npm run live`, Beispielprojekt) bei etwa 1200 px Fensterbreite gesehen und mit dem Clickdummy verglichen, nicht bei den genannten Breiten. Bitte bei 1280/1030/700 px (Seitenleiste 252 px) von Hand prüfen.
