---
stage: refine
---

# 100: Eine Session hat ein Modell

**What to build:** Fenster, Handy und Katalog lesen dieselbe Session aus ihrem Eintrag im Register und ihrem Verlauf; die alte Zeile wird nur noch daraus berechnet.

**Type:** task

**Blocked by:** 101

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 4 · Entscheidungen 365, 372, 381

**Anforderungen:** A2, A9

Heute beschreiben drei Typen dieselbe Session: `SessionRecord` (Register), `Session` (`src/shared/session.ts`, 37 Dateien unter `src/main` und 110 unter `src/renderer` importieren ihn) und `NativeSnapshot`. Auch `sessions.list` und `sessions.watch` mit `details` geben dem Fenster die alte Zeile zurück. Vom Architekten am Code von `8d256c92b6` gelesen.

## Abnahmekriterien

- [ ] Es gibt eine Stelle, die die Zeile (`Session`) aus Eintrag und Verlauf berechnet; niemand sonst baut sie zusammen.
  - Prüfung: critical · Regeltest über alle Stellen, die eine Zeile bauen · manual
- [ ] Für jede Art von Session ist die berechnete Zeile gleich der heutigen.
  - Prüfung: critical · Vergleichstest mit aufgenommenen Sessions je Anbieter und Zustand · manual
- [ ] Der Typ `Session` bleibt als berechnete Zeile. Was nur in ihr steht und nicht aus Eintrag und Verlauf folgt, steht als Liste im Kommentar und kommt aus genau einer benannten Quelle.
  - Prüfung: standard · Liste im Kommentar; Typecheck ohne Änderung an den Lesern · manual
- [ ] Fenster, Handy, `sessions.list` und `sessions.watch` lesen aus derselben Berechnung und zeigen zur selben Zeit denselben Titel, Zustand und Ort.
  - Prüfung: critical · Test: eine Änderung, alle vier Leser · manual
- [ ] Ist der Anbieter gerade nicht lesbar, bleiben eigene Chats aus dem Register sichtbar, mit „unbekannt“ als Wort statt eines erfundenen Zustands.
  - Prüfung: critical · Test mit gescheiterter Abfrage je Anbieter · manual
- [ ] Mit 1.000 Sessions ist die Liste nicht langsamer als vorher.
  - Prüfung: review · Messung vorher und nachher, Werte im Kommentar · manual

## Comments

- 2026-12-28: Angelegt nach dem Bericht des Architekten. Für die Triage: vor oder nach 99, und ob der Typ `Session` bleibt (Empfehlung: ja, 147 Dateien nutzen ihn).
- 2026-12-28: Am Zielbild messen (E365 bis E374): ein Agent je Session, Zustände arbeitet, wartet, ruht, Kennungen des Anbieters als Eigenschaft. Teil des Session-Kerns (E375).
- 2026-12-28 (Schnitt zu Paket 20): Triage erledigt: nach 101 und vor 99 (Paket 20); der Typ `Session` bleibt und wird nur noch berechnet. Neue Zustandswörter bringen 115 und 116, den Agenten 120; hier ändert sich nichts Sichtbares.
