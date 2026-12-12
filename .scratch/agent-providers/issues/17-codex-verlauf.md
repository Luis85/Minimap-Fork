---
stage: build
---

# 17: Externe Gespräche und Verlauf einbinden

**What to build:** Bestätigte Speicherbereiche seitenweise und ohne Übernahme abgleichen und die gemeinsame Leseansicht nutzen.

**Type:** task

**Blocked by:** 04, 14, 16

**Status:** ready-for-agent

[Grundlage](../specs/codex.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Externe Quelle, Besitzer und Konto sind getrennt. Nur passende Ordner erscheinen, doppelte Quellen werden sicher abgeglichen.
- [ ] Lesen startet keinen Turn. Eine fehlende Seite löscht nichts. Native und externe Nachrichten, Werkzeuge, Fehler und Freigaben sind mit Fixtures abgedeckt.

## Comments

12. Dezember 2026 · Welle 7, f72afd9e0. Tests für Adapter, IPC und Oberfläche mit Fakes. Nur explizites Lesen im schon verbundenen isolierten Chatprofil. Kein automatischer Zugriff auf das reguläre CLI-, IDE- oder Desktop-Profil. Gemeinsame Prüfung folgt.
