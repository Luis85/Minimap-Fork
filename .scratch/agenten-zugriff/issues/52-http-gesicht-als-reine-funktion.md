# 52: HTTP-Gesicht als reine Funktion

**What to build:** Ein Modul `src/shared/agent-api/http-face.ts` bildet eine HTTP-Anfrage auf einen Aufruf des Katalogs und die Antwort des Tors auf Status und Rumpf ab, ohne Listener und ohne Token.

**Type:** task

**Blocked by:** 51, 39, workflow-board/68

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71, 97, 150

**Anforderungen:** A3, A4, A11

Entwurf: [HTTP und Remote Control](../../architecture/research/einordnung/f-http.md), Teil 5.2 bis 5.4. ADR `0054`. Grenzwerte, Schalter und die Kriterien je Betriebssystem (A26) stehen beim Listener (55): Dieses Modul öffnet keinen Socket. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] `POST /api/v1/call/<bereich>.<verb>` mit der Eingabe als JSON ergibt `{ operation, input }`; `GET /api/v1/catalog` und `/catalog/<id>` fallen auf `catalog.list` und `catalog.describe`, ohne eigenen Handler.
  - Prüfung: standard · Unit-Test der Funktion je Pfad · manual
- [ ] Der Rumpf der Antwort ist dieselbe Hülle wie bei der CLI mit `--json`; der Status folgt der Klasse des Grundes (200, 400, 401, 403, 404, 409, 500, 503).
  - Prüfung: standard · Test: gleiche Operation über CLI-Gesicht und HTTP-Gesicht, gleicher Rumpf · manual
- [ ] Eine andere Hauptnummer im Pfad antwortet `api-version-mismatch`. `GET` gilt nur für die zwei Pfade des Katalogs; alles andere ist `POST`, und jede weitere Methode wird abgewiesen. Eine Abfragezeile wird abgewiesen: Weder Eingabe noch Token stehen je in der Adresse.
  - Prüfung: critical · Test je Fall · manual
- [ ] `POST` ohne `Content-Type: application/json` oder mit einem Rumpf, der kein JSON-Objekt ist, ergibt einen Grund der Klasse `input` (Status 400) und keinen Aufruf des Tors.
  - Prüfung: critical · Test je Fall; Zähler der Aufrufe des Tors bleibt 0 · manual
- [ ] Das Modul importiert nichts aus `src/main` und kennt keinen Aufrufer; den gibt ihm der Listener.
  - Prüfung: review · Grenzprüfung (`npm run quality:change`) · manual

## Comments
