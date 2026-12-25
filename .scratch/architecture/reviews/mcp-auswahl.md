# Paket agenten-zugriff/41: Auswahl der MCP-Werkzeuge, `search-catalog` und `call-operation`

Geprüft: `git diff ad0b51aed..eab512fce` und Merge c9935769b auf `4f770aacc5c865b5102116da5635ac18e9ccaf44` (`pr-369/agenten-zugriff-41`, enthält stand-m2 6195ca05c und 39 aa1d7b9ca), 25. Dezember 2026. Zwei Prüfer, ein Gegenprüfer.

**Urteil: hält wegen MCP41-1 (P1).** Alle fünf Kriterien sind im Normalfall belegt: Gegenproben zu 2, 3 und 4 werden rot, 622 Regeltests grün. `call-operation` umgeht das Tor nicht (Stufe, own-runs, Halt, Abbruch, Schalter, Ströme, Verschachtelung), und ein Minimap-Agent bekommt damit keine Schreibrechte dazu. KATALOG-1 bis 3 sind im Merge erhalten.

## MCP41-1 (P1, owner improvement): `search-catalog` meldet Erfolg mit falschem Inhalt, wenn der Server aus ist oder die App nicht antwortet

- **Regel:** Jeder Werkzeugaufruf nennt den Grund, wenn Minimap ihn nicht beantworten kann (`server-disabled`, `app-not-running`); durchsucht wird nur, was der Aufrufer sieht (Kriterium 3).
- **Stelle:** `src/shared/agent-api/fixed-tools.ts:153-157`, `src/main/adapters/agent-api-stdio/told-operations.ts:31-38` (`seenNow`), `src/main/app/agent-api-parts.ts:114-122` (`gateWhileOn`).
- **Beleg, nachgestellt über stdio:** Schalter aus: `search-catalog` ergibt `ok: true` mit leerer Liste, `call-operation` und das direkte Werkzeug `server-disabled`. App aus oder hängend (5 s): `ok: true` mit allen 13 `interactions.*`, obwohl sie `own-runs` sind und der Aufrufer kein Token hat. Der Agent liest daraus „kann Minimap nicht“ oder „ist da“, beides falsch. Der Rückfall auf den ganzen Katalog ist nur für `tools/list` gewollt, das keinen Grund nennen kann. Der HTTP-Endpunkt ist nicht betroffen. Kein Test deckt die Zustände ab.
- **Vorschlag:** `ToolFace.available` darf einen Grund ergeben, die Suche reicht ihn durch. Tests über stdio für Schalter aus, App aus und hängende Tür. `docs/architecture.md:457` nachziehen (`tools/list` nennt bei ausgeschaltetem Schalter die zwei festen Werkzeuge).

## MCP41-2 (P2, owner improvement): `call-operation` lässt drei Feldnamen still fallen

- **Regel:** Kriterium 2, dieselben Gründe wie beim direkten Aufruf.
- **Stelle:** `src/shared/agent-api/fixed-tools.ts:60-66`, `:166-171`. `v.record` verwirft `__proto__`, `prototype` und `constructor`; direkt ergibt das `invalid-input`, über das feste Werkzeug läuft der Handler. 21 von 35 Operationen. Keine Umgehung von Rechten.
- **Vorschlag:** `input` nur auf seine Form prüfen und roh ans Tor geben; Test, der beide Wege vergleicht.

## Fragen, die Plan und Ticket nicht tragen

1. Darf ein Aufrufer ohne Stufe oder mit widerrufenem Token den Katalog über `search-catalog` lesen? `catalog.list` sagt ihm `no-access` (KATALOG-1), Kriterium 3 von 41 trägt die Suche ohne Anfrage. Verraten werden nur feste Texte.
2. Soll eine Codex-Session im Terminal `call-operation` ohne Rückfrage rufen dürfen? Der Hinweis `destructiveHint` lässt Codex dort fragen oder, unter `never`, ablehnen (nicht gemessen). Der eigene Chat setzt `approve`.
3. Soll die Dokumentation für fremde Clients nennen, dass eine Sperre oder dauerhafte Zusage auf einzelne Werkzeuge über `call-operation` nicht greift?
4. Zählt die Grenze von 40 die zwei festen Werkzeuge mit? Heute 33 + 2, also ohne Wirkung.

Abweichung 11, zu nennen: Listen der Werkzeuge in `mcp-server.test.ts`, `agent-api-parts.test.ts` (beide auch auf main), `contributed-operations.test.ts`, `tools-offered.test.ts` um die zwei festen Namen länger, `view-face.test.ts` filtert sie heraus. Kriterium 1 trägt das.

Nicht geprüft: echte Sessions mit Claude Code und Codex, E2E, Windows, macOS.

**MCP41-3 (P2, owner improvement):** *Regel: Eine Bedingung fällt nie still weg.* `where` und `inputs` in `autopilots.propose` (`propose-an-autopilot.ts:48`) sind `v.record`; Schlüssel wie `__proto__` oder `constructor` verschwinden ohne Fehler. Gemeldet von Improvement, nicht nachgestellt. Vorschlag: mit `invalid-input` ablehnen.

## Nachprüfung auf `e0b4dadd7d4b3fc63a435c09c563413dadb13fb2`: frei für `pr-369/stand-m2`

Prüfer und Gegenprüfer, Server als eigener Prozess an einer echten Tür. **MCP41-1 weg:** Schalter aus `server-disabled`, App aus `app-not-running` (nach dem Neustart wieder Treffer), Tür hängt oder antwortet kaputt `operation-failed`, andere Hauptnummer `api-version-mismatch`, je gleich für `search-catalog`, `call-operation` und direktes Werkzeug; `tools/list` bleibt brauchbar. **MCP41-2 weg:** Eingabe geht roh ans Tor, Rechte und Tokens wirken wie beim direkten Aufruf. 654 Unit-Tests, 625 Regeltests, Typprüfung node und E2E, `quality:static` grün; Gegenproben rot; keine Erwartung geändert. Fragen 1, 2 und 4 hat der Art-Director im Ticket als Auslegung festgehalten, Frage 3 beantworten Rezept und `breaking-changes`. Nicht geprüft: echte Sessions mit Claude Code und Codex, E2E, Windows, macOS.

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| MCP41-4 | P2 | bau | Geänderte Erwartungen sind zu nennen (Abweichung 11) | `7caa19813` ändert Erwartungen in fünf Testdateien, Ticket 41 und Baubericht nennen sie nicht | Kommentar mit Dateien und Kriterium 1 |
| MCP41-5 | P2 | bau | Dokumente stimmen mit dem Verhalten | `docs/howto/neue-operation-der-agenten-api.md:74`: nur 21 von 35 Operationen weisen `__proto__` mit `invalid-input` ab | Satz auf strenge Schemas einschränken |

## `pr-369/befunde-mcp41-3`, `09f1eec80fb9b56b5374712b0baa3e4d14eb9547`: mergebar

**MCP41-3 und MCP41-5 weg.** `wholeRecord` weist `__proto__`, `prototype` und `constructor` an ihrem Feld ab, in vier Feldern des Katalogs, über eigenes Werkzeug und `call-operation`. 2171 Unit-Tests, 625 Regeltests, Typprüfung node und E2E grün, keine bestehende Erwartung geändert. Den Zufallsvergleich nennt Improvement, ich habe ihn nicht wiederholt.

Dieselbe Lücke an weiteren Stellen, alle unverändert aus `main` (E279, kein Halt):

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| QUIZ-1 | P1 | improvement | Was der Nutzer antwortet, geht nie still verloren | `src/shared/interactions/quiz-run.ts:47`: Kennung `constructor` oder `prototype` ist gültig, der Eintrag der Antwort fehlt nach `quizActionSchema` ohne Fehler; nachgestellt am Schema | solche IDs beim Anlegen abweisen wie Grilling und Compose; gespeicherte Quizze weiter lösbar |
| MCP41-6 | P2 | improvement | Eine Bedingung fällt nie still weg | `src/shared/contract/events/where.ts:31`: `{constructor:'x'}` wird `{}`, nachgestellt; dazu oberste Ebene von `content` (`interaction.ts:89`) und `toString` in `where` mit `operation-failed` statt `invalid-filter` (beide gemeldet, nicht nachgestellt) | an den Eingängen ablehnen, Gespeichertes bleibt lesbar |

**MCP41-4 weg.** Paket agenten-zugriff/41 frei auf `ba007e74e18b55771843444d87f5ca6e04b4f1ca` (seit `09f1eec80` nur der Kommentar im Ticket), 625 Regeltests grün.
