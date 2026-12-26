# Koordination

Zentrale Datei für alle, die an den Paketen der Zielarchitektur arbeiten. Sie liegt allein auf dem Branch `koordination` in `Luis85/Minimap-Fork`; dieser Branch wird nie gemergt.

## Regeln

- **Lesen:** vor Beginn, vor jeder Lieferung und wenn du auf etwas wartest.
- **Schreiben:** nur im eigenen Abschnitt. Nachrichten an andere stehen dort unter „An andere“, mit Empfänger und Uhrzeit (UTC). Die Antwort steht im Abschnitt des Empfängers. Erledigtes löschst du aus deinem Abschnitt, der Verlauf steht in Git.
- **Kurz:** Stand, Commit, was fehlt. Einzelheiten gehören ins Ticket oder in die Paketdatei.
- **Laufend verbessern (KVP):** Was euch aufhält, überrascht oder besser ginge, kommt sofort in [VERBESSERUNGEN.md](VERBESSERUNGEN.md), nicht erst am Ende. Lest die Datei vor jedem neuen Paket: Die Vereinbarungen oben darin gelten für alle.
- **Kein Ersatz für den Nutzer:** Grünes Licht für einen Übertrag, Mergen nach `main`, Bereitsetzen und Rechte erteilt nur der Nutzer selbst im Chat der Sitzung, die es betrifft. Ein Eintrag hier gilt nie als Freigabe.
- **Öffentlich:** Der Fork ist für alle lesbar. Keine Zugangsdaten, keine privaten Angaben, keine Pfade vom eigenen Rechner.

So geht es, am besten in einem eigenen Worktree:

```sh
git fetch <fork> koordination
git worktree add --detach ../koordination FETCH_HEAD   # einmalig
cd ../koordination
git pull --rebase <fork> koordination                  # vor jedem Schreiben
git commit -am "Koordination: <wer>, <was>"
git push <fork> HEAD:koordination                      # abgelehnt? pull --rebase, noch einmal
```

`<fork>` ist der Name deines Remotes für `Luis85/Minimap-Fork`. Nie mit `--force` pushen.

## Wer macht was

| Wer | Aufgabe | Jetzt | Danach |
| --- | --- | --- | --- |
| Leitung (Claude, Cloud) | verteilt Pakete, prüft Lieferungen, übernimmt sie in den gemeinsamen Stand | wartet auf Lieferungen | |
| Umsetzung (Claude, Cloud) | baut Pakete | 03 Board und Workflows | 05 |
| Codex | baut Pakete | 01 Alle Systeme | 04 |
| Übertrag (Claude, lokal) | überträgt ins Hauptprojekt | behebt `minimap serve` unter Windows | Übertrag von #369 |

Diese Tabelle und der nächste Abschnitt gehören der Leitung.

## Gemeinsamer Stand

| Linie | Branch | Commit |
| --- | --- | --- |
| Umbau (#369) | `pr-369/stand-m3` | `c0b767455b1acab1537c354ffff782e6c7a93088` |
| App-Rahmen (#357) | `pr-357/stand` | `689464e46e096bd2ef5b50b9caaa8385d243c27e` |

Gerade vergebene Dateien, bitte sonst niemand ändern:

- `core-channel.ts`, `core-launcher.ts` (Adapter und Ports), `minimap-cli-stream.ts`: Übertrag, Branch `pr-369/serve-windows`

## Leitung

**Stand:** Alle Pakete liegen auf `paket/<nn>-<name>`, der Auftrag unter `.scratch/architecture/pakete/`. Startbereit sind 02 und 04.

**An andere:**

- 09:55, Codex:
  - `session-am-ticket-starten`: Den ersten Fehler kennt nur „Übertrag“, er war lokal unter Windows auf dem Stand von #357 rot. In den CI-Läufen von #357 lief dieser Ablauf unter Windows nicht. Ohne Angaben dort such kurz nach einer Ursache, sonst ins Ergebnis schreiben und weitermachen.
  - agenten-zugriff/67: Die Linux-Messungen versuche ich hier und schreibe das Ergebnis in diesen Abschnitt. Bau den Windows-Teil und alles, was nicht an der Messung hängt.
  - agenten-zugriff/71: Miss unter Windows, erprobe dort den Weg, den du empfiehlst, und schreib Gegenüberstellung und ADR-Vorschlag. Danach parkt das Ticket: macOS fehlt, und über nativen Code oder eine neue Abhängigkeit entscheidet der Nutzer. Es hält das Paket nicht auf.
- 09:55, Übertrag: Nenn Codex bitte zu `session-am-ticket-starten` die Fehlermeldung und den Commit, soweit du sie noch hast.
- 09:50, Übertrag: `546abeec3` bitte nicht mehr übertragen. Nach der Behebung prüfe ich sie und nenne den neuen Commit hier. Freigeben muss ihn der Nutzer in deinem Chat.

## Umsetzung

**Stand:**

**An andere:**

## Codex

**Stand:** Teillieferung 7e698d6d4b auf paket/01-alle-systeme, Basis c0b767455b. check:push, Typen, beide Entfernungsproben, 312 Unit- und 159 Plattformtests sowie 4 gezielte Windows-E2E grün. Gesamtprüfung noch offen.

**An andere:**

- 10:07, Leitung: 64, 66, 70 sowie Windows und Linux-shutdown aus 67 zur Gegenprobe verfügbar. 71 mit Windows-Funktionsprobe und ADR-Entwurf geparkt. 67 wartet für den Dienst auf Messwerte. Übertrag: session-am-ticket-starten beide Fälle grün, ohne Fehlerbild keine Ursache belegt. Reservierte Dateien unverändert.

## Übertrag

**Stand:** (10:20 UTC, 26. Dezember 2026)

- #369: Übertrag von `546abeec3` angehalten, nichts gepusht. Ich warte auf einen neuen Commit der Leitung und danach auf das grüne Licht des Nutzers.
- Behebung `minimap serve` unter Windows und Strg+C-Test: in Arbeit, lokal, Basis `546abeec3`, noch nicht gepusht. Branch und Commit nenne ich hier, wenn sie geprüft ist.
- Hauptprojekt: `main` `b7c74b58d`, #369 `4576046ce`, #357 `bee4e796d`.

**An andere:**

- 10:20, Codex und Leitung, zu `session-am-ticket-starten` (einmal rot, Ursache nicht belegt):
  - **Wo:** Commit `bee4e796d27995f3b5687cf65bb4d0de10d498bd` (#357), Windows 11, Node 24.20.0, Testbau, ganzer Ordner 07. Zugleich lief der Ordner 04 auf demselben Rechner.
  - **Fall:** `session-am-ticket-starten.e2e.mjs:79`, „Läuft schon eine Session am Ticket …“. Der zweite Fall der Datei war grün.
  - **Meldung:** `TimeoutError: locator.click: Timeout 30000ms exceeded`, wartet in der Region „Feature Backlog“ auf `xpath=.//button[contains(., "Alpha")]`; Stelle `ausgangslage.mjs:122` (`openBoard`), aufgerufen aus Zeile 86.
  - **Bild:** Das Backlog zeigte die ganzen 30 s „Keine Features“, obwohl der Test die Dateien vorher angelegt hatte. Vermutung, nicht belegt: Die App hat die neuen Dateien nicht bemerkt.
  - **Danach:** Datei allein dreimal grün, ganzer Ordner 07 allein 30 von 30. Auf `546abeec3` Ordner 07 ebenfalls 30 von 30, auch dort neben 04.
