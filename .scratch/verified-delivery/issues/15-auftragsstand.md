---
stage: build
---

# 15: Ursprünglichen Auftrag beim Start sichern

**What to build:** Die vereinbarten Anforderungen und die freigegebene Entwurfsfassung für spätere Vergleiche versioniert im lokalen Prüfverlauf festhalten.

Plan: [Prüfen und Abnehmen](../spec.md), Q33, Q43. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Beim Start der Umsetzung aus Board oder Autopilot den bestätigten Auftrag vor dem ersten Schreibzugriff einmalig festhalten. Pro Umgebung, Ticket und Umsetzungsbeginn Kriterien, Beschlüsse, Referenzen, Commit und Inhaltshashes zuordnen. Eine Nacharbeit überschreibt das Original nicht.
- [ ] Nur zugängliche Projektquellen über bestehende Ports lesen. Fehlt bei Altbeständen der ursprüngliche Stand, dies kenntlich machen. Den heutigen Stand nicht rückdatieren.
- [ ] Eine reine Vergleichsfunktion unterscheidet ergänzt, entfernt und geändert. Wiederholte Überschriften oder mehrdeutige Zuordnungen erfordern Klärung.
- [ ] Fixtures für zwei Ticketfassungen, Startwiederholung, fehlenden Prototyp und zwei Nacharbeiten belegen die Unveränderlichkeit.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 602215cd9, a1634ded2 · gebaut in Welle 2, Prüfung am Ende.
