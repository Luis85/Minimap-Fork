# 08: Anwendungsfall 1: Ansicht lesen (`view.windows`, `view.show`)

**What to build:** Die Operationen `view.windows` und `view.show` im Katalog der Agenten-API mit ihren Handlern, über MCP (`view_windows`, `view_show`) und direkt am Tor für das Mini-Brain, hinter dem Zugriff aus 07; die CLI-Befehle entstehen mit 16 aus dem Katalog ([Entwurf](../specs/agenten-api.md#anwendungsfall-1-sehen-was-der-mensch-sieht)).

**Type:** task

**Blocked by:** 05, 07, 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `ViewSnapshot` mit typisiertem `subject` (Datei mit Eintrag und Zeile, Session mit Kennung und Status als Wort, Board mit Feature und Ticket …) als Valibot-Schema im Katalog; `text` ist dieselbe Fassung wie das Zitat im Composer (eine Projektion für beide).
  - Prüfung: standard · Test: Zitat des Composers und `text` gleich für jede Art · manual
- [ ] `view.show` gibt keine Dateiinhalte, Terminalausgaben oder Verläufe heraus, nur Verweise.
  - Prüfung: review · Schema enthält kein Inhaltsfeld · manual
- [ ] `view.show` gibt die Ansicht strukturiert und als Text (wie `pageQuote`) für das Fenster aus `whichWindow`; ohne Fenster `no-window`, im Tray mit Sichtbarkeit `tray`.
  - Prüfung: standard · Test mit Fake-Fenstern für jede Sichtbarkeit · manual
- [ ] Beide Werkzeuge tragen `readOnlyHint: true`. Gemessen und festgehalten, ob Codex im Modus `writes` dafür nachfragt.
  - Prüfung: review · Live mit Codex CLI, Ergebnis mit Version im Ticket · manual
- [ ] Ohne Umgebung des Aufrufers `no-window`; das zuletzt fokussierte Fenster der Umgebung gilt ohne Angabe (Q11).
  - Prüfung: standard · Test mit zwei Fenstern · manual
- [ ] Ein Fenster einer anderen Umgebung als `X-Minimap-Folder` antwortet `outside-scope`.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-20 (Prüfung: Messung Codex 0.175.0, Orchestrator): 08.4 gemessen (`.scratch/agenten-zugriff/research/codex-messung/ergebnis.md`). Werkzeuge mit `readOnlyHint: true` laufen unter `never` und `untrusted` ohne Rückfrage; alle Operationen von Anwendungsfall 1 haben die Wirkung `read`. Claude Code nicht gemessen.
