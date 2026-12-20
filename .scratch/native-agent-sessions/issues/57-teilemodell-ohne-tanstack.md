# 57: Eine Quelle für den Zustand einer Antwort

**What to build:** Führe Text und Zustand (`streaming | done`) einer Antwort direkt in `NativeRow` und baue `@tanstack/ai-vue` aus der Oberfläche aus, sodass die eigene Zeitleiste die einzige Wahrheit ist. Bereinige Doku und ESLint-Regel zum nicht vorhandenen Adapter `src/main/adapters/tanstack-ai/`.

**Type:** task

**Blocked by:** 55, 56

**Status:** needs-triage

[Recherche AI Elements Vue und vue-llm, Empfehlung 3](../research/2026-12-20-ai-elements-vue-und-vue-llm.md) · Stellen heute: `src/renderer/src/composables/use-native-stream.ts` (Zeile 45–56), `docs/architecture.md` (Zeile 168), `eslint.config.js` (Zeile 93–103)

## Umfang

Ticket 06 dieses Bereichs hat TanStack AI bewusst gewählt. Darum zuerst ein ADR unter `docs/adr/` (nächste freie Nummer), das die Ablösung begründet. Muster: Teile je Antwort wie `UIMessage.parts` im AI SDK und `types.ts` in vue-llm, aber als eigenes Valibot-Modell in `src/shared/sessions/`.

## Abnahmekriterien

- [ ] ADR beschreibt Anlass, Entscheidung und Folgen und verweist auf Ticket 06.
- [ ] `NativeRow` trägt den Antworttext mit `streaming | done`; `texts` und `useChat` entfallen; `@tanstack/ai-vue` ist aus `package.json` entfernt, sofern nichts anderes es nutzt.
- [ ] `docs/architecture.md` und `eslint.config.js` nennen keinen Adapter `tanstack-ai` mehr.
- [ ] Bestehende Tests des nativen Chats (Streaming, Fehler, Abbruch, Neustart aus dem Journal) bleiben grün; ein neuer Test belegt, dass es keinen zweiten Zustand neben der Zeitleiste gibt.

## Comments
