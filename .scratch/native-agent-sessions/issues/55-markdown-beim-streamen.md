# 55: Markdown schon beim Streamen darstellen

**What to build:** Zeige die laufende Antwort im nativen Chat blockweise als Markdown: Fertige Blöcke erscheinen sofort gerendert, nur der offene letzte Block bleibt bis zu seinem Ende Klartext.

**Type:** task

**Blocked by:** —

**Status:** needs-triage

[Recherche AI Elements Vue und vue-llm, Empfehlung 1](../research/2026-12-20-ai-elements-vue-und-vue-llm.md) · Stelle heute: [`NativeTranscript.vue`](../../../src/renderer/src/components/sessions/NativeTranscript.vue) (Zeile 50–67)

## Umfang

Nachbau des Musters aus ai-elements `MessageResponse.vue` ohne dessen Abhängigkeit `vue-stream-markdown`: Die Zerlegung in fertige Blöcke und offenen Rest ist ein reines Modul ohne DOM unter `src/renderer/src/sessions/`. Gerendert wird mit dem vorhandenen markdown-it-Weg und `inertHtml`. Der Präfix der fertigen Blöcke wird zwischengespeichert, damit nicht jedes Fragment alles neu rendert.

## Abnahmekriterien

- [ ] Fertige Blöcke (Absatz, Überschrift, Liste, Zitat, Tabelle, abgeschlossener Codeblock) erscheinen während des Streamens gerendert. Ein offener Codeblock oder eine unvollständige Liste bleibt bis zum Abschluss Klartext und springt danach nicht um.
- [ ] Die Zerlegung ist als `*.node.test.ts` belegt: Grenzfälle offener Zaun, eingerückter Code, Tabelle über mehrere Fragmente, Fragment mitten im Wort. Ein bereits gerenderter Block wird bei neuen Fragmenten nicht erneut gerendert.
- [ ] Suche, Lesepunkt (`use-native-reading.ts`), Folgen ans Ende (`use-follow-end.ts`) und die gebündelte Ansage bleiben unverändert; ein Komponententest prüft das beim Streamen.
- [ ] Keine neue Abhängigkeit, kein zweiter Markdown-Parser. Live in der App mit einer gestreamten Antwort mit Überschrift, Liste und Codeblock geprüft.

## Comments
