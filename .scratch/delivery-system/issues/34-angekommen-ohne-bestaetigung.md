---
stage: verify
---

# 34: Angekommen, aber ohne Bestätigung

**What to build:** Reißt die Verbindung ab, nachdem ein Push angekommen ist, erkennt der Kanal-Befehl das und schreibt nichts doppelt.

**Type:** bug

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md)

**Anlass:** Prüfung des Delivery Managers zu Ticket 33, 29.12.2026, Fehler von früher. Der eigene Commit galt als fremde Änderung: Ein angehängter Eintrag stand zweimal im Dokument, und `pausieren` meldete, das Team pausiere schon.

## Abnahmekriterien

- [x] Ein Eintrag steht einmal im Dokument, auch wenn gleich danach jemand anders schrieb.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-verbindung.platform.test.ts`, zwei Fälle, vorher rot
- [x] Die eigene Pause gilt als gesetzt.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-verbindung.platform.test.ts`, vorher rot
- [x] Bleibt das Netz weg, sagt der Befehl, dass es ungewiss ist und man zuerst lesen soll.
  - Prüfung: critical · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-verbindung.platform.test.ts`, vorher rot
- [x] Ist das Lesezeichen kurz nicht lesbar, erscheint Altes nicht wieder als neu.
  - Prüfung: standard · Test · manual
  - Beleg: test · `tests/unit/scripts/session-channel-lesen.platform.test.ts`, „zeigt Altes nicht als neu“, vorher rot

## Comments

- Die abgerissene Verbindung ist gestellt, nicht an einem echten Server erprobt.
- Fehlt der Commit des Lesezeichens ganz, etwa in einem flachen Klon, gilt weiter alles als neu, und jedes Lesen dauert bis zu drei Sekunden länger. Das bleibt in Ticket 31.
