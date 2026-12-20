# 30: Skill vor dem Schreiben prüfen

**What to build:** Eine reine Prüfung liefert zu einem erzeugten Skill sperrende Formfehler und nicht sperrende Hinweise (S17).

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

[Plan](../specs/workflows-als-skills.md) · S17 · Einstieg `src/shared/workflows/skill/check.ts`

## Abnahmekriterien

- [ ] Formfehler aus geschlossener Menge sperren: Name ungültig oder ungleich dem Ordner, `description` leer oder über 1024 Zeichen, unbekannter Schlüssel in der Frontmatter, `SKILL.md` über 500 Zeilen, Verweis tiefer als eine Ebene.
  - Prüfung: standard · je Fehler ein Fall, der genau diesen Grund liefert · manual
- [ ] Hinweise sperren nicht: fehlende verlinkte Datei im Projekt, fehlender Skill eines aufgerufenen Workflows oder eines `skill:`-Verweises.
  - Prüfung: standard · Hinweis erscheint, Schreiben bleibt erlaubt · manual
- [ ] Ein Skill, den 29 erzeugt, besteht die Prüfung ohne Formfehler für alle Fixtures.
  - Prüfung: standard · Eigenschaftstest über die Fixtures aus 29 · manual

## Comments
