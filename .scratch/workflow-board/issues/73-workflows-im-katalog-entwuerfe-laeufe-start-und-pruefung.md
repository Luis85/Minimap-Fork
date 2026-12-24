# 73: Workflows im Katalog: Entwürfe, Läufe, Start und Prüfung

**What to build:** Die Fähigkeiten der Workflows (Entwürfe und Fassungen lesen, Läufe lesen und beobachten, einen Lauf starten, eine Prüfung beantworten) sind Operationen des Katalogs.

**Type:** task

**Blocked by:** 72, sessions/73

**Status:** needs-info — wartet auf die Einordnung (70)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76

**Anforderungen:** A2, A4

## Abnahmekriterien

- [ ] Entwürfe, veröffentlichte Fassungen und Läufe sind ab `see` lesbar; ein Lauf ist als Strom beobachtbar.
  - Prüfung: standard · Test gegen `.minimap/workflows/` unter `fixtures/` · manual
- [ ] Einen Lauf starten verlangt `control`; eine Prüfung (`workflow-review`) beantwortet nur, wen die Einordnung nennt.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Interzeptoren der Workflows bleiben, wo sie sind; ihr Umzug zum Host-Dienst gehört zu erweiterungen/56.
  - Prüfung: review · Kein Umbau der Interzeptoren im Diff · manual

## Comments
