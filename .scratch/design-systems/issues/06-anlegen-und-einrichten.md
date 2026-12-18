---
stage: verify
---

# 06: Designsysteme anlegen, importieren, duplizieren und einrichten

**What to build:** Plus mit „Aus Beschreibung“, „Aus dem Projekt ableiten“ (Dialog „Neue Session“ mit Ort und Startauftrag), „DESIGN.md importieren“, „Duplizieren“ und „DESIGN.md einrichten“ mit „Am Ort verknüpfen“ (D8, D13, D21, D29, D35).

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [x] „Aus Beschreibung“ und „Aus dem Projekt ableiten“ öffnen „Neue Session“ mit Name, Ort und Startauftrag aus dem Katalog; der Auftrag folgt Name und Beschreibung, bis er von Hand geändert ist („angepasst“) (D8, D21).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · Startauftrag nennt Pfad und Regeln · studio
- [x] Importieren aus derselben Liste wie „Nicht eingerichtet“ plus „Andere Datei …“ (nativer Dialog); Name aus dem Frontmatter vorbelegt (D8).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · erfüllt wie beschrieben · manual
- [x] Duplizieren kopiert `DESIGN.md` und Musterseite, Name „<Name> (Kopie)“; keine Session (D29).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · erfüllt wie beschrieben · manual
- [x] „DESIGN.md einrichten“ mit „Am Ort verknüpfen“ (vorgewählt) oder „Als Kopie importieren“ (D13).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · verknüpft schreibt nur den Verweis · manual
- [x] Kein Weg startet ungefragt eine Session; keine Änderung an der Claude-Code-Konfiguration (D21, D29).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: review · erfüllt wie beschrieben · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 4 (6350b6900, 32ce60d7e, 1e736e776), Prüfung am Ende. Offen: „Session starten …“ bei fehlender Musterseite (07) nutzt noch den allgemeinen Prototyp-Auftrag statt des Designsystem-Startauftrags.
- 2026-12-18: Ende des Laufs (implement-feature), Stand 1b68713d6. Ergebnisse, je Schritt einzeln, weil `npm run check` als Ganzes auf diesem Rechner (7 GB) am Speicher scheitert: `npm ls` und `format:check` grün; `npm test` 1870 Dateien, 18222 bestanden, 27 übersprungen (mit Lint-Regeln und Abdeckung); Typen (Hauptprozess, Oberfläche, E2E, scripts) grün; oxlint grün; ESLint auf den 161 geänderten Dateien grün (ganzes Repo braucht 6 GB, läuft in der CI); `build` und `budget` grün; `npm run quality` und `quality:change -- --base 2dacd0f12` ohne Befund; E2E fake 178 von 178 bestanden (zweimal, keine Flakes). Darum bleibt das Kriterium „`npm run check` grün“ offen, bis die CI den ganzen Lauf bestätigt. Drei Reviews (Spezifikation, Zusammenspiel, Standards) ohne P0; alle P1 behoben.

