# 119: Terminals ohne Agenten sind keine Sessions mehr

**What to build:** Eine Shell steht als Terminal in der Verwaltung der Terminals, nicht mehr als Session im Register. Eine Terminal-Session verweist auf ihr Terminal.

**Type:** task

**Blocked by:** 118

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 6 · Entscheidungen 369, 381

**Anforderungen:** A8, A9, A25

`terminal()` in `session-register.ts` legt für jede Shell einen Eintrag mit `kind: 'shell'` an. Das Glossar sagt schon heute, eine Shell sei keine Session. Die Prüfungen beim Beenden und Abmelden lesen die Einträge mit (`src/main/app/logout-work.ts`, `src/main/quit/`). Direkte PTYs von Codex laufen technisch als Shell mit `agent`; sie bleiben Terminal-Sessions.

## Abnahmekriterien

- [ ] Eine Shell erzeugt keinen Eintrag im Register der Sessions. Die Terminal-Verwaltung führt sie mit Kennung, Umgebung, Ordner und Zustand; ein Eintrag einer Terminal-Session nennt die Kennung ihres Terminals.
  - Prüfung: critical · Test je Art: System-Shell, `claude attach`, direkte PTY, Start-Terminal · manual
- [ ] Die Rückfragen beim Schließen, Beenden und Abmelden zählen Shells mit laufendem Programm und Terminal-Sessions wie vorher.
  - Prüfung: critical · Tests unter `tests/unit/main/quit/` und von `logout-work.ts` · manual
- [ ] Eine PTY, deren Ende nicht belegt ist, sperrt ihre Session weiter; bei einer Shell geht dieser Schutz nicht verloren.
  - Prüfung: critical · Fälle mit `host-lost` in `fixtures/terminal-lifecycle/cases.json` · manual
- [ ] `sessions.list`, `get` und `watch` nennen keine Shells mehr; der Filter `kind: 'shell'` antwortet leer. `docs/breaking-changes.md` nennt das.
  - Prüfung: standard · Test über CLI und MCP; Eintrag im Dokument · manual
- [ ] Gespeicherte Zeilen mit `kind: 'shell'` erscheinen nirgends. Raster, Gruppe „Terminals“ und Handy sind unverändert.
  - Prüfung: standard · Test mit alter Datei; betroffene E2E-Journeys · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: Agenten sehen Shells danach über keine Operation. Empfehlung: Dabei bleiben, bis jemand sie braucht; `sessions.processes` (95) ist nur für den Besitzer und den Systemmonitor.
