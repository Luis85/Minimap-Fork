# 08: Kontowahl im Startdialog und Standardkonto je Ordner

**What to build:** Der Startdialog bietet bei mehreren Konten eine Kontowahl, vorbelegt mit dem Standardkonto des Ordners, und Autopilot, Inbox und Workflows nehmen immer dieses Standardkonto.

**Type:** task

**Blocked by:** 04, 05

**Status:** needs-info

**Plan:** [Entwurf](../specs/konten.md) Q3, Q7, Q15 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Hat ein Anbieter mehr als ein Konto, zeigt der Startdialog die Kontowahl, sonst nicht. Vorbelegt ist das Standardkonto des Ordners, sonst das globale (Q3).
  - Prüfung: standard · Komponententest · studio
- [ ] Nicht bereite Konten erscheinen mit ihrem Zustand und sind nicht wählbar.
  - Prüfung: standard · Komponententest je Zustand · studio
- [ ] Das Standardkonto je Ordner liegt nur in den App-Daten, nie im Repository (Q15).
  - Prüfung: standard · Test des Speicherorts · manual
- [ ] Autopilot, Inbox und Workflows starten nur im Standardkonto des Ordners. Ist es nicht bereit, wartet der Lauf mit „braucht dich“ und dem Kontozustand als Grund und weicht nie auf ein anderes Konto aus.
  - Prüfung: critical · Test mit zwei Konten, eines abgemeldet · manual
- [ ] Tickets und Vorlagen speichern kein Konto.
  - Prüfung: standard · Review der Formate · manual

## Comments

2026-12-20: Wartet auf den Clickdummy (05). Nach dessen Abnahme Kriterien abgleichen und an den Autopilot übergeben.
