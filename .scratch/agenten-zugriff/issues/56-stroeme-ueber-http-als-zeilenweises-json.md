# 56: Ströme über HTTP als zeilenweises JSON

**What to build:** Ein Skript abonniert einen Strom des Katalogs über `POST /api/v1/stream/<bereich>.<verb>` und bekommt je Zeile einen Rahmen.

**Type:** task

**Blocked by:** 55, 38

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 150

**Anforderungen:** A5, A11

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Die Antwort ist `application/x-ndjson`: zuerst die Momentaufnahme, dann die Änderungen, mit denselben Rahmen wie die CLI mit `--json`; `since` in der Eingabe gibt ab einer Folgenummer wieder.
  - Prüfung: standard · Test: gleicher Strom über CLI und HTTP, gleiche Zeilen · manual
- [ ] Ein Rahmen als Lebenszeichen hält die Verbindung; endet Erteilung, Token oder Schalter, ist die letzte Zeile ein geschlossener Grund, und kein weiteres Element kommt an.
  - Prüfung: critical · Test: Token widerrufen, Strom endet · manual
- [ ] Trennt der Aufrufer die Verbindung, hält der Kern keinen Abonnenten mehr.
  - Prüfung: standard · Test: Zahl der Abonnenten ist nach dem Trennen 0 · manual

## Comments
