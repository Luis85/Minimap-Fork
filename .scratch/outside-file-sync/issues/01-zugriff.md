---
stage: build
---

# 01: Externe Quellen freigeben und Ziele begrenzen

**What to build:** Eine interne Schnittstelle für Import & Sync mit geprüften Lese- und Schreibrechten bereitstellen.

**Type:** task

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Nur bewusst ausgewählte externe Dateien und Ordner erhalten eine Lesefreigabe. Ein fremder Pfad aus einem Workflow, IPC-Aufruf oder Profil genügt nicht.
- [ ] Ziele bleiben auch bei Pfadwechseln, absoluten Teilpfaden, .., Symlinks und Junctions innerhalb der aktiven Umgebung. Quelle und Ziel dürfen nicht ineinander liegen.
- [ ] Tests prüfen ungültige Valibot-Eingaben, abgelaufene Freigaben, Umgebungswechsel und geschlossene Fehlergründe. Kein Aufruf schreibt in die Quelle.

## Comments
