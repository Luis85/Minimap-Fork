# 23: Sitzungs- und Setup-Vorlagen nehmen Bausteine aus dem Katalog

**What to build:** Die eingebauten Sitzungsvorlagen (`shared/workflow/builtin-templates.ts`, `prompt.ts`) und Setup-Vorlagen (`shared/setup/content/`) binden wiederholte Sätze („Lies zuerst CLAUDE.md …“, „eine Frage nach der anderen“, Worktree-Absatz) als Bausteine über Vorlagenvariablen ein; ihr eigener, einstellbarer Weg bleibt.

**Type:** task

**Blocked by:** 15, 34

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Rund 15 Wiederholungen je Sprache durch Bausteine ersetzt, nach der Antwort auf die offene Frage „Bausteine in eingebauten Vorlagen“; der gefüllte Text einer unveränderten Vorlage ist Byte für Byte wie vorher.
  - Prüfung: standard · Tests auf den gefüllten Text (`board.prompts.test.ts`, `setup.test.ts`) ohne Änderung der Erwartung grün; Tests auf den rohen Text (`builtin-templates.test.ts`) ändern sich nur, wo sie einen ersetzten Satz nennen · manual
- [ ] Benutzervorlagen in `.minimap/templates`, `userData/templates` und `setup-templates/` wirken wie heute; ein Baustein darin wird gefüllt, ein unbekannter bleibt stehen.
  - Prüfung: standard · Tests mit Benutzervorlage · manual
- [ ] Ein überschriebener Baustein wirkt in allen Vorlagen, die ihn einbinden.
  - Prüfung: standard · Test · manual

## Comments
