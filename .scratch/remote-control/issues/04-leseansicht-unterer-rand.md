---
stage: build
---

# 04: Leseansicht am Rechner: Wege unten, Verlauf lesbar

**What to build:** Die Leseansicht zeigt unten, dass und warum man nur liest, mit „Übernehmen“ oder „Fortsetzen“; eigene Nachrichten haben eine Fläche.

**Type:** task

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 7, 8, 11

**Anforderungen:** A4

## Hinweise zum Bau

- Entwurf: `prototype/leseansicht/LeseansichtNeu.vue`. „In neuem Chat fortsetzen“ kommt erst mit 07.
- Ursache der fehlenden Fläche: `MarkdownView` hat mehrere Wurzeln, die Scope-ID des Elternteils kommt nicht an. `ReadingRow` nutzt auch `ProfileHistoryRows.vue`; dasselbe Muster steht in `agent-inbox/InboxMessageBody.vue`.
- Betroffene Tests: `ReadingView.test.ts`, `ReadingView.ssr.test.ts`, `SessionHeader*.test.ts`, `reading.node.test.ts` (`liveLine`), E2E `beendete-fortsetzen` und `beendete-nachlesen`.

## Abnahmekriterien

- [ ] Unten stehen „Nur lesen“, der Ort und die Knöpfe; die Zeile über dem Verlauf und „Übernehmen“ im Kopf gibt es in der Leseansicht nicht mehr.
  - Prüfung: standard · Komponententest und Bild bei 1030 und 420 px · studio
- [ ] „Übernehmen“ erscheint genau einmal und nur bei Claude im Terminal; es kopiert `/bg` und meldet das.
  - Prüfung: standard · Komponententest · studio
- [ ] Eine beendete Session zeigt „Fortsetzen“ genau einmal, unten, als Hauptknopf.
  - Prüfung: standard · Komponententest, E2E `beendete-fortsetzen` · manual
- [ ] Eigene Nachrichten haben die Fläche aus dem Entwurf, auch mit gerendertem Markdown.
  - Prüfung: standard · Test, der ohne die Korrektur rot ist · manual
- [ ] Die Statuszeile am Ende des Verlaufs entfällt.
  - Prüfung: standard · Komponententest · manual

## Comments

- Gebaut in Welle 1 (24884e9e5, 829f2d775), Prüfung am Ende. Offen: E2E und volle Typprüfung aus der CI, Blick in die echte App.
