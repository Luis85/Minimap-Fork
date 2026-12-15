---
stage: build
---

# 26: Technischen Schreibschutz für Review durchsetzen

**What to build:** Eine prüfbare Startbedingung für die unabhängige Review bereitstellen. Ein Prompt allein genügt nicht.

Plan: [Prüfen und Abnehmen](../spec.md), Q4, Q39, Q74. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Vor dem Start die tatsächlich verfügbaren Rechte des Providers prüfen. Das Profil read-only aus src/main/sessions/automation-run.ts nur verwenden, wenn es Änderungen an Projekt, Ticket und Konfiguration sowie indirekte Schreibwege technisch ausschließt.
- [ ] Explizit nur die freigegebenen Leseoperationen anbieten. Keine schreibenden Tools oder freien Befehle. Bei unzureichendem Schutz, fehlender Freigabe oder Widerruf keinen ungeschützten Ersatz starten.
- [ ] Tests mit isolierten Fixtures prüfen abgelehnte Schreibversuche und unveränderte Dateien, verweigerte Tools, verweigerten Start bei unzureichendem Provider und einen erlaubten Leseweg.
- [ ] Die Startgrenze vor und nach Tool-Freigaben im Hauptprozess prüfen. Review-Ausgaben über einen getrennten, validierten Ergebnisweg zurückgeben. Die prüfende Session erhält keinen schreibenden Zugriff auf das Ticket.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 897cf7886 · gebaut in Welle 3, Prüfung am Ende.
