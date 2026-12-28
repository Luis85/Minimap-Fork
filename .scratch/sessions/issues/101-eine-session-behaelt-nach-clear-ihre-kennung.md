---
stage: refine
---

# 101: Eine Session behält nach `/clear` nach außen ihre Kennung

**What to build:** Wer einer Session folgt, findet sie nach `/clear` unter derselben Kennung wieder, in Liste, Ereignissen und Fenster.

**Type:** bug

**Blocked by:** keine

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5

Nach `/clear` behält das Register die erste Kennung und hängt die neue an `backend.handles`. `sessions.list` nennt die erste, die Zeile im Fenster und die Ereignisse `session.*` nennen die neue. Der Plan will eine feste Kennung. Wer Liste und Ereignisse zusammenführt, verliert die Session. Vom Architekten am Code von `8d256c92b6` gelesen, noch nicht mit einem Test bestätigt.

## Abnahmekriterien

- [ ] Ein Test zeigt den Unterschied vor der Behebung; ohne ihn wird das Ticket verworfen.
  - Prüfung: critical · Test mit `/clear` in einer Session, Liste gegen Ereignisse · manual
- [ ] Die Ereignisse nennen die feste Kennung zusätzlich zur heutigen; niemand, der die heutige liest, verliert etwas.
  - Prüfung: critical · Test je Ereignis · manual


## Comments

- 2026-12-28: Angelegt nach dem Bericht des Architekten. Soll vor 97 geklärt sein.
- 2026-12-28: Entschieden: Nach `/clear` bleibt es dieselbe Session mit fester Kennung (E372).
