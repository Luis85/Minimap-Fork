---
stage: build
---

# 07: Speicherort einstellen

**What to build:** Unter Einstellungen › Ordner steht, in welchem Ordner die Whiteboards liegen.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 6, 9

**Anforderungen:** A11

## Abnahmekriterien

- [ ] Das Feld „Whiteboards“ steht unter Einstellungen › Ordner und wird wie die übrigen nach dem Diff in `ENVIRONMENT.md` geschrieben.
  - Prüfung: standard · Feld `whiteboards`, übriger Inhalt der Datei unverändert · manual
- [ ] Speichern und Öffnen nutzen den eingestellten Ordner; ohne Angabe oder ohne `ENVIRONMENT.md` gilt `Whiteboards/`.
  - Prüfung: standard · Datei liegt am neuen Ort · manual
- [ ] Ein Pfad außerhalb des geöffneten Ordners gilt als ungültig.
  - Prüfung: critical · Kein Schreiben nach außen · manual
- [ ] Ein neuer Ort verschiebt und löscht keine vorhandenen Dateien.
  - Prüfung: critical · Alte Dateien liegen unverändert da · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Berührt `src/shared/environment-file/`, `contract/environment-file.ts`, `EnvironmentFileFields.vue`, ADR 0038.

## Comments

- 2026-12-23: gebaut in Welle 4 (dfc2903bc, ac9bd440e), Prüfung am Ende.
