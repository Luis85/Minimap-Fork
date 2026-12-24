# 52: HTTP-Gesicht als reine Funktion

**What to build:** Ein Modul `src/shared/agent-api/http-face.ts` bildet eine HTTP-Anfrage auf einen Aufruf des Katalogs und die Antwort des Tors auf Status und Rumpf ab, ohne Listener und ohne Token.

**Type:** task

**Blocked by:** 51, 39, workflow-board/68

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71, 97, 150

**Anforderungen:** A3, A4, A11

Entwurf: [HTTP und Remote Control](../../architecture/research/einordnung/f-http.md), Teil 5.2 bis 5.4. ADR `0054`.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] `POST /api/v1/call/<bereich>.<verb>` mit der Eingabe als JSON ergibt `{ operation, input }`; `GET /api/v1/catalog` und `/catalog/<id>` fallen auf `catalog.list` und `catalog.describe`, ohne eigenen Handler.
  - Prüfung: standard · Unit-Test der Funktion je Pfad · manual
- [ ] Der Rumpf der Antwort ist dieselbe Hülle wie bei der CLI mit `--json`; der Status folgt der Klasse des Grundes (200, 400, 401, 403, 404, 409, 500, 503).
  - Prüfung: standard · Test: gleiche Operation über CLI-Gesicht und HTTP-Gesicht, gleicher Rumpf · manual
- [ ] Eine andere Hauptnummer im Pfad antwortet `api-version-mismatch`; alles mit Wirkung ist `POST`; Eingabe oder Token in der Abfragezeile werden abgewiesen.
  - Prüfung: critical · Test je Fall · manual
- [ ] Das Modul importiert nichts aus `src/main` und kennt keinen Aufrufer; den gibt ihm der Listener.
  - Prüfung: review · Grenzprüfung (`npm run quality:change`) · manual

## Comments
