---
stage: refine
---

# 98: Abgebrochenes Entfernen eines Skills lässt keinen Rest, den Minimap für fremd hält

**What to build:** Endet das Löschen eines Skill-Ordners mittendrin, erkennt Minimap den Rest weiter als seinen und räumt ihn beim nächsten Versuch weg.

**Type:** bug

**Blocked by:** workflow-board/87

**Status:** needs-triage

`removeSkillFolder` in `src/main/workflows/skills/write.ts` löscht den Ordner am Stück. Bricht das nach `SKILL.md` ab, aber vor `references/`, fehlt dem Rest der Marker: Er gilt als `foreign`, und Minimap lässt ihn für immer liegen. Nachgestellt ist nur der Endzustand, nicht der Abbruch selbst.

## Abnahmekriterien

- [ ] Die Datei mit dem Marker (`SKILL.md`) fällt zuletzt. Bricht das Löschen vorher ab, antwortet das Ziel mit einem Grund, und ein zweites Entfernen räumt den Rest weg.
  - Prüfung: critical · Test mit einem Löschen, das nach der ersten Datei scheitert · manual
- [ ] Ein Ordner ohne Marker bleibt weiter unberührt.
  - Prüfung: critical · Bestehende Tests zu `foreign` laufen · manual

## Comments

- 2026-12-28: Angelegt nach der Prüfung von workflow-board/87. Bestand, nicht aus dieser Änderung.
