---
stage: build
---

# 21: Schnellstart und portable Vorlagen anschließen

**What to build:** Split-Button, konfigurierbare Befehle und die drei Vorlagentypen an denselben Startweg anbinden.

**Type:** task

**Blocked by:** 20

**Status:** ready-for-agent

[Grundlage](../specs/bedienung.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Bestehende Tastenkürzel und alte Vorlagen funktionieren. Ein nicht erfüllbares Profil startet keinen Prozess.
- [ ] Zielwechsel erhält Kontext und zeigt Rechteunterschiede. Keine Vorlage wird ohne ausdrückliches Speichern geändert.

## Comments

12. Dezember 2026 · Gesamtlauf 321d89bb3, `npm run check` im Schritt `npm test` mit 8.779 bestandenen und zwei fehlgeschlagenen Tests, 34 übersprungen. `tests/unit/main/setup/setup.test.ts` meldete „Test timed out in 5000ms“ beim Anlegen der Startvorlagen. e23b59ea4 trennt Vorbereitung und Prüfung, alle 17 Fälle des Einzeltests bestanden. `tests/unit/main/agent-inbox/delivery-crash.test.ts` meldete bei `permission:torn-approval` „AssertionError: expected '' to contain 'Persistenzgrenze erreicht'“. Dieselbe Fehlermeldung trat im nativen Ausgangsprojekt auf. Keine Zusage zu nicht bestätigten Zustellungen.

12. Dezember 2026 · 22a0139e0 gleicht die wirksame Vorgabe vor dem Schnellstart ab. Sieben Fälle scheiterten vor der Korrektur. Alle 81 Tests der sechs betroffenen Dateien und 40 nach der Aufteilung bestanden. Ein Schnellstart mit ungeklärter Auswahl öffnet den Dialog.

12. Dezember 2026 · Welle 8, 6e1a58941. 217 gezielte Tests in 18 Dateien. Die Zusammenführung der Vorgaben mit Ticket 22 folgt im gemeinsamen Prüflauf.
