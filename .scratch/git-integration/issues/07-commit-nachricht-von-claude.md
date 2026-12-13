---
stage: build
---

# 07: Commit-Nachricht von Claude

**What to build:** Ein Knopf am Commit-Feld lässt den normalen `claude` (`claude -p`) aus dem vorgemerkten Diff eine Nachricht vorschlagen, die im Feld landet und bearbeitbar bleibt.

**Type:** task

**Blocked by:** 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Knopf ist nur aktiv, wenn Dateien vorgemerkt sind und `claude` gefunden wird; sonst sagt er als Wort, warum nicht.
- [ ] Der Vorschlag kommt von `claude -p` ohne eigene API und ohne eigenen Schlüssel; Minimap ändert keine Claude-Konfiguration.
- [ ] Während der Vorschlag läuft, steht „Wird vorgeschlagen …“ mit Abbrechen; eine schon geschriebene Nachricht wird nicht ohne Rückfrage überschrieben.

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
- 2026-12-13 (Orchestrator): gebaut in Welle 5 (`8912e4dc9`, `d49ef51ad`), Prüfung am Ende.
