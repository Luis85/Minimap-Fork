# 16: Claude-Chat und abgeschlossene Prüfung über das Prompt-Modul

**What to build:** Der native Chat von Claude (`claude-native/request.ts` `promptText`, `contextBlock`) und die abgeschlossene Prüfung bauen ihre Eingabe aus `PromptInput` mit dem Kodierer `claude`; die unabhängige Prüfung nimmt ihre Aufgabe aus dem Katalog.

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Kodierer `encode/claude.ts`: Text, Verweise als JSON-Textblöcke, Bilder base64, Skills aus `SKILL.md` eingebettet; die Grenzen (16 MiB gesamt, 100 000 Zeichen, 50 Verweise) aus dem Schutzsatz.
  - Prüfung: standard · wörtliche Tests de und en gegen die Aufzeichnung aus 14 ohne Unterschied · manual
- [ ] Die Aufgabe der unabhängigen Prüfung (`shared/workflow/independent-review.ts:45`, `main/sessions/independent-review.ts:53`) kommt aus dem Katalog; die Urteilswörter sind gesperrt und werden weiter geparst.
  - Prüfung: standard · `independent-review*.test.ts` grün, Test: Überschreiben ohne Urteilswörter abgewiesen · manual
- [ ] `request.ts` und `sealed-review.ts` bauen keinen Text mehr selbst; die Eingabe ist ein `ComposedInput` der Art `stream-json`.
  - Prüfung: review · Suche im Code · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Kodierer `shared/prompts/encode/claude.ts` (`claudeMessage`) baut die Zeile stream-json aus `PromptInput` und den Verweisen der Oberfläche mit dem Schutzsatz (Text bis 100 000 Zeichen, Steuerzeichen entfernt, Auftrag bis 16 MiB samt Text; 50 Verweise prüft weiter `nativeStart`); `request.ts` (`claudeInput`) und `sealed-review.ts` geben nur noch einen `ComposedInput` der Art `stream-json` an `printCall`. Aufzeichnungen en unverändert, neue Aufzeichnung `claude-chat/alle-verweise` vor dem Umbau; Chat und abgeschlossene Prüfung haben keinen Katalogtext, darum kein `.de`. Die unabhängige Prüfung nimmt `review.independent` über den Dienst (`filled`, Abweichungen, Sprache der App); `review.independent` hat jetzt die Grenze 4000 Zeichen, `independentMaterialBudget` rechnet mit ihr statt mit den Vorgaben.
