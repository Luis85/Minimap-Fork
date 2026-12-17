# 09: Session-Transkripte durchsuchen

**What to build:** Der Reiter „Text“ findet auch Text in den Transkripten der Sessions des offenen Ordners und öffnet die Leseansicht an der Nachricht.

**Type:** task

**Blocked by:** 06

**Status:** needs-info — Umfang und Leser für Transkripte klären

Plan: [App-Suche](../specs/app-suche.md), Q17.

## Abnahmekriterien

- [ ] Klären: Transkripte liegen unter `~/.claude/projects/` außerhalb des Ordners und sind groß; ripgrep über JSONL oder eigener Leser, Umfang (nur Text von Nutzer und Assistent).
- [ ] Treffer nennen Session und Zeitpunkt; Enter öffnet die Leseansicht an der Nachricht.
- [ ] Die Suche bleibt bei vielen Transkripten bedienbar (gemessen).

## Comments
- 2026-12-12: Offen ist der erste Abnahmepunkt (ripgrep über JSONL oder eigener Leser, welcher Text). Erst nach dieser Klärung AFK-fertig.
