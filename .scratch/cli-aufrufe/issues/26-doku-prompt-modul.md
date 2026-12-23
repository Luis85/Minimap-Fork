# 26: Doku: Prompt-Modul in Architektur und Rezept

**What to build:** `docs/architecture.md` nennt `src/shared/prompts/` und `src/main/prompts/` als den einen Weg zu jedem Text an ein Modell; ein Rezept sagt, wie ein Prompttext oder ein Weg dazukommt.

**Type:** task

**Blocked by:** 16, 17, 18, 19, 20, 21, 22, 23

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Architektur: Zeilen unter „Schichten und Ordner“ und „Was wohin gehört“; Adapter bauen keinen Wortlaut.
  - Prüfung: standard · Inhalt mit dem Code verglichen · manual
- [ ] Rezept `docs/howto/prompttext.md`: Kennung, de und en, Platzhalter und gesperrte Teile, wörtlicher Test, Grenze im Schutzsatz; das Rezept `agent-provider.md` verweist für den Kodierer darauf.
  - Prüfung: review · Rezept an einem neuen Text durchgegangen · manual
- [ ] `research/prompt-inventar.md` als Stand vor der Migration markiert; `docs/breaking-changes.md` nennt `prompts.json` und die geänderten Wortlaute.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
