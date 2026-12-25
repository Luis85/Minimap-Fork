# Abgleich des Umbaus mit main nach #79 (Whiteboards)

Geprüft: Merge `e4078a75097994f718c3c6ad7bfde96cc9b9c359` (`pr-369/main-79`; Umbau `88c9c4f28`, main `9f02c1e28`), zwei Sichten je mit Gegenprüfer, 25. Dezember 2026.

**Der Code ist sauber, kein P0.** Am Code und am Merge ist nichts zu ändern. Zwei P1 betreffen das Nachführen, das der Bauauftrag unter „`main` bewegt sich“ verlangt: Bringt `main` ein neues `core`-Glied oder einen neuen Eintrag im Fenstervertrag, führt der Abgleich es nach und der Bericht nennt es; fehlt die Entscheidung, parkt es als Frage an den Nutzer. Beides fehlt bisher.

**Urteil: Darf in den Stand, sobald im selben Zug, vor dem Push,**
1. der Baubericht ABGLEICH79-1 und 2 als geparkt nennt, mit den Fragen und wem sie gehören,
2. erweiterungen/57 unter `## Comments` sagt, dass es bis zur Einordnung hält; seine Kriterien bleiben unverändert,
3. app-rahmen/132 unter `## Comments` die 21 Einträge nennt, für die noch ein Ticket fehlt.

Die Einordnung selbst (Entwurf des Art-Directors) darf danach kommen, vor erweiterungen/57.

## Befunde

- **ABGLEICH79-1 (P1).** `ports.whiteboardProfile` und `appFiles` von `canvas` (`tests/lint/core-glieder-erlaubt.ts:83-87`) haben kein Ziel in Plan, Einordnung oder Ticket. Die zwei Zeilen kommen wortgleich aus `main`, der Umbau hat die Liste nicht selbst verlängert: 131 auf 133, `canvas` 5 auf 7. Ticket 57 sagt weiter „fünf Einträge weniger“ und „bekommt kein `core`“. Es hielte nach E209 von selbst an, still falsch wird also nichts gebaut.
- **ABGLEICH79-2 (P1).** 21 neue aufrufbare Einträge im Fenstervertrag (18 Anfragen und 2 Nachrichten in `whiteboard-library.ts`, dazu `whiteboards.list-project`), ohne Einordnung und ohne Ticket; mit den 2 Ereignissen sind es 23. app-rahmen/132 hängt für den Bereich nur an app-whiteboards/09 und würde an ihnen scheitern. Veraltet ist auch app-whiteboards/09: `whiteboards.save` führt mit `base` fremde Änderungen zusammen und antwortet mit `merged`.
- **ABGLEICH79-3 (P2).** erweiterungen/90 kennt den Import aus `src/main/whiteboards` nicht (`library.ts` holt drei Funktionen, drei weitere Stellen nur Typen). In `d-profildateien.md` fehlen `whiteboards-personal.json`, `whiteboard-views.json` und der Ordner `whiteboards/`, dazu drei ältere, die nicht von #79 kommen: `pull-request-watch.json`, `workflow-proposals.json`, `session-server-files.json`.
- **ABGLEICH79-4 (P2).** Zahlen in `docs/architecture.md`: Zeile 192 nennt 131 statt 133 Freigaben. Zeile 189 trägt mit `8dcc0b6a3` (`pr-369/git-21`) die Zählweise bei sich und nennt 78 und 43 Dateien; auf dem Merge mit #79 ergibt sie 81 und 46, von mir nachgezählt.

EINORDNUNG79-1 bis 3 beschreiben dieselbe Lücke am Entwurf und gehen darin auf.

## Geprüft und in Ordnung

- Der Baum gleicht dem Textmerge bis auf den Seitennamen „Whiteboards“ in beiden Sprachen, der stimmt.
- Alle acht Dateien, die beide Seiten änderten, haben beide Änderungen genau einmal. Kein neuer Code nutzt eine alte Form des Umbaus.
- `expect`-Zeilen und Testdateien gehen auf (82932 + 83410 − 81737 = 84605); keine entfernt.
- Regeltests und Tests der berührten Module grün. Keine Regel, die nur der Umbau hat, ist verletzt.
- Die Bibliothek schreibt über die Ports und prüft beim Schreiben die gelesene Fassung; Pfade aus dem Fenster sind geprüft. Kein P0 oder P1 in #79 selbst.
- Nichts kam aus dem Rahmen in den Umbau.

Nicht geprüft: Typecheck, Build, E2E, Probe „Entfernen“; das folgt am gemeinsamen Endstand.

## Nachprüfung auf `609a6ad67c2ddc69eaa18440f6bc7352531005c3`, 25. Dezember 2026

Am Diff gelesen. **ABGLEICH79-1, 2 und 4 sind weg.** Baubericht, erweiterungen/57 und app-rahmen/132 nennen die zwei `core`-Glieder und die 21 Einträge als geparkt, mit Grund und Zuständigem; die Zahlen 81, 46 und 133 stimmen. Kein Kriterium geändert. Offen bleiben ABGLEICH79-3 (P2) und die Einordnung durch den Art-Director; vorher beginnen 57 und 132 nicht.
