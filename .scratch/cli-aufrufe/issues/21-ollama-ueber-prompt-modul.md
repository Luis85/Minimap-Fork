# 21: Ollama über das Prompt-Modul

**What to build:** Systemprompt (eingebaut + `AGENTS.md`), Verweise und Ablehnungen von Ollama (`adapters/ollama/prompt.ts:21-48`, `conversation.ts:61`, `chat-wire.ts:57`) kommen aus Katalog und Kodierer `ollama`.

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `ollama.system` in de und en im Katalog; `AGENTS.md` über einen Platzhalter, gekürzt über den Schutzsatz (Kopf, `[…]`, Ende) statt Schnitt bei 16 000.
  - Prüfung: standard · wörtliche Tests de und en, Unterschied nur beim Kürzen · manual
- [ ] Verweise als JSON-Zeilen; Bilder und Skills ergeben `unsupported-part` vor dem Senden.
  - Prüfung: standard · `ollama/loop.test.ts`, `provider.test.ts` grün, Test je Teil · manual
- [ ] `prompt.ts` enthält keinen festen Wortlaut mehr.
  - Prüfung: review · Suche im Code · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Kodierer `shared/prompts/encode/ollama.ts` (`ollamaSystem`, `ollamaUserText`), Texte `ollama.*` in de und en; `AGENTS.md` über `{{agents}}` in `ollama.agents`, gekürzt mit Kopf, `[…]` und Ende (einziger englischer Unterschied: `system-schreibend-lang.en.txt`); Bilder (auch der Blick) und Skills `unsupported-part`, am Anbieter weiter `unsupported`; Verweise kommen als Objekte der Oberfläche neben dem `PromptInput`, damit die JSON-Zeilen Byte für Byte bleiben.
