# 14: Eingabemodell, Schutzsatz und wörtliche Tests des Prompt-Moduls

**What to build:** In `src/shared/prompts/` das Eingabemodell `PromptInput`, der gemeinsame Schutzsatz mit Kürzen an Zeichengrenzen und die Hilfe für wörtliche Tests; dazu die Aufzeichnung des heutigen Texts jedes Wegs unter `fixtures/prompts/`.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `PromptInput { text, references, images, skills }` als Valibot-Schema in `src/shared/prompts/input.ts`; Verweise mit Pfad, Ausschnitt und Inhalt, Bilder mit Art und Bytes (Magic-Bytes wie heute), Skills mit ID und Anweisung.
  - Prüfung: standard · Unit-Tests des Schemas mit gültigen und ungültigen Teilen · manual
- [ ] Schutzsatz in `guards.ts` und `clip.ts`: Steuerzeichen und NUL, `--`, Einzelwort, Grenzen je Weg, Überlauf `clip` oder `refuse`; Kürzen nur an Codepunkt-Grenzen mit Kopf, Ende und `[…]`; `PromptReason` als geschlossene Menge der Spec, keine Ausnahme.
  - Prüfung: standard · Unit-Tests je Grund und Kürzen mit Ersatzpaaren und Mehrbytezeichen an der Grenze · manual
- [ ] Hilfe `tests/unit/shared/prompts/golden.ts` vergleicht Byte für Byte mit `fixtures/prompts/<weg>/<fall>.<de|en>.txt|json`; neu schreiben nur mit `UPDATE_GOLDEN=1`, sonst schlägt ein Unterschied fehl.
  - Prüfung: standard · Test der Hilfe selbst: Unterschied rot, gleiche Datei grün · manual
- [ ] Für jeden Weg aus dem Prompt-Inventar liegt der heutige Text als Aufzeichnung vor (aus dem heutigen Code erzeugt, ohne Änderung), mindestens ein Fall je Weg, mit Verweis, Bild und Skill, wo der Weg sie nimmt.
  - Prüfung: standard · Liste der Wege im Inventar gegen `fixtures/prompts/` verglichen · manual

## Comments
