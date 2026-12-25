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

## Fragen an den Bau

1. „What to build“ nennt auch das Fenster als Weg, kein Kriterium verlangt es. Welches Ticket baut ihn?
2. „Seite mitsenden“ prüft das Tor nur beim Abonnieren. Schaltet der Nutzer es während eines Stroms aus, läuft er weiter. Soll er enden? Plan und Ticket sagen nichts; das ist eine Frage an den Nutzer, bevor der erste Strom mit Inhalt der Seite entsteht.

Nicht geprüft: Windows, macOS, SEA-Paket, E2E, voller Typecheck, `quality:change`.
