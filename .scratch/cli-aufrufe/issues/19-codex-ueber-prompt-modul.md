# 19: Codex-Chat über das Prompt-Modul

**What to build:** Die Eingabe von `turn/start` (`adapters/codex/context.ts:35-79`) entsteht aus `PromptInput` mit dem Kodierer `codex`; der Schutzsatz gilt jetzt auch hier (heute ohne NUL-Schutz).

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Kodierer `encode/codex.ts`: Text, Verweis als JSON + `\n`, Bild als Data-URL, `skill`-Element und `/name` → `$name`; die Umschreibung hat einen wörtlichen Test.
  - Prüfung: standard · wörtliche Tests (`.json`) gegen die Aufzeichnung aus 14 · manual
- [ ] NUL und Steuerzeichen ergeben `control-character` vor dem Senden, als einzige gewollte Änderung, mit Test.
  - Prüfung: standard · Test mit NUL im Text · manual
- [ ] `codex/context.ts` baut keine Elemente mehr selbst; `codex/provider.test.ts` bleibt grün.
  - Prüfung: review · Suche im Code · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Kodierer `shared/prompts/encode/codex.ts` baut die Elemente von `turn/start` (Text über `PromptInput` und den Schutzsatz, Verweise und Skills daneben über das gemeinsame `encode/references.ts`, das jetzt auch Ollama nimmt); `codex/context.ts` prüft nur noch Inhalt, Steuerzeichen und `skills/list`. Englisch Byte für Byte wie die Aufzeichnungen aus 14 und zwei neue aus dem alten Code (`zitat-blick-leeres-bild`, `zwei-skills`). Gewollte Änderungen: Steuerzeichen außer `\n`/`\t` (mit NUL, einzelnem CR, DEL, C1) ergeben `control-character` → `invalid-input` vor jedem RPC; Windows-Zeilenenden werden `\n` (Schutzsatz); beides getestet.
- 2026-12-21 (Entscheidung, Nutzer): Codex entfernt Steuerzeichen wie Ollama, statt abzulehnen.
