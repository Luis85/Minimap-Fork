# 56: Überlegung des Modells als ruhige Zeile zeigen

**What to build:** Nimm die Überlegung (Reasoning/Thinking) der Provider als eigene Ereignisart auf und zeige sie im nativen Chat als eingeklappte Zeile mit Statuswort und Dauer.

**Type:** task

**Blocked by:** —

**Status:** needs-triage

[Recherche AI Elements Vue und vue-llm, Empfehlung 2](../research/2026-12-20-ai-elements-vue-und-vue-llm.md) · Stellen heute: `src/main/adapters/claude-native/messages.ts` (Zeile 55–57), `src/main/adapters/codex/turn.ts` (Zeile 125–128), `src/shared/sessions/native-session.ts` (Zeile 65–92)

## Entscheidung

Orchestrator-Vorgabe vom 20.12.2026 (Nutzer: „erstelle für alle empfehlungen ein ticket und nimm sie mit auf im inkrement“; die Frage zeigen/nur Dauer/nichts blieb offen): Die Zeile ist eingeklappt und zeigt Statuswort und Dauer; der Text der Überlegung öffnet sich nur auf Klick. Kein Shimmer, kein selbsttätiges Auf- oder Zuklappen. Die Überlegung wird wie Antworttext im Journal der Session gehalten, mit derselben Größengrenze. Ändert der Nutzer die Vorgabe, gilt seine.

## Abnahmekriterien

- [ ] `native-session.ts` hat eine Ereignisart für Überlegung, mit Valibot-Schema. Claude-, Codex- und Gemini-Adapter bilden ihre Überlegung darauf ab; ein Provider ohne Überlegung liefert keine Zeile.
- [ ] Die Zeile zeigt während des Laufs das Statuswort („überlegt“) und danach die Dauer; Texte nur aus den Katalogen de/en, keine erklärenden Hinweistexte.
- [ ] Aufklappen ist mit Tastatur erreichbar und wird angesagt; der Inhalt wird nicht je Fragment angesagt. Folgen ans Ende und Lesepunkt bleiben unverändert.
- [ ] Tests mit Fake-Providern: Überlegung vor Text, ohne Text, abgebrochener Lauf, Neustart aus dem Journal, Größengrenze.

## Comments

- 21.12.2026 (Gesamtreview, Nutzerentscheidung „Ollama auf reasoning“): Ollama meldet seine Denkschritte jetzt auch als `reasoning` mit `observedAt` und leerem Text an Beginn und Ende (`src/main/adapters/ollama/run.ts`); der Sonderweg `thinking-delta` in Zeitleiste, `NativeActivity.vue` und Warteschlange ist entfernt, ebenso das Wort „Denken“. Gespeicherte `thinking-delta`-Ereignisse bleiben lesbar: Das Schema bildet sie beim Lesen 1:1 auf `reasoning` mit derselben Folgenummer und `observedAt: 0` ab (`native-session.ts`), darum zeigt eine alte Überlegung „Überlegt · 0 s“. Bricht eine Ollama-Antwort ab, fehlt die Endmarke; die Zeile endet als unterbrochen. Tests: `tests/unit/main/adapters/ollama/run.test.ts`, `loop.test.ts`, `tests/unit/main/sessions/native-store.test.ts` (altes Journal, `fixtures/native-agent-sessions/journal-thinking-delta.json`), `native-timeline.node.test.ts`, `NativeChat.ollama.test.ts`.
