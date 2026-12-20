# 30: Skill vor dem Schreiben prüfen

**What to build:** Eine reine Prüfung liefert zu einem erzeugten Skill sperrende Formfehler und nicht sperrende Hinweise (S17).

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

Plan: [workflows-als-skills](../specs/workflows-als-skills.md) · S17 · Einstieg `src/shared/workflows/skill/check.ts`

## Abnahmekriterien

- [ ] Formfehler aus geschlossener Menge sperren: Name ungültig oder ungleich dem Ordner, `description` leer oder über 1024 Zeichen, Schlüssel der Frontmatter außerhalb der erlaubten Menge des Ziels (überall `name`, `description`, `metadata`; im Ziel `claude` zusätzlich `disable-model-invocation`), `SKILL.md` über 500 Zeilen, Verweis tiefer als eine Ebene.
  - Prüfung: standard · je Fehler ein Fall, der genau diesen Grund liefert · manual
- [ ] Hinweise sperren nicht: fehlende verlinkte Datei im Projekt, fehlender Skill eines aufgerufenen Workflows oder eines `skill:`-Verweises, weggelassenes `model` oder `effort`, Schleife ohne Grenze.
  - Prüfung: standard · Hinweis erscheint, Schreiben bleibt erlaubt · manual
- [ ] Ein Skill, den 29 erzeugt, besteht die Prüfung ohne Formfehler für alle Fixtures und beide Ziele, auch mit `disable-model-invocation` im Ziel `claude`.
  - Prüfung: standard · Eigenschaftstest über die Fixtures aus 29 · manual

## Comments

20.12.2026 · Übergabe an den Autopilot.
