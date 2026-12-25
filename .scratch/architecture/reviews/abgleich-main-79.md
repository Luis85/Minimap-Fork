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

## Die Einordnung in den Plan, geprüft am 25. Dezember 2026

Prüfer und Gegenprüfer auf `7f81a6ad9a58707f5e2356615ec366b05308089a`, dazu der Nachtrag `5c4a73bf5`. Weg sind ABGLEICH79-1, 2, EINORDNUNG79 und TICKETS96-2: alle 23 Einträge und beide `core`-Glieder haben ein Ziel, kein Kreis in 273 Tickets, kein Kriterium gelockert. **Fünf neue P1 stehen in den Tickets. Sie halten M1 nicht auf, aber jedes genannte Ticket vor seinem Bau.** E267 („liest nur der Besitzer im Fenster“) gilt ohne Ausnahme; wer eine will, braucht den Nutzer.

- **PLAN79-1 (P1).** `view.capture` (`src/main/agent-api/view/capture.ts:108-125`) nimmt das ganze Fenster auf, auch ein offenes persönliches Whiteboard, und gibt das Bild an jeden Agenten mit der Stufe „Sehen“. Am Code verfolgt, nicht in der App ausgeführt. Ein Agent kann die Seite öffnen, den Bereich „Persönlich“ aber nicht selbst wählen. Kriterium in whiteboards/12: Ablehnen oder die Fläche auslassen und in `partial` nennen; Test mit Übersicht und Editor.
- **PLAN79-2 (P1).** Enthält die Umgebung das Profil oder liegt sie darin, lesen und schreiben die Dateioperationen (dateien/93, 94, 96, 97, damit auch `files.*` der API v1) persönliche Whiteboards über ihren Pfad. Die Einordnung nennt das selbst „offen“, kein Kriterium verlangt den Schutz. Je ein Kriterium, die Prüfung einmal bauen.
- **PLAN79-3 (P1).** app-whiteboards/08 und 09 verlangen den Schutz nur, wenn die Umgebung das Profil enthält, whiteboards/12 auch, wenn sie darin liegt. In beide aufnehmen, mit Test.
- **PLAN79-4 (P1).** erweiterungen/57 verlangt, dass die Tests aus whiteboards/12 und 13 weiterlaufen, hat sie aber nicht als Blocker und kann vor ihnen drankommen. Vorschlag: das Kriterium unabhängig formulieren; ein Blocker auf 13 ergäbe keinen Kreis, hielte aber zehn Tickets auf.
- **PLAN79-5 (P1).** agenten-zugriff/43 nennt E268 nicht. Nach seinem Wortlaut dürfte das Fenster die Vorschlags-Operationen rufen. Entscheidung und ein Kriterium ergänzen, Test je Operation.
- **PLAN79-6 (P2).** app-whiteboards/09 verweist für `base` auf „das letzte Kriterium“, das ist jetzt ein anderes.
- **ABGLEICH79-3 (P2)** ist halb weg: In `d-profildateien.md` fehlen weiter die Profildateien der Whiteboards und drei ältere.

Der Vermerk in erweiterungen/57, der Halt sei aufgehoben, gilt für die Einordnung. Gebaut wird 57 erst mit PLAN79-4.
