---
stage: build
---

# 07: Verlauf der Läufe

**What to build:** Ein lokales Protokoll hält je Lauf Ticket, Session, Worktree, Start, Ende und Ergebnis als Wort fest.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q21, Q22, Q33.

## Abnahmekriterien

- [ ] Ergebnis als Wort aus einer geschlossenen Menge: *läuft*, *in Prüfung*, *Check rot*, *braucht dich*, *hängengeblieben*, *Vorbereitung gescheitert*, *Start gescheitert* (Q21, Q33).
- [ ] Gespeichert im Benutzerdatenordner je Ordner, gelesen mit einem Valibot-Schema; begrenzt auf die letzten Einträge.
- [ ] Lesbar für `dreaming-and-agentic-improvement` über eine beschriebene Struktur; kein Zeitplan in diesem Bereich (Q22).
- [ ] Unit-Tests für Schreiben, Lesen und Begrenzen.

## Comments

**2026-12-11:** gebaut in Welle 3 auf `feature/always-on-agents` (Commits `d17c31bd`, `d1c9db4c`, `99af872c`, `86dee98c`), Prüfung am Ende.
