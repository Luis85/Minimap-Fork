---
stage: build
---

# 18: Clickdummy-Werkbank: Skill und Rezept

**Früher:** `technik/253`

**What to build:** Der Skill `ui-clickdummy` baut neue Clickdummies mit der Werkbank statt als HTML-Datei. Ein Rezept `docs/howto/clickdummy.md` beschreibt den Weg.

Plan: [Clickdummy-Werkbank](../specs/clickdummy-werkbank.md). Entscheidungen 7, 9.

**Type:** task

**Blocked by:** 17

**Status:** needs-triage

## Abnahmekriterien

- [ ] `.claude/skills/ui-clickdummy/SKILL.md`: Abschnitt „Build“ auf die Werkbank umgestellt (Ort, `npm run clickdummy`, Kit, Panel, Hash, Lastdaten). Abschnitt „Check“ nutzt den statischen Build. Die Regeln aus DESIGN.md und „No explanatory text“ bleiben. Die Referenz ist der Pilot.
- [ ] `docs/howto/clickdummy.md` als Rezept, verlinkt aus `docs/howto/README.md`. `docs/architecture.md` nennt `scripts/clickdummy/` und die Grenze zu `src/`.
- [ ] Die Skills `implement-ticket` und `implement-feature` sagen, dass ein Entwurf als `.vue` aus dem Clickdummy nach `src/` umzieht.
- [ ] `GLOSSARY.md` (Abschnitt „Für Entwickler“): Eintrag „Clickdummy-Werkbank“.

## Comments

2026-12-17 (Orchestrator): Gebaut in Welle 4 (405db052d, sonnet), Prüfung am Ende. Skill `ui-clickdummy` auf die Werkbank, Rezept `docs/howto/clickdummy.md`, Abschnitt in `docs/architecture.md`, Glossar, AGENTS.md (Projekt `clickdummy`, zwei Befehle), Absätze in `implement-ticket` und `implement-feature`.
