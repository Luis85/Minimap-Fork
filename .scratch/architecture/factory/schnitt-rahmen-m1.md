# Schnitt App-Rahmen M1: Ausgabe von `factory -- schnitt`

Commit `4881e884f2cba18294066472a1aea9ae758363b2`, Basis `ziel/main` (`b26e44f0d`). Ergebnis: NICHT BESTANDEN. Der Schnitt war eingetragen, bevor die Regel galt; CI-Lauf 51847586278 ist grün, das Review hat ihn freigegeben.

Was fehlt, nach Zuständigkeit:

1. **Werkzeug (Art-Director):** Mit dem Remote `ziel` fragt der Befehl die CI des Hauptprojekts ab. Darauf hat `gh` in den Cloud-Sitzungen keinen Zugriff, und „CI-Lauf“ heißt „nicht geprüft“, obwohl der Lauf im Fork grün ist. Ohne `ziel` findet er den Lauf, aber dann gilt `main` als unbekannt. So kann der Befehl hier nie bestehen.
2. **Reviews:** „frei“ steht bei mehreren Paketen mit gekürztem Hash oder mit dem Commit der Lieferung statt meines letzten Merges.
3. **Art-Director:** Viele Pakete haben weder Ticket noch Commit und brauchen Tickets oder `paket --schnitt`.
4. **Rahmen:** `oberflaechen-architektur/21` gilt als enthalten, weil Entwurf und Abgleiche das Ticket nennen; der Code von 21 ist nicht im Schnitt.

```text
Schnitt 4881e884f2cba18294066472a1aea9ae758363b2: NICHT BESTANDEN
Basis ziel/main (b26e44f0d50cc3a9063ae69d25b791922f88ae05)

main enthalten: bestanden, ziel/main (b26e44f0d5) ist enthalten
CI-Lauf: nicht geprüft, kein Zugriff über gh auf MichaelKayos/Minimap (angemeldet? Netz?)
Regeltests: nicht geprüft, ohne grünen CI-Lauf nur, wenn genau dieser Commit sauber ausgecheckt ist
Keine Laufdatei: bestanden, keine im Baum
Laufdatei in der Geschichte: Hinweis, 43 Commits, zuletzt 1fbc82dbc7, 8d217b97dd, e4893ef474; ob sie so übertragen werden darf, entscheidet der Nutzer
Stand der Laufdateien: Hinweis, fork/factory/zielarchitektur/art-director:.scratch/architecture/factory/lauf.json; Art-Director 2026-12-25T21:47:33Z, Bau Umbau (#369) 2026-12-25T21:39:50Z, Bau App-Rahmen (#357) 2026-12-25T19:48:29Z, Improvement 2026-12-25T16:58:44Z, Merge-Koordinator 2026-12-25T22:03:57Z, Review: erste Freigabe, App-Rahmen 2026-12-25T22:01:00Z, Review: zweiter Meilenstein des Umbaus 2026-12-25T21:53:38Z, Release Readiness 2026-12-25T22:03:46Z
Paket abfragen: nicht bestanden, „frei“ ohne vollen Hash (8817b14c4)
Paket tueren: nicht bestanden, „frei“ ohne vollen Hash (0f41309c5)
Paket kern: nicht bestanden, „frei“ ohne vollen Hash (f8775a86c)
Paket terminal: nicht bestanden, „frei“ ohne vollen Hash (72fea9733)
Paket agent: nicht bestanden, „frei“ gilt 1fbc82dbc7, der letzte Merge ist 052729db9d
Paket kit: nicht bestanden, „frei“ gilt 64f70a7b23, der letzte Merge ist 2e7face128
Paket ecs: nicht bestanden, „frei“ ohne vollen Hash (3b99d1068)
Paket rahmen-1: nicht bestanden, „frei“ gilt 1e693326dd, der letzte Merge ist 4881e884f2
Paket main: nicht bestanden, „frei“ ohne vollen Hash (82aed5d8e)
Paket leitstand: nicht bestanden, „frei“ gilt 5be3dfe83e, der letzte Merge ist 1db700e7e8
Paket rahmen-main: nicht bestanden, „frei“ gilt 7e6ae43cbb, der letzte Merge ist 0c931073cb
Paket einordnung-79: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket rahmen-stufe-1: nicht bestanden, oberflaechen-architektur/21 steckt im Schnitt, die Laufdatei nennt keinen Commit des Pakets
Paket agenten-zugriff-41: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket stand-m2: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket workflow-board-67: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket agenten-zugriff-33: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket einordnung-336: bestanden, frei für ab8f83b521
Paket agenten-zugriff-36: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket einordnung-284: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket main-336: nicht bestanden, steckt nur zum Teil im Schnitt
Paket fehler-aus-main: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket entscheidungen-289: nicht bestanden, steckt nur zum Teil im Schnitt
Paket factory-skill-text: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket rahmen-main-336: nicht bestanden, steckt nur zum Teil im Schnitt
Paket entscheidungen-289-hinweis: nicht bestanden, steckt nur zum Teil im Schnitt
Paket schnitt-m1: nicht bestanden, steckt nur zum Teil im Schnitt
Paket befunde-notstopp: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket agenten-zugriff-35: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket entscheidungen-291: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket rahmen-26: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-agent-stand: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket rahmen-21: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-akten: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-azure-lesen: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket schnitt-m1-rahmen: nicht bestanden, steckt nur zum Teil im Schnitt
Paket befunde-quiz-antworten: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket nachtrag-nach-m1: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket agenten-zugriff-43: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket entscheidungen-295: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket kern-ohne-fenster: nicht bestanden, steckt nur zum Teil im Schnitt
Nicht in diesem Commit: Hinweis, fenster-tuer (Commits im Schnitt nennen agenten-zugriff/43), stroeme (Commits im Schnitt nennen agenten-zugriff/38, agenten-zugriff/40, agenten-zugriff/39, agenten-zugriff/41), eigene-skripte (Commits im Schnitt nennen agenten-zugriff/33, agenten-zugriff/35, agenten-zugriff/36), board-ohne-fenster (Commits im Schnitt nennen workflow-board/67), dienste-an-der-umgebung (Commits im Schnitt nennen agenten-zugriff/65), nur-der-mensch
Offene P0 und P1: nicht bestanden, P1 M2-31 Beschädigte Akte ohne lesbaren Titel verschwindet aus der Liste; P1 M2-33 Skript für PR-Akten überschreibt gleichzeitige Änderungen (schon in main, Ticket native-pull-requests/30); P1 M2-34 Stufenwechsel stellt in der Akte ältere Werte von GitHub wieder her (schon in main, Ticket native-pull-requests/31); P1 M2-35 Kommentare im Kopf einer Akte gehen beim Speichern verloren (schon in main, Ticket native-pull-requests/32); P1 M2-18 Ist Claude nicht installiert, halten alte Sessions Minimap ohne Fenster weiter offen; P1 M2-9 Nach einem Stopp des Nutzers wird eine späte Antwort noch veröffentlicht; P1 M2-20 Notstopp vor dem Öffnen eines Ordners geht beim Neustart verloren (schon in main, Ticket agent-inbox/67); P1 M2-29 Notstopp aus einem Ordner mit laufendem Commit hält gar keinen Ordner an (schon in main, Ticket agent-inbox/67); P1 KIT-15 DESIGN.md und ENVIRONMENT.md schreiben hält den Hauptprozess an (schon in main, Ticket reliability/17); P1 KIT-23 Notiz mit tiefem Kopf speichern hält den Hauptprozess an (schon in main, Ticket design-studio/41); P1 KIT-24 Titel eines Gesprächs mit tiefem Kopf ändern hält den Hauptprozess an (schon in main, Ticket agent-inbox/66); P1 M2-48 Grilling, Compose und eigene Seiten verlieren Antworten zur Kennung prototype (schon in main); P1 M2-50 Kein Test hält fest, welche acht Operationen das Fenster nicht rufen darf
```
