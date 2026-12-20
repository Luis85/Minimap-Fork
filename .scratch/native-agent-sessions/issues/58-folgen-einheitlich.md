# 58: Folgen ans Ende überall gleich

**What to build:** Lass die laufende Werkzeugausgabe dieselbe Logik für das Folgen ans Ende nutzen wie der Verlauf.

**Type:** task

**Blocked by:** —

**Status:** needs-triage

[Recherche AI Elements Vue und vue-llm, Empfehlung 4](../research/2026-12-20-ai-elements-vue-und-vue-llm.md) · Stellen heute: `src/renderer/src/components/sessions/NativeToolOutput.vue` (Zeile 8–17) neben `src/renderer/src/composables/use-follow-end.ts`

## Abnahmekriterien

- [ ] `NativeToolOutput.vue` hat keine eigene Folge-Logik mehr, sondern nutzt `use-follow-end.ts`.
- [ ] Wer in der Werkzeugausgabe hochscrollt, wird nicht zurückgezogen; wer am Ende ist, folgt neuen Zeilen. Auswahl von Text hält das Folgen an, wie im Verlauf.
- [ ] Komponententest für Folgen, Anhalten beim Hochscrollen und Wiederaufnahme am Ende.

## Comments
