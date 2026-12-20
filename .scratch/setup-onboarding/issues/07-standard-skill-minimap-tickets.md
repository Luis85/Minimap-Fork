---
stage: build
---

# 07: Standard-Skill `minimap-tickets` in „Projekt einrichten …“

**What to build:** „Projekt einrichten …“ bietet mit einem nicht vorbelegten Haken den Skill `minimap-tickets` an, der Tickets unter `.scratch/`, Status, Prüfspalte und Abnahme für Agenten ohne Minimap erklärt.

**Type:** task

**Blocked by:** workflows/30, workflows/31

**Status:** ready-for-agent

Plan: [workflows-als-skills](../../workflows/specs/workflows-als-skills.md) · S14 (b) · ADR 0035 · Einstieg `src/main/setup/`, Inhalte in `src/shared/setup/content/de/` und `en/`

## Abnahmekriterien

- [ ] Der Haken ist nicht vorbelegt; ohne ihn schreibt die Einrichtung nichts unter `.claude/` oder `.agents/`.
  - Prüfung: review · Einrichtung ohne Haken lässt beide Ordner unberührt · studio
- [ ] Mit Haken zeigt der Dialog die neuen Ordner `.claude/skills/minimap-tickets/` und `.agents/skills/minimap-tickets/` und schreibt sie mit Marker, sodass Zustände und Entfernen wie in workflows/31 gelten.
  - Prüfung: review · Zustand nach dem Schreiben *aktuell*; ein vorhandener fremder Ordner gleichen Namens bleibt unberührt · manual
- [ ] Der Inhalt entsteht aus den Anleitungen der Einrichtung in der gewählten Sprache, verlinkt `AGENTS.md` und `docs/agents/` statt sie zu kopieren und besteht die Prüfung aus workflows/30.
  - Prüfung: standard · Prüfung ohne Formfehler in beiden Sprachen · manual

## Comments

20.12.2026 · Manuelle Prüfung (Person, Prüftiefe critical): „Projekt einrichten …“ ohne Haken ausführen und sehen, dass `.claude/` und `.agents/` unberührt bleiben.

20.12.2026 · Übergabe an den Autopilot.

20.12.2026 · Gebaut in Welle 4 (`99776dd65` … `ad2028acf`), Prüfung am Ende. Die Einrichtung legt einen Ordner nur im Zustand `missing` an, jeder andere bleibt unberührt (`skip`). Nur mit `CLAUDE.md` verweist der Skill auf `CLAUDE.md`. Der Router reicht `standardSkillFolders` herein, weil `.fallowrc.main.jsonc` `setup → workflow` sonst nicht erlaubt. Offen: `ad2028acf` ohne Format, Tests und fallow (gemeinsames `node_modules` defekt), keine Oberfläche für Zustand oder Entfernen nach der Einrichtung.
