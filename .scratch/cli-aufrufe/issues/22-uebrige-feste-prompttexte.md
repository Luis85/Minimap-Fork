# 22: Studio, Workflow-Assistent, Commit-Vorschlag, Dokument-Prüfprompt und Mail aus dem Katalog

**What to build:** Die übrigen festen Wortlaute (Studio Clickdummy/Recherche/Interview mit Personas, Workflow-Assistent, Commit-Vorschlag, Dokument-Prüfprompt `reviewPrompt`, Zusammenfassung `nativeMail.summaryPrompt`, `workflow.delivery.explainChanges`, `reworkPrompt`) ziehen in den Katalog; der Schutz vor eingebetteten Anweisungen wird ein Baustein.

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Baustein `block.untrusted` ersetzt die fünf Fassungen (`ideation.ts:27`, `interview-turn.ts:17`, Workflow-Assistent, `reviewPrompt.instructions.warning`, `independentReviewTasks`); gesperrt oder überschreibbar nach der Antwort auf die offene Frage der Spec.
  - Prüfung: standard · wörtliche Tests je Text, Unterschied nur durch den Baustein · manual
- [ ] `reviewPrompt`, `nativeMail.summaryPrompt`, `workflow.delivery.explainChanges` und `reworkPrompt` stehen nicht mehr in `src/shared/i18n/`; der Renderer baut den Prüfprompt über `src/shared/prompts/` mit den Texten aus dem Vertrag.
  - Prüfung: standard · `review-prompt.node.test.ts` grün, Suche in `src/shared/i18n/` · manual
- [ ] Commit-Vorschlag: Diff gekürzt über den Schutzsatz (Kopf, `[…]`, Ende) statt an der Zeilengrenze; Studio: Grenze 60 000 Bytes wie heute mit `too-large`.
  - Prüfung: standard · `commit-suggest.test.ts`, `studio/ideation.test.ts` grün, sichtbarer Unterschied nur beim Kürzen · manual
- [ ] Die Mail-Zusammenfassung bekommt einen wörtlichen Test (heute keiner).
  - Prüfung: standard · neuer Test · manual

## Comments
