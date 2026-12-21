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
