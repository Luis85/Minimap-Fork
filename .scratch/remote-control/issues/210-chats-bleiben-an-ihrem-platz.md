---
stage: verify
---

# 210: Chats bleiben an ihrem Platz und lassen sich per Ziehen sortieren

**What to build:** In der Übersicht am Handy behält jedes Gespräch seinen Platz, egal welchen Status es hat. Die Reihenfolge bestimmt der Nutzer durch Ziehen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-013 · Verwandt: 96 (gruppieren, sortieren, Favoriten), 120 (eigene Gruppen), 201 (Wischgesten), 203 (Zweige in der Übersicht), 208 (Projektauswahl)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · ändert Entscheidung 97, berührt 98 und 99

## Anlass

Vom Nutzer am 26.12.2026: „die sortierung der sessions auf mobile ist verwirrend. Sessions sollen sich nicht aufgrund ihres status bewegen dürfen, der user kann sie aber per drag-drop sortieren“

**Nutzen:** Man findet jeden Chat dort wieder, wo man ihn zuletzt gesehen hat, und tippt nicht versehentlich auf einen anderen, weil die Liste gerade umspringt.

## Befund

**Belegt (im Code gelesen, Stand `1d16a9c7a0`):** Drei Stellen verschieben Gespräche von selbst.

- Vorgabe ist die Gruppierung nach Status (`usualOrder()` in `src/renderer/src/phone/sessions/session-groups.ts:15`). Beginnt oder endet ein Lauf, wechselt das Gespräch die Gruppe.
- Vorgabe der Sortierung ist die letzte Aktivität (`sorted()`, Zeile 41). Jede neue Antwort schiebt ein Gespräch nach oben.
- Der Rechner schickt die Liste schon nach Status und Aktivität geordnet (`src/shared/remote/rows.ts:82`). Das wirkt überall, wo das Handy diese Folge übernimmt.

Ziehen gibt es nicht; 120 hat Umsortieren ausdrücklich ausgeklammert. Favoriten und eigene Gruppen liegen schon am Rechner (`session-favorites.ts`, `chat-groups.ts` in `src/main/adapters/app-data`), eine eigene Reihenfolge nicht.

## Abnahmekriterien

- [x] Ändert sich der Status eines Chats oder kommt eine Antwort dazu, bleibt sein Gespräch in der Vorgabe an derselben Stelle. Status und offene Frage aktualisieren sich in der Zeile.
  - Prüfung: standard · Komponententest mit wechselndem Status und neuer Aktivität · manual
- [x] Die Gruppierung nach Status entfällt. Wer sie gewählt hatte, bekommt die eigene Reihenfolge ohne Fehlermeldung.
  - Prüfung: standard · Unit-Test mit gespeicherter alter Wahl · manual
- [x] Jede Zeile nennt ihren Status als Wort; was den Nutzer braucht, ist ohne Verschieben erkennbar. Die Zahl am Reiter bleibt.
  - Prüfung: standard · Komponententest · manual
- [ ] Ein Gespräch lässt sich mit dem Finger an eine andere Stelle ziehen. Seine Zweige gehen mit. Rollen, Antippen und die Wischgesten vom Rand lösen kein Ziehen aus, und am Listenrand rollt die Liste mit.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [x] Während des Ziehens verschiebt eine Aktualisierung nichts unter dem Finger. Loslassen außerhalb oder Abbrechen ändert nichts.
  - Prüfung: standard · Komponententest · manual
- [x] Ziehen geht innerhalb der Favoriten und innerhalb jeder Gruppe.
  - Prüfung: standard · Komponententest · manual
- [x] Ein neuer Chat steht oben, ohne die Folge der übrigen zu ändern. Ein neuer Zweig steht unter seinem Ursprung.
  - Prüfung: standard · Unit-Test · manual
- [x] Die Reihenfolge gilt auf jedem gekoppelten Handy und übersteht Neuladen und Neustart der App. Zum Ändern braucht es dasselbe Recht wie für Favoriten; der Rechner prüft es.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest · manual
- [ ] Umsortieren geht auch ohne Ziehen, etwa mit „Nach oben“ und „Nach unten“, und wird vorgelesen.
  - Prüfung: review · Komponententest, dazu VoiceOver · manual
- [x] Bei 390 und 320 px ist nichts abgeschnitten, und jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Die eigene Reihenfolge wird die Vorgabe. Die Sortierungen „zuletzt aktiv“, „am längsten ruhig“ und „Titel“ bleiben als bewusste Wahl; nur dort dürfen sich Gespräche durch Aktivität bewegen, und dort lässt sich nicht ziehen. Ziehen zwischen Gruppen gehört nicht dazu. Die Reihenfolge der Sessions am Rechner ändert sich nicht.
- 26.12.2026, Projektleitung: angenommen, vor 208. Die Annahmen von Feedback gelten, solange der Nutzer nichts anderes sagt.
- 26.12.2026, Umsetzung: Gebaut. Die Übersicht beginnt ohne Gruppen in der eigenen Reihenfolge; die liegt am Rechner (`chat-order.json`) und gilt auf jedem Handy. „Ordnen“ über der Liste zeigt je Gespräch einen Griff und zwei Knöpfe; darin öffnet ein Tipper nichts, und die Zweige sind eingeklappt. Gezogen wird nur am Griff, damit Rollen und Antippen bleiben. Auch Zweige stehen jetzt in fester Folge statt nach Dringlichkeit; sind es mehr als drei, bleiben die dringendsten sichtbar. Wer „Zuletzt aktiv“ bewusst gewählt hatte, muss es einmal neu wählen, weil es bisher die Vorgabe war. Im Browser bei 390 und 320 px gezogen und angesehen, alle Ziele 44 px. Tests: `ChatOrder.test.ts`, `reorder.node.test.ts`, `order.test.ts`. Offen: Ziehen, Mitrollen und VoiceOver am iPhone.
- 26.12.2026, Umsetzung: `Entwurf grün` für `1fef366408` ([Lauf 51989890113](https://github.com/MichaelKayos/Minimap/actions/runs/51989890113)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen bleiben Ziehen und VoiceOver am iPhone.
