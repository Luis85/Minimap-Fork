# agenten-zugriff/35: `minimap token`

Geprüft: `git diff 643b505f5 db3cc9f2b` auf `db3cc9f2bbcb640d143354aa6feb5a54cc870356` (`pr-369/agenten-zugriff-35`, enthält agenten-zugriff/33), 25. Dezember 2026. Zwei Prüfer, einer davon für Sicherheit und Fehlerfälle; Gegenprüfung durch die leitende Sitzung mit wiederholten Proben.

**Urteil: hält** wegen M2-10, M2-11 und M2-16, dazu wegen agenten-zugriff/33 (KERN33-12), das der Branch enthält. Kein P0.

**Was standhielt (nachgestellt):** `control` kommt auf keinem geprüften Weg durch, auch nicht als Rahmen direkt an der Tür. Die Verwaltung ist über Katalog, Tor, HTTP und stdio nicht als Operation da. Kein Token im Klartext in Bestand, Türdatei, Protokoll oder Antworten von `list`, `grant` und `revoke`. 20 gleichzeitige `create` ergeben 20 gespeicherte Tokens.

| Kriterium | Stand |
| --- | --- |
| 1, 2, 3, 6, 7 | belegt; Prüfungen von Hand stehen aus |
| 4, 5, 9 | Code stimmt, Test fehlt zum Teil: M2-11 |
| 8 | E2E laut Bau auf 9b9dd74ff grün, hier nicht gefahren; der CI-Lauf belegt es |

## M2-10 (P1, owner umbau): Unlesbare Tokendatei heißt „keine“ und „nicht gefunden“

- **Regel:** `minimap token revoke` beendet ein Token (Kriterium 2); `not-loaded` ist der Grund für eine unlesbare Datei (`own-commands.ts`, `docs/breaking-changes.md`).
- **Beleg:** `src/main/agent-api/token-desk.ts` wertet das Ergebnis des Lesens nur bei `create` aus. Ist die Datei nicht lesbar: `list` „keine“ mit Exit 0 und `ok: true`, `revoke` und `grant` `not-found`. Nach einem Neustart mit lesbarer Datei gilt das Token wieder, mit einer vorab erteilten Stufe bis „Steuern“. Von beiden Prüfern nachgestellt, Probe wiederholt. Prüfer A nannte P2.
- **Folge:** Wer ein bekannt gewordenes Token widerrufen will, hält es für weg.
- **Vorschlag:** alle vier Befehle antworten `not-loaded`, je ein Test. Die Liste im Fenster hat dieselbe Schwäche schon vorher; nicht Teil dieses Tickets.

## M2-11 (P1, owner umbau): Drei kritische Aussagen ohne vollständigen Test

- **Regel:** Ein teilweise belegtes Kriterium ist nicht frei.
- **Kriterium 4:** Der neue Fall in `tests/unit/main/app/face-parity.test.ts` baut die Tür ohne Verwaltung und fragt Namen `token.*`. Verlangt ist dieselbe Anfrage, also der Rahmen `{ token: … }`, über HTTP und stdio, bei echter Verwaltung; der Bestand bleibt gleich.
- **Kriterium 5:** Kein Test schickt einen Rahmen mit `level: "control"` durch Schema und echte Verwaltung.
- **Kriterium 9:** `serve-core.tokens.test.ts` nutzt `memoryAgentDoor`, eine Türdatei gibt es dort nicht. Einmal mit dem echten `agentDoorHost`.

## P2, owner umbau

- **M2-12:** *Ein Grund sagt, wie es weitergeht.* Nach `revoke-not-saved` antwortet der zweite Versuch `not-found` und schreibt nicht, auch wenn das Schreiben wieder ginge. Vorschlag: nachschreiben, oder die Meldung nennt den Ausweg.
- **M2-13:** Geht die Ausgabe von `create` verloren (`/dev/full`, geschlossene Pipe), bleibt ein gültiges Token mit „Sehen“ liegen, und auf stderr steht ein roher Node-Stacktrace ohne das Token. Vorschlag: Schreibfehler im Einstieg abfangen und auf `minimap token revoke` verweisen.
- **M2-14:** `list --json` gibt Bidi-Zeichen aus Namen und Ordnern roh aus; die Textausgabe ersetzt sie.
- **M2-15:** ADR 0059 und der Kopf von `token-desk.ts` sagen, die CLI schreibe `agentApiAccess` nie; `revoke` nimmt dort Einträge heraus, richtig wie im Fenster. Dazu schreibt der ADR E270 „bis zur erteilten Stufe“ zu, die Entscheidung sagt „nicht mehr als Sehen“.

## M2-16 (P1, owner umbau): `--level view` steht nicht im Plan

- **Regel:** E13 und E85 nennen für die CLI nur `see`; E270 lässt `grant` jede Anfrage bis „Sehen“ erfüllen.
- **Beleg:** `--level view` wird angenommen, und `grant --level view` antwortet bei offener Anfrage „Sehen“ mit `request-higher`.
- **Entscheidung (Art-Director, 25. Dezember 2026, 18:43 UTC):** `--level view` streichen, zusammen mit M2-10 und M2-11.

## Läufe

Regeltests 1292, Typprüfungen, quality:static, quality:health und quality:change grün; Unit-Tests 1866 grün, 1 rot (ssh-keygen fehlt hier); geschätzte CRAP über der Schwelle nur src/main/app/minimap-token.ts readLine, misst die volle CI; E2E nicht gefahren. Keine bestehende `expect`-Zeile geändert, keine Regel gelockert. Nicht geprüft: Windows, macOS, gebautes Paket.

## Nachprüfung `d0e40f1eb87434314a17ec5c03302ebbcf1d94f0`

**Urteil: frei.** M2-10 bis M2-16 sind weg, agenten-zugriff/33 ist enthalten und frei. Selbst geprüft, ohne zweiten Prüfer: eigener Teil `git diff df2f35648 d0e40f1eb`.

- **M2-10, M2-12:** Eigene Probe mit echter Tokendatei und der CLI. Datei abgeschnitten: `list`, `revoke` (Name und Kennung), `grant` und `create` antworten `not-loaded`, die Datei bleibt unberührt. Schreiben scheitert: `revoke-not-saved` mit dem Befehl zum Wiederholen, das Token gilt sofort nicht mehr. Geht das Schreiben wieder, speichert der zweite Widerruf, und nach einem Neustart gilt es nicht.
- **M2-11:** Kriterien 4, 5 und 9 haben je einen Test mit echter Verwaltung und echter Tür, der erste mit Gegenprobe an der Tür.
- **M2-13:** Gebündelte CLI als echter Prozess, Ausgabe nach `/dev/full` und in eine geschlossene Pipe: Exitcode 1, kein Stacktrace. Den Hinweis mit der Kennung belegt der Test.
- **M2-14, 15, 16:** gelesen, richtig. Die geänderten Erwartungen folgen aus den Befunden und liegen nur in Tests dieses Tickets.
- **Merges:** Der eine Handkonflikt (ADR 0059) ist richtig gelöst, die übrigen drei der letzten vier gleichen dem automatischen Ergebnis. Konfliktfrei gegen `stand-m2` `e8b05e8e5`.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen, `quality:static` und `quality:change` grün. E2E 30 von 30, die Folge mit und ohne Anzeige. Unit 19754 grün, 61 rot; auf `stand-m2` `9a7424280` ohne 35 sind es in denselben Dateien dieselben 61, also die Umgebung.
- **CRAP gemessen statt geschätzt:** `readLine` und die Verwaltung in `token-desk.ts` liegen mit der Abdeckung ihrer Tests unter der Schwelle. Dasselbe gilt für die drei Stellen aus 33.
- **Nicht geprüft:** Liste im Fenster von Hand, Windows, macOS, gebautes Paket.
