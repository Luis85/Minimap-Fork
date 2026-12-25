# 52: HTTP-Gesicht als reine Funktion

**What to build:** Ein Modul `src/shared/agent-api/http-face.ts` bildet eine HTTP-Anfrage auf einen Aufruf des Katalogs und die Antwort des Tors auf Status und Rumpf ab, ohne Listener und ohne Token.

**Type:** task

**Blocked by:** 51, 39, workflow-board/68

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0); offen sind nur Punkte zu Geräten am Tor

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71, 97, 150, 198, 202

**Anforderungen:** A3, A4, A11, A26

Entwurf: [HTTP und Remote Control](../../architecture/research/einordnung/f-http.md), Teil 5.2 bis 5.4. ADR `0054`. Grenzwerte, Fristen, Schalter und die Kriterien je Betriebssystem (A26) stehen beim Listener (55): Dieses Modul öffnet keinen Socket. Zu Kriterium 6: Das Tor aus Pull Request #351 nimmt den Ordner des Aufrufs schon als eigenes Feld (`GateCall.folder` in `src/main/agent-api/gate.ts`) und antwortet ohne ihn für ein Token mit Lauf `outside-scope` (`src/main/agent-api/token-hold.ts`); MCP über HTTP liest dieselbe Kopfzeile (`FOLDER_HEADER` in `src/main/adapters/mcp-http/http-host.ts`). Nicht geprüft: wie ein Pfad mit Zeichen außerhalb von ASCII in der Kopfzeile ankommt; das Ticket klärt es mit einem Test. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: die Namen der neuen Gründe in Kriterium 2 und die Zahl in Kriterium 7 (ADR `0054`, „Offen“). Stand je Befund der ersten und der zweiten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18 und 19.

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Gebaut wird erst, wenn der Nutzer das Gate für dieses Ticket freigibt.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19. Die erneute Prüfung steht aus.

## Abnahmekriterien

- [ ] `POST /api/v1/call/<bereich>.<verb>` mit der Eingabe als JSON ergibt `{ operation, input, folder }`; `folder` ist der Wert der Kopfzeile `X-Minimap-Folder`, unverändert, und fehlt ohne sie (E198). `GET /api/v1/catalog` und `/catalog/<id>` fallen auf `catalog.list` und `catalog.describe`, ohne eigenen Handler.
  - Prüfung: standard · Unit-Test der Funktion je Pfad, mit und ohne Kopfzeile · manual
- [ ] Der Rumpf der Antwort ist dieselbe Hülle wie bei der CLI mit `--json`; der Status folgt allein der Klasse des Grundes (200, 400, 401, 403, 404, 409, 500, 503). Jeder Grund, den Gesicht oder Listener selbst nennen (Frist abgelaufen, Rumpf zu groß, zu viele Aufrufe, Antwort zu groß), steht mit seiner Klasse in der geschlossenen Menge der Gründe der Agenten-API. Einen Grund `connection-reset` gibt es nicht (E202).
  - Prüfung: standard · Test: gleiche Operation über CLI-Gesicht und HTTP-Gesicht, gleicher Rumpf; Regeltest: jeder Grund, den das Gesicht nennt, hat eine Klasse und damit einen Status · manual
- [ ] Eine andere Hauptnummer im Pfad antwortet `api-version-mismatch`. `GET` gilt nur für die zwei Pfade des Katalogs; alles andere ist `POST`, und jede weitere Methode wird abgewiesen. Eine Abfragezeile wird abgewiesen: Weder Eingabe noch Token noch Ordner stehen je in der Adresse.
  - Prüfung: critical · Test je Fall · manual
- [ ] `POST` ohne `Content-Type: application/json` oder mit einem Rumpf, der kein JSON-Objekt ist, ergibt einen Grund der Klasse `input` (Status 400) und keinen Aufruf des Tors.
  - Prüfung: critical · Test je Fall; Zähler der Aufrufe des Tors bleibt 0 · manual
- [ ] Das Modul importiert nichts aus `src/main` und kennt keinen Aufrufer; den gibt ihm der Listener.
  - Prüfung: review · Grenzprüfung (die Qualitätsprüfung der Änderung) · manual
- [ ] Der Ordner kommt nur aus der Kopfzeile, nie aus Adresse oder Rumpf, und das Gesicht prüft ihn nicht: Das Tor bekommt ihn als Ordner des Aufrufs und entscheidet. Für einen Aufrufer mit Lauf (Token je Session eines Laufs, den Minimap führt) geht ein Aufruf mit der Kopfzeile in seinem Arbeitsordner durch; ohne Kopfzeile oder mit einem Ordner außerhalb antwortet das Tor `outside-scope`. Ein Aufrufer ohne Lauf braucht die Kopfzeile nicht.
  - Prüfung: critical · Test: Funktion und Tor mit einem Aufrufer mit Lauf, je mit Kopfzeile im Arbeitsordner, ohne Kopfzeile und mit fremdem Ordner; Test mit einem Aufrufer ohne Lauf und ohne Kopfzeile · manual
- [ ] Eine Antwort über 4 MiB (`MCP_REPLY_MAX_BYTES`, dieselbe Grenze wie am MCP-Gesicht; Startwert nach A26) ersetzt das Gesicht durch den Grund `reply-too-large`; es schneidet nie ab.
  - Prüfung: standard · Test knapp unter und knapp über der Grenze · manual

## Comments
