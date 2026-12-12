---
stage: build
---

# 19: Git-Isolation und Integration

**What to build:** Isolation wird vererbt. Änderungen erhalten standardmäßig einen eigenen Worktree, parallele Zweige kollidieren nicht.

**Type:** task

**Blocked by:** 16, 18

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q13, Q27, Q48–49, Q54 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Isolation wird vererbt. Änderungen erhalten standardmäßig einen eigenen Worktree, parallele Zweige kollidieren nicht.
- [ ] Commit, Vergleich, Merge, Rebase und Konfliktklärung verwenden vorhandene Git-Zugänge und zeigen Zustand und Ziel.
- [ ] Aufräumen ist nie vorgewählt. Ungeklärte Änderungen bleiben erhalten. Tests decken den Abbruch mit offener Arbeit ab.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 0e4080ee7, f5283d2c3 · gebaut in Welle 7, Prüfung am Ende.
