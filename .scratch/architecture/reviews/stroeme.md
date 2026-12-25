# agenten-zugriff/38: Ströme als Operationsart

Geprüft: `6fff218b1..e12eb6acc0a347acbc2649a7986fedd07f7216c2` (`pr-369/agenten-zugriff-38`), zwei Prüfer und ein Gegenprüfer, 25. Dezember 2026. Ticket aus M2, kommt bis zum Schnitt von M1 nicht in den Stand. **Hält wegen STROM-1 (P1).** Kein P0.

Alle Kriterien sind sonst erfüllt. Kriterium 4 einzeln geprüft: Token, Erteilung, Erweiterung und Schalter des Servers beenden den Strom sofort, danach kommt nur noch die eine letzte Zeile; auch eine Herabstufung beendet ihn (dafür fehlt ein Test). Ein Token ohne Lauf darf `interactions.*` weiter nicht rufen. `hold: expect.anything()` schwächt keine Erwartung ab, und der entfallene Katalogtest war befristet und ist ersetzt. **ABGLEICH-6 ist weg.** Die elf Abweichungen: keine gefunden.

## STROM-1. P1 · Strg+C beendet die CLI nicht, wenn der Leser der Ausgabe hängt

- **Stelle:** `src/main/app/minimap-cli-stream.ts:62-63`, `scripts/package/minimap-cli-entry.mjs:16-20`
- **Beleg:** Kriterium 5 verlangt bei Strg+C Exitcode 0. Mit echtem Prozess, voller Pipe und einem Leser, der nicht liest (etwa ein Pager), lebt die CLI 6 bis 10 s nach dem Signal noch; erst ein zweites Strg+C beendet sie, mit 130. Zweimal unabhängig nachgestellt. In eine Datei und bei nicht voller Pipe klappt es. Kommentar und Test nennen den Fall als gelöst, der Test prüft aber nur das Promise.
- **Vorschlag:** Nach dem Abbestellen mit offenem Schreibvorgang den Prozess wirklich beenden (stdout verwerfen oder im Einstieg `process.exit(0)`), mit einem Test am echten Kindprozess.

## P2

| Befund | Stelle | Was | Vorschlag |
| --- | --- | --- | --- |
| STROM-2 | `minimap-cli-stream.ts:8`, `26-36` | <code>&#124; head -1</code> hängt bei einem stillen Strom, die App behält den Abonnenten; der Kommentar sagt das Gegenteil | Ende des Lesers erkennen oder die Zusage einschränken |
| STROM-3 | `src/main/agent-api/access-register.ts:185-187` | Beendet der Nutzer einen vorab erteilten Zugriff, endet der Strom mit `no-access` statt `access-revoked` | das Ende eintragen, bevor `writePreGrant` läuft; Test für die drei Wege, dazu einer für die Herabstufung |
| STROM-4 | `src/main/adapters/pipe-lines.ts:93-98`, `door-connection.ts:69-82` | 400 Ströme einer Verbindung, die nicht liest, kosten 425 bis 824 MB; der Kopf verspricht Gegendruck | nach `next()` erneut auf Platz warten, eine Obergrenze je Verbindung mit geschlossenem Grund |

Widerlegt: ein werfendes `enabled` lasse einen Abonnenten stehen. Nur mit künstlichem Fehler nachstellbar, kein heutiger Auslöser.

## Fragen, beantwortet vom Art-Director (14:30 UTC)

1. Den Weg über das Fenster, den „What to build“ nennt, baut agenten-zugriff/43: Dort ruft das Fenster das Tor.
2. Schaltet der Nutzer „Seite mitsenden“ aus, endet jeder laufende Strom, der Inhalt der Seite trägt, sofort mit einem geschlossenen Grund, wie beim Ende einer Erteilung. Das wird ein Kriterium im Ticket des ersten solchen Stroms, bis dahin ein Kommentar in agenten-zugriff/38. Der Art-Director hat es entschieden und berichtet es dem Nutzer.

Nicht geprüft: Windows, macOS, SEA-Paket, E2E, voller Typecheck, `quality:change`.

## Nachprüfung am 25. Dezember 2026

Prüfer und Gegenprüfer auf `ca59f519cdac3dfb9a558910a85e575d4b3832fe` (`pr-369/agenten-zugriff-38`). **STROM-1 bis 4 sind weg, der Branch darf nach `pr-369/stand-m2`.** Volle Pipe ohne Leser: Exitcode 0 nach rund 0,5 s, geschriebene Zeilen lückenlos. Mit dem alten `access-register.ts` werden die drei Tests zum Widerruf rot. 400 angefragte Ströme ohne Leser: 64 offen, Speicher +18 bis +72 MB statt +409 bis +484 MB. Kein Kriterium eingeschränkt. Nicht geprüft: Windows, macOS, das gebaute Paket.

- **STROM-5 (P2, neu durch die Behebung von STROM-4).** `src/main/adapters/pipe-lines.ts:95-101`: Der Schreiber holt eine Zeile ab und wartet erst dann auf Platz. Endet die Erteilung in dieser Zeit, schreibt er sie danach noch, höchstens eine je Strom (64 Ströme: 63 Zeilen nach dem Widerruf, vorher 0). Der Inhalt stammt von vor dem Widerruf, darum P2; Kriterium 4 sagt aber „kein weiteres Element kommt an“. Vorschlag: nach dem Warten noch einmal prüfen, ob der Strom noch gilt, mit Test.

## Nachprüfung STROM-5, 25. Dezember 2026

`efdd9631bf55fe81969c4708901d1c63ebd6d50d`, von mir am Diff geprüft. **STROM-5 ist weg, darf nach `pr-369/stand-m2`.** Der Schreiber fragt direkt vor dem Schreiben, ob die Zeile noch gilt; danach kommt nur noch das Ende. 478 Tests in 39 Dateien grün; ohne die Abfrage in `pipe-lines.ts` ist der neue Test rot (39 statt 20 Zeilen). Keine bestehende Testzeile geändert.
