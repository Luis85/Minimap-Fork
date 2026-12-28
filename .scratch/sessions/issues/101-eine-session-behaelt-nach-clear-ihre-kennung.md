---
stage: refine
---

# 101: Eine Session behält nach `/clear` nach außen ihre Kennung

**What to build:** Wer einer Session folgt, findet sie nach `/clear` unter derselben Kennung wieder, in Liste, Ereignissen und Fenster.

**Type:** bug

**Blocked by:** 108

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 4 · Entscheidungen 365, 372

**Anforderungen:** A9, A24

Nach `/clear` behält das Register die erste Kennung und hängt die neue an `backend.handles`. `sessions.list` nennt die erste, die Zeile im Fenster und die Ereignisse `session.*` nennen die neue. Der Plan will eine feste Kennung. Wer Liste und Ereignisse zusammenführt, verliert die Session. Vom Architekten am Code von `8d256c92b6` gelesen, noch nicht mit einem Test bestätigt.

## Abnahmekriterien

- [ ] Ein Test zeigt den Unterschied vor der Behebung; ohne ihn wird das Ticket verworfen.
  - Prüfung: critical · Test mit `/clear` in einer Session, Liste gegen Ereignisse · manual
- [ ] Die Ereignisse nennen die feste Kennung zusätzlich zur heutigen; niemand, der die heutige liest, verliert etwas.
  - Prüfung: critical · Test je Ereignis · manual
- [ ] Liste, Einzelabfrage, Strom, Fenster und Handy nennen dieselbe feste Kennung. Der offene Chat, sein Terminal und sein Entwurf bleiben nach `/clear` an derselben Stelle.
  - Prüfung: critical · Test je Gesicht vor und nach `/clear`; E2E mit offenem Terminal · manual
- [ ] Jede frühere Kennung des Anbieters findet den Eintrag weiter: aus Tickets (`sessions`), Akten der Pull Requests, Epics, Kosten und einem Aufruf von CLI oder MCP. Diese Dateien schreibt Minimap nicht um.
  - Prüfung: critical · Test je Quelle mit alter und neuer Kennung; Dateien unverändert · manual
- [ ] Nach `/clear` laufen nie zwei `claude attach` für denselben Job, und ein Neustart zwischen Wechsel und Speichern ergibt keinen zweiten Eintrag.
  - Prüfung: critical · Bestehende Fälle zu `cleared` in beiden Fixtures; Test mit Absturz · manual

## Comments

- 2026-12-28: Angelegt nach dem Bericht des Architekten. Soll vor 97 geklärt sein.
- 2026-12-28: Entschieden: Nach `/clear` bleibt es dieselbe Session mit fester Kennung (E372).
- 2026-12-28 (Schnitt zu Paket 20): Triage erledigt: E372 entscheidet die Kennung, Paket 20 die Folge 101, 100, 99. Blockiert von 108, weil der Session-Dienst die Kennung vergibt. Neu sind die Kriterien zu allen Gesichtern, zu alten Verweisen und zum Absturz. Stellen: `moved` in `session-register.ts`, `clearedFrom` in `activity.ts`, `sessionByAnyId` in `src/shared/session.ts`, `followRenamed` im Store der Terminals.
