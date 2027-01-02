# 13: Clickdummys im Chat ansehen und Rückmeldung geben

**What to build:** Ein Clickdummy erscheint als Karte im Verlauf. Man sieht ihn dort an, markiert Stellen, und die Rückmeldungen gehen mit der nächsten Nachricht an den Agenten.

**Type:** task

**Blocked by:** 07, 09, design-studio/23

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md) · Entwurf: [Rechner](../../sessions/prototype/neuer-chat/README.md), [Handy](../prototype/handy/README.md)

Ansicht, Markieren und Rückmeldungen gibt es im Studio. design-studio/23 beschreibt den Weg in den Chat mit einem Chip je Rückmeldung; dieses Ticket gibt ihm am Rechner und am Handy denselben Platz.

## Abnahmekriterien

- [ ] Die Karte nennt Titel, Fassung und Stand. „Ansehen“ zeigt den Clickdummy an der Stelle des Verlaufs; der Composer bleibt darunter bedienbar.
  - Prüfung: standard · Komponententest
- [ ] Jede Markierung wird eine nummerierte Rückmeldung mit Stelle und Fassung, steht sofort im Composer und lässt sich einzeln entfernen.
  - Prüfung: critical · Komponententest
- [ ] Gesendet wird über die Zustellung aus design-studio/23. Die nächste Fassung kommt als eigene Karte; die alte bleibt lesbar.
  - Prüfung: critical · Test mit Transport-Fake
- [ ] Dieselben Rückmeldungen stehen im Studio. Abnehmen im Chat und im Studio ist derselbe Stand.
  - Prüfung: critical · Komponententest
- [ ] Am Handy läuft fremder Inhalt so abgeschottet wie im Studio. Geht das nicht, steht dort der Grund und der Weg zum Rechner.
  - Prüfung: critical · Sicherheitsdurchsicht
- [ ] Die Nummer steht auch an der markierten Stelle und hat nach dem Entfernen keine Lücke. Halb Geschriebenes bleibt an seiner Stelle und geht mit, wenn man aus der Ansicht sendet.
  - Prüfung: critical · Komponententest
- [ ] Solange eine Rückmeldung wartet oder halb geschrieben ist, steht „Abnehmen“ weder an der Karte noch in der Ansicht.
  - Prüfung: standard · Komponententest
- [ ] Bei 320 px und mit offener Tastatur sind Titel, Rückweg und markierte Stelle zu sehen. „Zurück“ führt zur Karte.
  - Prüfung: critical · Test im Browser, der misst

## Comments
