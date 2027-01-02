# 40: Ein Worktree für den Chat und seinen Pull Request

**What to build:** Beginnt ein Chat schon in einem eigenen Worktree, entsteht der Pull Request dort, statt einen zweiten Worktree daneben anzulegen.

**Type:** task

**Status:** needs-triage

Meldung: FB-072 (Feedback zu Remote Control) · Verwandt: remote-control/249 und 250 (Pull Request vom Handy erstellen)

## Anlass

Ein abgezweigter Chat startete in seinem eigenen Worktree. Für den Pull Request legte er nach der Anleitung einen weiteren an. Die Arbeit lag dort, der Worktree des Chats blieb leer übrig.

**Nutzen:** Weniger Speicherplatz und leere Branches, und „Arbeitsstand öffnen“ am Chat zeigt die Arbeit statt eines leeren Ordners.

## Befund

**Belegt** (`.claude/skills/start-pr/SKILL.md`, Schritt 2): Die Anleitung legt einen neuen Worktree an. Erst danach steht, dass bereits begonnene Arbeit ihren Branch und Worktree behält. Ein frisch abgezweigter Chat, der noch nichts geändert hat, ist dort nicht genannt.

**Offen:** Ob der Branch des Chats (`session-…`) umbenannt werden kann, ohne dass Minimap den Chat aus den Augen verliert.

## Abnahmekriterien

- [ ] Vor dem Bau ist geklärt, ob der Branch eines laufenden Chats umbenannt werden kann oder seinen Namen behält.
  - Prüfung: standard · Ergebnis unter `## Comments`
- [ ] Startet ein Chat in einem eigenen Worktree ohne Pull Request, nutzt `start-pr` diesen Worktree. Danach gibt es einen Worktree und einen Branch.
  - Prüfung: standard · Durchlauf, `git worktree list` davor und danach
- [ ] Aus dem Hauptordner oder aus dem Worktree eines anderen Pull Requests entsteht weiter ein eigener.
  - Prüfung: standard · Durchlauf je Fall
- [ ] Verlangt der Auftrag eine andere Basis als die des Chats, gehen keine Änderungen verloren.
  - Prüfung: critical · Durchlauf mit nicht committeten Änderungen
- [ ] Chat, Pull Request und Arbeitsstand verweisen in Minimap aufeinander.
  - Prüfung: review · Live-Prüfung

## Comments

- 27.12.2026, Feedback: Aus der Meldung einer anderen Session. In jenem Fall verlangte der Auftrag selbst einen eigenen Worktree.
