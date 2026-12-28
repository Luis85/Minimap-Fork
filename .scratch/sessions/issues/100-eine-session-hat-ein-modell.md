---
stage: refine
---

# 100: Eine Session hat ein Modell

**What to build:** Fenster, Handy und Katalog lesen dieselbe Session aus ihrem Eintrag im Register und ihrem Verlauf; die alte Zeile wird nur noch daraus berechnet.

**Type:** task

**Blocked by:** 79

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5

Heute beschreiben drei Typen dieselbe Session: `SessionRecord` (Register), `Session` (`src/shared/session.ts`, 37 Dateien unter `src/main` und 110 unter `src/renderer` importieren ihn) und `NativeSnapshot`. Auch `sessions.list` und `sessions.watch` mit `details` geben dem Fenster die alte Zeile zurück. Vom Architekten am Code von `8d256c92b6` gelesen.

## Abnahmekriterien

- [ ] Es gibt eine Stelle, die die Zeile (`Session`) aus Eintrag und Verlauf berechnet; niemand sonst baut sie zusammen.
  - Prüfung: critical · Regeltest über alle Stellen, die eine Zeile bauen · manual
- [ ] Für jede Art von Session ist die berechnete Zeile gleich der heutigen.
  - Prüfung: critical · Vergleichstest mit aufgenommenen Sessions je Anbieter und Zustand · manual


## Comments

- 2026-12-28: Angelegt nach dem Bericht des Architekten. Für die Triage: vor oder nach 99, und ob der Typ `Session` bleibt (Empfehlung: ja, 147 Dateien nutzen ihn).
- 2026-12-28: Am Zielbild messen (E365 bis E374): ein Agent je Session, Zustände arbeitet, wartet, ruht, Kennungen des Anbieters als Eigenschaft. Teil des Session-Kerns (E375).
