---
stage: build
---

# 57: M15 · Verknüpfungen und Lebenszyklus steuern

**What to build:** Vorhaben optional anbinden und ihren Zustand unabhängig von laufenden Sessions verwalten.

**Type:** task

**Blocked by:** 54

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Freies Vorhaben sowie mehrere Feature-, Ticket- und Branchbezüge prüfen. Branchwechsel oder Entfernen eines Worktrees löscht keinen Stand. Veraltete Dateien vor Nutzung kennzeichnen.
- [ ] Aktiv, pausiert, abgeschlossen und archiviert als Wort zeigen. Pause erlaubt manuelle Bearbeitung, sperrt automatische und Agentenänderungen und beendet keine Session.
- [ ] Abgeschlossene Vorhaben erst nach Wiederaufnahme editieren. Archiv nur separat durchsuchen, Wiederherstellung respektiert den vorherigen Zustand.
- [ ] Neue Quellen bei Aktiv dynamisch, sonst fest vorbelegen. Bestehende Wahl bei einem Zustandswechsel erhalten.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D02, D11, D30, D31, D32, D33](../specs/m15-entscheidungen.md) · Dachkriterien 39.18, 39.39, 39.42

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 6 (c4685c89b bis 4155ff4a0, Merge 7666da72f), Prüfung am Ende. Manuelle Wiederverknüpfung bei unklarer Bindung (offen aus 49) ist enthalten. Die Wahl je Quelle speichert erst 63; hier ist nur die Vorbelegung nach Zustand gebaut. Endgültiges Löschen baut 72.
