# 16: Die Projektkarte überhört Pull Requests und Worktrees

**What to build:** Wird ein Pull Request geöffnet oder gemergt oder kommt ein Worktree dazu, liest eine offene Projektkarte neu.

**Type:** bug

**Status:** needs-triage

## Befund

Gefunden vom Architekten im Code von `main` (`29965edfef`), nicht in der App nachgestellt. Das Muster `RELEVANT` in `src/main/project-map/index.ts:60` lautet `/^(ticket|files|worktree|session|autopilot|pull-request|extension)\./`. Der Katalog nennt die Ereignisse `pull-requests.*` und `worktrees.*`, beide mit s; das Muster trifft sie nie. Die Karte zeigt den alten Stand, bis ein Ticket, eine Datei oder eine Session sie neu lesen lässt. Worktrees bemerkt sie noch über `onViewsChanged`.

## Abnahmekriterien

- [ ] `pull-requests.merged` und `worktrees.added` der eigenen Umgebung lösen bei offener Karte ein neues Lesen aus.
- [ ] Ein Test prüft jeden Namensanfang im Muster gegen den Ereigniskatalog; `autopilot` ist gestrichen oder begründet.

## Comments

- 2026-12-29, Leitung: niedrig, kein Datenverlust. Nach 0.1.0, ein eigener kleiner Pull Request.
