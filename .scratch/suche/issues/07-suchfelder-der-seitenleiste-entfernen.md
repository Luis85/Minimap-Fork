---
stage: build
---
# 07: Suchfelder der Seitenleiste entfernen

**What to build:** Die Suchfelder in den Reitern „Work“ und „Worktrees“ entfallen; Mod+F und `/` im Session-Baum öffnen die Suche mit „Sessions“, und aus einem Reiter geöffnet ist dessen Filter vorgewählt.

**Type:** task

**Blocked by:** 03, 04

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q2, Q13, Q14, Q27. Ersetzt das Suchfeld aus [sessions/42](../../sessions/issues/42-session-baum-in-der-seitenleiste.md); [technik/174](../../technik/issues/174-e2e-session-suche-esc-reihenfolgeabhaengig.md) geht hierin auf.

## Abnahmekriterien

- [ ] `SessionTreeSearch` und das Feld in `WorktreeList.vue` entfernt, samt Suchlogik in `sessions/session-tree.ts`, die sonst niemand nutzt; `SidebarSearch.vue` entfällt, wenn ungenutzt.
- [ ] Mod+F (`sessions-search`) öffnet die Suche mit „Sessions“; auf Board, Feature Backlog und Inbox fokussiert Mod+F weiter den Filter der Seite.
- [ ] `/` im Session-Baum öffnet die Suche mit „Sessions“; die Buchstabensuche im Baum bleibt.
- [ ] Aus einem Reiter der Seitenleiste geöffnet ist dessen Filter vorgewählt (Work → Sessions, Files → Dateien).
- [ ] Filter auf Board, Feature Backlog und Inbox unverändert.
- [ ] `GLOSSARY.md`, `docs/user-flows.md` und Kürzel-Hilfen nachgeführt; E2E `22-session-baum` angepasst, auch der Fall aus technik/174.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 3 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Zur Abnahme: Platz von „Alle zuklappen“ (eigene Zeile rechts oben im Reiter Work); `sessions-search` bleibt als Mod+F → Suche mit „Sessions“ (Q13).
