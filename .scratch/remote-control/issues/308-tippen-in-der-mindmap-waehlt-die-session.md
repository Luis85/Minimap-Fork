---
stage: verify
---

# 308: Tippen in der Mindmap wählt die Session für das Eingabefeld

**What to build:** Ein Tipp auf eine Session in der Mindmap öffnet sie nicht mehr, sondern macht sie aktiv. Das Eingabefeld der Mindmap gilt dann ihr.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-112 · Verwandt: 71 (Mindmap), 248 (Beendetes bleibt), 269 (Feld mit Session verknüpfen), 307 (Weg zurück im Feld), 309 (andere Knoten als Kontext)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Wenn ich auf einer minimap bin, tappe ich die einzelnen sessions, der minimap composer ist dann für diese session aktiv.“

**Nutzen:** Man steuert mehrere Sessions von der Karte aus, ohne jede zu öffnen und wieder zu verlassen.

## Befund

**Belegt** (nur gelesen):

- Ein Tipp öffnet heute den Chat (`tap` in `MindMap.vue`). Hervorgehoben ist fest der Chat, von dem aus die Karte aufging.
- Das Eingabefeld schreibt nicht in eine Session, sondern beginnt immer einen Zweig dieses einen Chats („Abzweigen“). Beim Zusammenführen wählt ein Tipp schon heute aus.
- Anhänge und Einträge aus Minimap nimmt das Feld der Mindmap nicht an.
- In eine Session von außerhalb schreiben kann das Feld auf anderen Seiten schon (269); den Weg gibt es also.

## Abnahmekriterien

- [ ] Ein Tipp macht eine Session aktiv: Der Knoten ist deutlich hervorgehoben, auch ohne Farbe, und das Eingabefeld nennt sie beim Namen. Die Karte springt dabei nicht.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Beim Öffnen der Mindmap ist der Chat aktiv, aus dem man kam.
  - Prüfung: standard · Komponententest
- [x] Senden schreibt in die aktive Session, und die Karte bleibt offen. Arbeitet sie gerade, wartet die Nachricht wie im Chat. Am Knoten ist zu sehen, dass sie angekommen ist.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Der Knopf aus 307 öffnet die aktive Session. Ein zweiter Tipp auf den aktiven Knoten tut dasselbe.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Angefangener Text gehört zu seiner Session: Beim Wechsel erscheint der jeweilige Text, keiner geht verloren oder an die falsche Session. Es ist derselbe Entwurf wie im Chat.
  - Prüfung: critical · Komponententest
- [x] „Abzweigen“ bleibt am Feld erreichbar und beginnt den Zweig bei der aktiven Session. Vor dem Senden ist eindeutig zu sehen, ob man schreibt oder abzweigt.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Nimmt die aktive Session nichts an, etwa weil sie archiviert ist oder eine Freigabe offen steht, sagt das Feld den Grund und wie es weitergeht. Der Text bleibt.
  - Prüfung: critical · Komponententest je Fall
- [x] Zusammenführen bleibt, wie es ist; danach ist wieder die vorher aktive Session aktiv.
  - Prüfung: standard · vorhandene Tests, Komponententest
- [ ] Vorleser hören, welche Session aktiv ist, und erreichen Wählen und Öffnen getrennt.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual

## Comments

- 27.12.2026, Feedback: Annahme: „für diese session aktiv“ heißt, die Nachricht geht in diese Session. Heute zweigt das Feld ab. Der Nutzer ist gefragt.
- 27.12.2026, Feedback: Damit ändert sich 307: Der Weg zurück führt in die aktive Session, nicht immer in die, aus der man kam.
- 27.12.2026, Projektleitung: Freigegeben, gleich nach 283 und 307, als eigener Push. Senden schreibt in die aktive Session, wie angenommen; so lese ich auch den Nutzer. „Abzweigen“ bleibt daneben. Sagt der Nutzer etwas anderes, trägt Feedback es hier ein. 307 baut den Knopf gleich so, dass er später zur aktiven Session führt. Vor dem Push bitte ein Bild mit gewählter Session für den Nutzer.
- 28.12.2026, Umsetzung: Gebaut im Zweig `halt/372-308`, noch nicht gepusht; Kriterien nach grüner CI. Bild: [gewählt, Abzweigen, offene Freigabe bei 320 px](../bilder/308-session-waehlen.png).
  - Ein Tipp wählt, der zweite Tipp oder der Knopf im Feld öffnet. Am gewählten Knoten steht zusätzlich zum Rand ein Stift, Vorleser hören „Gewählt, noch einmal tippen öffnet den Chat“. Die Karte bleibt beim Wechsel dieselbe und rollt nicht.
  - Das Feld schreibt auf demselben Weg wie das verknüpfte Feld aus 269 (`use-target-message.ts`), mit dem Entwurf und den Anhängen des Chats. Der Knoten zeigt nach dem Senden die letzte oder wartende Nachricht, bis die Liste einen neuen Kern nennt.
  - „Abzweigen“ ist ein eigener Knopf neben „Senden“. Danach steht „Ab „Titel““ über dem Text, und der Knopf heißt „Abzweigen“; das Kreuz schaltet zurück.
  - Nimmt die Session nichts an, steht der Grund über dem Feld und daneben der Weg: „Anfrage ansehen“, „Antworten“, „Chat öffnen“, bei fehlendem Recht die Einstellungen, bei einer archivierten „Anderer Chat“. Bei 320 px weicht dort das Statuswort dem Namen; am Knoten steht es weiter.
  - Der frühere eigene Text der Mindmap gilt nur noch beim Zusammenführen. Ein vor dem Update dort angefangener Gedanke erscheint deshalb erst unter „Zusammenführen“.
  - Offen: Der Nutzer hat die Annahme „Senden schreibt in die Session“ noch nicht selbst bestätigt; VoiceOver und Bedienung am iPhone.
- 28.12.2026, Entscheidung des Nutzers: Bilder angesehen und angenommen. Senden schreibt in die gewählte Session, ein zweiter Tipp öffnet sie, „Abzweigen“ ist der eigene Knopf daneben. Offen bleiben die Probe am iPhone und VoiceOver.
- 28.12.2026, Umsetzung: CI grün auf `54edb03aa3` (Lauf 52304782169), läuft in der App. Belegt durch `MapDock.test.ts` und `ChatTree.test.ts`. Offen: 1 (Hervorhebung und ruhige Karte am Gerät ansehen) und 9 (Vorleser).
