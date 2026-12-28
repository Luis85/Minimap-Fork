# 06: Zwei Lehren aus dem Betrieb in die Anleitungen

**What to build:** Die Anleitungen nennen den vorinstallierten Browser in Cloud-Sessions, und Tickets, die einen alten Weg ablösen, fragen nach dem, was dabei verloren gehen könnte.

**Type:** task

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md) · Entscheidungen D5 · Improvement Backlog Nr. 14 und 16

**Anlass:** In Cloud-Sessions fand das Playwright des Projekts seinen Browser nicht; das kostete beim Clickdummy Suchzeit, und ein Browser-Rauchtest lief ins Leere. Bei agents/77 hätten Projektagenten beim Umschalten Rolle, Modell und Rechte verloren; das fiel erst vor der Übernahme auf.

**Wo:** `docs/howto/clickdummy.md`, `docs/electron-testing.md` (`npm run test:web`), `.claude/skills/slice-tickets/SKILL.md` Schritt 2.

**Grenzen:** Je Stelle ein bis zwei Sätze. Keine Prüfung wird weicher.

## Abnahmekriterien

- [ ] Beide Anleitungen nennen `/opt/pw-browsers/chromium` für Cloud-Sessions von Claude Code und sagen, wie man den Pfad übergibt.
  - Prüfung: review · In einer Cloud-Session nach der Anleitung ein Bild vom Clickdummy gemacht · manual
- [ ] `slice-tickets` verlangt für ein Ticket, das einen alten Weg ablöst, ein Kriterium: Was der alte Weg konnte, kann der neue auch, oder der Wegfall ist entschieden.
  - Prüfung: review · Lesen des Skills · manual

## Comments
