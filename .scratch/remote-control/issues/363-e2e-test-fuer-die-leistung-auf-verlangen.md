# 363: E2E-Test misst die Leistung auf Verlangen

**What to build:** Ein Befehl startet die gebaute App mit einem festen, großen Testprojekt, spielt die wichtigsten Wege am Handy durch und gibt die Rangliste aus 361 mit den Zeiten je Weg aus.

**Type:** task

**Blocked by:** 361 (kleine Fassung: Rangliste und Agenten-API)

**Status:** ready-for-agent

Meldung: FB-140 · Verwandt: 313, 350, 359, 362 (Vergleich), terminal/62 (Eingabe-Latenz), performance/13 (Messprofil)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„wenn wir die performance messen können macht es doch auch sinn einen e2e test für die performance messung zu schreiben der bei bedarf ausgeführt werden kann. Das muss auch noch vor release rein“ (28.12.2026)

**Nutzen:** Dieselbe Messung lässt sich vor und nach einer Behebung wiederholen, ohne die App des Nutzers zu belasten oder neu zu starten.

**Entscheidung des Nutzers (28.12.2026):** „das soll noch in 372 rein“, also vor dem Merge von #372.

## Befund

**Belegt** (gelesen auf `feature/idee-bis-backlog`, 28.12.2026):

- `tests/e2e/run.mjs` kennt mit `--stage=latenz` bereits eine Stufe, die nur auf Verlangen läuft. Sie misst die Eingabe im Terminal (`tests/e2e/messen/eingabe-latenz.e2e.mjs`), ausdrücklich als Messung und nicht als Prüfung.
- `tests/e2e/support/phone.mjs` öffnet die gebaute Handyseite in einem eigenen Prozess gegen den echten Server der App. Job 18 benutzt das.
- `.github/workflows/electron-e2e.yml` lässt sich von Hand starten.

**Grenze:** Das Handy im Test ist ein Electron-Fenster in Handygröße. Es sagt nichts über Safari, das iPhone oder das Mobilfunknetz. Gemessen werden vor allem Rechner und Hauptprozess, wo 313 und 350 die Last gefunden haben.

## Vorschlag

Eine weitere Stufe nach dem Vorbild von `latenz`, etwa `--stage=leistung`. Wege: Projekt öffnen, Chatübersicht, Chat mit langem Verlauf öffnen, Backlog öffnen, Seite eines Pull Requests öffnen, Nachricht senden bis zur Bestätigung. Einmal in Ruhe und einmal, während mehrere Chats arbeiten.

## Abnahmekriterien

- [x] Ein Befehl misst alle genannten Wege, in Ruhe und unter Last, und gibt je Weg Anzahl, Median, 90-%-Wert und längsten Lauf aus, dazu die Rangliste aus 361 und die Stillstände des Hauptprozesses.
  - Prüfung: review · Befehl einmal ausführen, Ergebnis im Ticket ablegen · manual
- [ ] Das Testprojekt ist künstlich, bei jedem Lauf gleich und groß genug, um die Last aus 350 zu zeigen. Zahl der Tickets, Pull Requests, Chats und Nachrichten steht im Ergebnis.
  - Prüfung: review · Auf dem Stand vor der Behebung von 350 ist das zu häufige Lesen des Boards in der Rangliste zu sehen · manual
- [ ] Der Lauf nutzt ein eigenes Profil, den nachgestellten Agenten und keine Verbindung zu GitHub oder einem Anbieter. Er kostet keine Tokens und berührt die laufende App nicht.
  - Prüfung: critical · Lauf neben einer offenen App; deren Profil und Sessions bleiben unverändert · manual
- [x] Der Test läuft nur auf Verlangen, am Rechner und von Hand gestartet in der CI. In den Prüfungen eines Pull Requests läuft er nicht mit.
  - Prüfung: standard · Test des Laufplans: Ohne den Schalter ist die Stufe nicht dabei · standard
- [x] Zeiten lassen den Lauf nicht scheitern, weil Rechner verschieden schnell sind. Er scheitert, wenn ein Weg nicht ans Ziel kommt oder die Messung fehlt.
  - Prüfung: standard · Test mit einem Weg, der nicht ankommt, und mit einer langsamen, vollständigen Messung · standard
- [x] Das Ergebnis liegt auch als Datei vor, mit Commit, Betriebssystem, Prozessorkernen und Speicher, damit zwei Läufe auf demselben Rechner vergleichbar sind.
  - Prüfung: standard · Test des Dateiformats, ohne Pfade und Rechnernamen · standard
- [x] Drei Läufe hintereinander auf demselben Stand sind durchgeführt, und ihre Streuung steht im Ticket. Daraus geht hervor, ab welchem Unterschied eine Änderung zählt.
  - Prüfung: review · Zahlen im Kommentar · manual
- [x] Die Anleitung aus 361 nennt den Befehl und die Grenze zum echten iPhone.
  - Prüfung: standard · `docs/howto` · manual

## Comments

- 28.12.2026, Feedback: angelegt aus FB-140. Feste Grenzwerte sind bewusst nicht dabei; sie lassen sich ergänzen, sobald die Streuung bekannt ist. Der Rechner des Nutzers hat wenig Speicher: Ob der Lauf dort neben der App Platz hat, ist beim Bau zu prüfen, sonst läuft er in der CI.
- 28.12.2026, Projektleitung: Freigegeben, vor 0.1.0, als Erstes nach dem Merge von #372.
- 28.12.2026, Projektleitung: Entscheidung des Nutzers: noch in #372, nach 361 in kleiner Fassung. Ersetzt den vorigen Eintrag.
- 29.12.2026, Umsetzung: **Gebaut und dreimal gemessen,** noch nicht gepusht (`halt/372-363`, `eb33416596`). Befehl: `node tests/e2e/run.mjs --stage=leistung`, Anleitung in `docs/howto/leistung-messen.md`. Testprojekt: 400 Tickets, 60 Pull Requests, 110 Chats, einer davon mit 4.000 Nachrichten; unter Last arbeiten 4 Chats. Rechner des Nutzers (Linux, 8 Kerne, 8 GB), eigenes Profil, je 10 Durchgänge. Median der drei Läufe in ms:

  | Weg | In Ruhe | Unter Last |
  | --- | --- | --- |
  | Projekt öffnen | 45 · 48 · 49 | 46 · 44 · 44 |
  | Chatübersicht öffnen | 56 · 56 · 58 | 58 · 44 · 41 |
  | Chat mit langem Verlauf öffnen | 127 · 129 · 124 | 138 · 126 · 127 |
  | Backlog öffnen | 129 · 142 · 129 | 134 · 132 · 122 |
  | Pull Request öffnen | 103 · 118 · 102 | 94 · 142 · 91 |
  | Nachricht senden bis zur Antwort des Ersatzes | 581 · 580 · 579 | 579 · 572 · 578 |

  - **Stillstände des Hauptprozesses: keine,** in allen sechs Abschnitten.
  - **Ab wann ein Unterschied zählt:** Die Mediane lagen höchstens 17 ms auseinander, „Pull Request öffnen“ unter Last 51 ms. Als Faustregel zählt eine Änderung ab 20 ms, bei „Pull Request öffnen“ ab 60 ms.
  - **Befund:** „Pull Request öffnen“ dauert meist rund 0,1 s, der 90-%-Wert liegt aber in jedem Lauf bei rund 0,9 s. Die Ursache ist noch nicht gesucht.
  - **Grenzen:** Das Handy ist ein Electron-Fenster am selben Rechner, ohne Netz und ohne Safari. Es ist nicht der Server des Nutzers und nicht sein Bestand; den Nachweis dort ersetzt die Messung nicht.
  - **Offen:** der Vergleich mit dem Stand vor 350 (zweites Kriterium) und der ausdrückliche Beleg, dass Profil und Sessions einer daneben laufenden App unverändert bleiben (drittes Kriterium).
