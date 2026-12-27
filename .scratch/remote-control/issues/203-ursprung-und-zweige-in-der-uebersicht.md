---
stage: verify
---

# 203: Ursprung und Zweige stehen beide in der Übersicht

**What to build:** Nach dem Abzweigen stehen der ursprüngliche Chat und seine Zweige zusammen in der Übersicht, und jeder lässt sich dort direkt öffnen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-004 · ändert 69 („Ein Baum ist eine Zeile“) · berührt 96 (Gruppen und Favoriten) und 120 (eigene Gruppen)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 70, 71, 98

## Anlass

Vom Nutzer am 26.12.2026: „wenn ich eine session gebranched habe sehe ich sie nicht mehr in der session übersicht, nur noch die neue session.“

**Nutzen:** Man zweigt ab, um an beidem weiterzuarbeiten. Heute wirkt der ursprüngliche Chat wie verschwunden.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):** Der ursprüngliche Chat ist nicht gelöscht. Die Übersicht fasst Gespräche mit Zweigen absichtlich zusammen (Ticket 69).

- `treesOf()` in `src/renderer/src/phone/sessions/tree.ts:26` macht aus einem Chat und allen Zweigen einen Eintrag der Übersicht.
- Als `front` (Zeile 47) gilt der Chat, der den Nutzer am ehesten braucht, bei gleichem Status der jüngste. Direkt nach dem Abzweigen ist das meist der neue.
- `SessionRow.vue` zeigt den Titel des ursprünglichen Chats und klein darunter den des Zweigs. Ein Tipper öffnet `front`, nicht den Chat, dessen Titel groß dasteht.
- Zum Ursprung führen nur die Zeile im Verlauf des Zweigs (`ChatOrigins.vue`) und die Mindmap (`MindMap.vue`).

**Vermutet:** Der Nutzer traf genau diesen Fall. Ob in seiner Liste zusätzlich etwas fehlte, ist am Gerät nicht geprüft.

## Abnahmekriterien

- [x] Nach dem Abzweigen zeigt die Übersicht den ursprünglichen Chat und den neuen Zweig, jeden mit eigenem Titel und Status.
  - Prüfung: standard · Komponententest · manual
- [x] Ein Tipper öffnet genau den Chat, dessen Titel in der Zeile steht.
  - Prüfung: standard · Komponententest · manual
- [x] Zweige stehen eingerückt unter ihrem Ursprung und sind als Zweige erkennbar, auch für Vorleser. Zweige von Zweigen bleiben bei 320 px lesbar.
  - Prüfung: standard · Komponententest und Bilder bei 320 und 390 px · manual
- [x] Bei mehr als drei Zweigen stehen zuerst die, die den Nutzer brauchen oder laufen; der Rest lässt sich aufklappen, und seine Zahl steht da.
  - Prüfung: standard · Komponententest · manual
- [x] Ein Gespräch bleibt in jeder Gruppierung und Sortierung zusammen. Es steht in der Gruppe des Chats, der den Nutzer am ehesten braucht.
  - Prüfung: standard · Unit-Test · manual
- [x] Favorit gilt weiter für das ganze Gespräch, und die Zahl am Reiter ändert sich durch die neue Darstellung nicht.
  - Prüfung: standard · Komponententest · manual
- [x] Ein Chat ohne Zweige sieht aus wie bisher.
  - Prüfung: standard · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Zweige stehen offen unter dem Ursprung statt hinter einem Knopf; die Grenze von drei ist ein Vorschlag. Als Verbesserung aufgenommen, weil das heutige Verhalten so entworfen war. Vor 120 zu klären: Beide ändern dieselbe Liste.
- 26.12.2026, Projektleitung: angenommen, samt Annahmen. Ändert Entscheidung 70 („Ein Baum ist eine Zeile“); der Plan ist beim Bau nachzuziehen. Kommt vor 120, weil beide dieselbe Liste ändern.
- 26.12.2026, Umsetzung: Gebaut. Unter jedem Chat stehen seine Zweige mit eigenem Titel, Status und offener Frage; ein Tipper öffnet genau diesen Chat. Zweige von Zweigen rücken noch einmal ein, tiefere nicht weiter; Vorleser hören „Zweig von …“ mit dem Titel des Ursprungs. Ab dem vierten Zweig stehen die drei dringendsten da, der Rest hinter „n weitere Zweige“. Gruppe, Sortierung, Favorit und die Zahl am Reiter gelten weiter für das ganze Gespräch; weil die Überschrift den dringendsten Status nennt, steht am Ursprung jetzt auch sein eigener. Bilder bei 390 und 320 px angesehen. Die Mindmap öffnet wie bisher bei dem Chat, der dich am ehesten braucht. Tests: `ChatTree.test.ts`, `sessions/tree.node.test.ts`.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux.
