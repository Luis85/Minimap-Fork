# 08: Canvas und Worktrees als Kern-Erweiterungen

**What to build:** Macht Canvas und Worktree-Verwaltung zu abschaltbaren Kern-Erweiterungen, einschließlich der Inhaltsarten der Felder, die sie beitragen.

**Type:** task

**Blocked by:** 05, 07

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Beide sind über die Liste registriert und in der Einstellungsseite abschaltbar; abgeschaltet erscheinen keine ihrer Seiten, Felder, Befehle oder Texte, und Board und Sessions laufen weiter.
- [ ] Inhaltsarten der Felder kommen aus `contributes.paneKinds` statt aus festen Schaltern; offene Felder einer abgeschalteten Erweiterung schließen mit einem Hinweis als Wort.
- [ ] Bestehende Tests grün; `npm run quality:change` ohne neuen Befund.

## Comments

Die Worktrees speisen das Board: der Fall testet `provides`/`uses` (Q22).
