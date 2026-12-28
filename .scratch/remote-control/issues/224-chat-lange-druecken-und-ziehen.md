---
stage: verify
---

# 224: Ein Chat lässt sich durch langes Drücken greifen und ziehen

**What to build:** Langes Drücken auf einen Chat in der Übersicht hebt ihn an; ohne den Finger zu lösen, zieht man ihn an seine neue Stelle.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-027 · Verwandt: 210 (eigene Reihenfolge, Griff unter „Ordnen“), 201 (Wischgesten), 133 bis 137 (Ansichten nach dem Zielbild)

## Anlass

Der Nutzer am 26.12.2026 bei der Abnahme von 210 am iPhone: „chats ziehen geht noch nicht. mir ist die bedienung nicht klar, ich habe longpress versucht, das hat aber nur text markiert“.

**Nutzen:** Sortieren geht mit der Geste, die man vom iPhone kennt, ohne vorher einen Modus zu suchen.

## Befund

**Belegt** (nur gelesen):

- Ziehen gibt es nur nach einem Tipp auf „Ordnen“ (englisch „Arrange“) über der Liste, und dort nur am Griff rechts in der Zeile (`ChatFilters.vue`, `OrderRows.vue`, `use-row-drag.ts`).
- „Ordnen“ geht nur, wenn „Eigene Reihenfolge“ gewählt ist, das Handy steuern darf und eine Gruppe mehr als einen Chat hat (`SessionList.vue`, `use-chat-moves.ts`).
- Die gewöhnliche Zeile (`SessionRow.vue`) kennt kein langes Drücken. Das Markieren von Text ist nur am Griff abgeschaltet.

Das Ziehen über „Ordnen“ klappt am iPhone; das hat der Nutzer am 26.12.2026 bestätigt. Es fehlt nur die Geste auf der gewöhnlichen Zeile.

## Abnahmekriterien

- [ ] Nach etwa einer halben Sekunde Drücken hebt sich die Zeile sichtbar ab und folgt dem Finger. Loslassen an neuer Stelle speichert die Reihenfolge, wie in 210.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Langes Drücken in der Chatliste markiert keinen Text und öffnet kein Menü von iOS. Im Verlauf eines Chats bleibt Markieren möglich.
  - Prüfung: critical · am iPhone vom Homescreen · manual
- [ ] Kurzes Tippen öffnet den Chat, Rollen rollt, Wischen vom Rand wechselt die Ansicht. Bewegt sich der Finger vor Ablauf der Zeit, beginnt kein Ziehen. Nach dem Ziehen öffnet sich der Chat nicht.
  - Prüfung: critical · Komponententest, dazu am iPhone · manual
- [x] Zweige gehen mit, und am Rand der Liste rollt sie mit.
  - Prüfung: standard · Komponententest · manual
- [x] Lässt sich gerade nicht ziehen, etwa bei „Zuletzt aktiv“, sagt langes Drücken das in einem Satz und bietet „Eigene Reihenfolge“ an. Es stellt nichts von selbst um.
  - Prüfung: standard · Komponententest
- [x] „Ordnen“ mit „Nach oben“ und „Nach unten“ bleibt, damit es auch ohne Ziehen geht.
  - Prüfung: standard · vorhandene Tests

## Comments

- 26.12.2026, Feedback: Annahme: Langes Drücken kommt zu „Ordnen“ dazu und ersetzt es nicht. Die halbe Sekunde ist ein Vorschlag, am iPhone abzustimmen.
- 26.12.2026, Projektleitung: Angenommen, zusammen mit 133, weil dort dieselbe Liste umzieht.
- 27.12.2026, Umsetzung: **Gebaut**, zusammen mit 133, örtlich auf `halt/133`. Nach 450 ms hebt sich die Zeile; bis dahin darf der Finger 8 px zittern. Mit der Maus zieht weiter nur der Griff unter „Ordnen“. Am iPhone zu prüfen: kein markierter Text, kein Menü von iOS, die Dauer. Dass die Liste am Rand mitrollt, ist derselbe Code wie beim Griff; einen eigenen Test dafür gibt es nicht.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 5, 6 belegt. Offen: 4: Test für das Mitrollen am Rand. 1–3: iPhone.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`ChatOrder.test.ts`): Am Rand rollt die Liste mit, in der Mitte nicht, und nach dem Loslassen steht sie (4). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 4. Der Rest braucht das iPhone oder VoiceOver.
