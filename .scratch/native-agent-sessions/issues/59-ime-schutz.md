# 59: Eingabemethoden im Composer zusätzlich über keyCode 229 schützen

**What to build:** Ergänze die Prüfung „Komposition läuft“ im Composer um `keyCode === 229`, damit Enter während einer IME-Eingabe nie sendet.

**Type:** task

**Blocked by:** —

**Status:** needs-triage

[Recherche AI Elements Vue und vue-llm, Empfehlung 5](../research/2026-12-20-ai-elements-vue-und-vue-llm.md) · Stelle heute: `src/renderer/src/sessions/native-composer.ts` (Zeile 35–44); Muster: vue-llm `use-prompt-input.ts`

## Abnahmekriterien

- [ ] Enter mit `isComposing` oder mit `keyCode === 229` sendet nicht und fügt keinen Zeilenumbruch ein, der die Komposition stört.
- [ ] `native-composer.node.test.ts` belegt beide Fälle und dass Enter ohne Komposition weiter sendet.

## Comments
