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
- [ ] Beim Öffnen der Mindmap ist der Chat aktiv, aus dem man kam.
  - Prüfung: standard · Komponententest
- [ ] Senden schreibt in die aktive Session, und die Karte bleibt offen. Arbeitet sie gerade, wartet die Nachricht wie im Chat. Am Knoten ist zu sehen, dass sie angekommen ist.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Der Knopf aus 307 öffnet die aktive Session. Ein zweiter Tipp auf den aktiven Knoten tut dasselbe.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Angefangener Text gehört zu seiner Session: Beim Wechsel erscheint der jeweilige Text, keiner geht verloren oder an die falsche Session. Es ist derselbe Entwurf wie im Chat.
  - Prüfung: critical · Komponententest
- [ ] „Abzweigen“ bleibt am Feld erreichbar und beginnt den Zweig bei der aktiven Session. Vor dem Senden ist eindeutig zu sehen, ob man schreibt oder abzweigt.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Nimmt die aktive Session nichts an, etwa weil sie archiviert ist oder eine Freigabe offen steht, sagt das Feld den Grund und wie es weitergeht. Der Text bleibt.
  - Prüfung: critical · Komponententest je Fall
- [ ] Zusammenführen bleibt, wie es ist; danach ist wieder die vorher aktive Session aktiv.
  - Prüfung: standard · vorhandene Tests, Komponententest
- [ ] Vorleser hören, welche Session aktiv ist, und erreichen Wählen und Öffnen getrennt.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual

## Comments

- 27.12.2026, Feedback: Annahme: „für diese session aktiv“ heißt, die Nachricht geht in diese Session. Heute zweigt das Feld ab. Der Nutzer ist gefragt.
- 27.12.2026, Feedback: Damit ändert sich 307: Der Weg zurück führt in die aktive Session, nicht immer in die, aus der man kam.
- 27.12.2026, Projektleitung: Freigegeben, gleich nach 283 und 307, als eigener Push. Senden schreibt in die aktive Session, wie angenommen; so lese ich auch den Nutzer. „Abzweigen“ bleibt daneben. Sagt der Nutzer etwas anderes, trägt Feedback es hier ein. 307 baut den Knopf gleich so, dass er später zur aktiven Session führt. Vor dem Push bitte ein Bild mit gewählter Session für den Nutzer.
- 28.12.2026, Entscheidung des Nutzers: Bilder angesehen und angenommen. Senden schreibt in die gewählte Session, ein zweiter Tipp öffnet sie, „Abzweigen“ ist der eigene Knopf daneben. Offen bleiben die Probe am iPhone und VoiceOver.
