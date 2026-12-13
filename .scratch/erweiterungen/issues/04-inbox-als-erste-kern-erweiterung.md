# 04: Inbox als erste Kern-Erweiterung

**What to build:** Registriert die Agent Inbox als Kern-Erweiterung mit eigenen Registrierungsdateien; ihre Dateien bleiben, wo sie sind.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Seite, Befehle, Einstellungen und Texte der Inbox kommen aus ihrer Erweiterung und verhalten sich wie vorher (bestehende Unit- und E2E-Tests grün).
- [ ] Ohne den Eintrag in der Liste startet die App ohne Inbox-Seite, -Befehl, -Einstellung und -Text, und sonst bricht nichts.
- [ ] Die Seite der Inbox wird erst geladen, wenn sie geöffnet wird.
- [ ] Die Inbox nutzt nur die API der Erweiterungen, wo diese reicht; was fehlt, ist als `unstable` in der API ergänzt und in `docs/breaking-changes.md` genannt.

## Comments
