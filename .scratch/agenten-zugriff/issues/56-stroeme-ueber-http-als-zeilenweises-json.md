# 56: Ströme über HTTP als zeilenweises JSON

**What to build:** Ein Skript abonniert einen Strom des Katalogs über `POST /api/v1/stream/<bereich>.<verb>` und bekommt je Zeile einen Rahmen.

**Type:** task

**Blocked by:** 55, 38

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 150, 171

**Anforderungen:** A5, A11

Form und Gründe: ADR `0054`. Lebenszeichen und Leerlauf wie der Server von Remote Control heute (`src/main/adapters/remote-control/stream.ts`, `index.ts`). Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: der neue Grund `connection-reset` in Kriterium 3. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] Die Antwort ist `application/x-ndjson`: zuerst die Momentaufnahme, dann die Änderungen, mit denselben Rahmen wie die CLI mit `--json`; `since` in der Eingabe gibt ab einer Folgenummer wieder.
  - Prüfung: standard · Test: gleicher Strom über CLI und HTTP, gleiche Zeilen · manual
- [ ] Alle 5 s kommt ein Rahmen als Lebenszeichen; er hält die Verbindung unter der Leerlaufgrenze von 15 s.
  - Prüfung: standard · Test: Ein Strom ohne Änderung bleibt 20 s offen · manual
- [ ] Das Tor beendet den Strom mit einem geschlossenen Grund als letzter Zeile, und danach kommt kein Element mehr an: `access-revoked`, wenn Erteilung oder Token enden; `server-disabled` nach Stoppen des Endpunkts oder Ausschalten des Schalters; `connection-reset` (neu) nach „Token erneuern“ (E171).
  - Prüfung: critical · Test je Auslöser: letzte Zeile und Ende der Verbindung · manual
- [ ] Ein Strom zählt zu den höchstens 64 offenen Aufrufen von `/api/v1` aus 55; der nächste wird mit einem geschlossenen Grund abgewiesen.
  - Prüfung: standard · Test mit 64 offenen Strömen und einem weiteren · manual
- [ ] Trennt der Aufrufer die Verbindung, hält der Kern keinen Abonnenten mehr.
  - Prüfung: standard · Test: Zahl der Abonnenten ist nach dem Trennen 0 · manual

## Comments
