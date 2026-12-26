# Schnittprüfung M2, Kern ohne Fenster

Ausgabe von `npm run factory -- schnitt 546abeec3dc254bc64683bf88fce3a0d4ea2741c --basis ziel/main --laufdateien`, 26. Dezember 2026. Das Werkzeug muss für diesen Schnitt nicht bestehen (Ansage des Art-Directors).

- **CI:** Das Werkzeug kommt nicht an die CI des Hauptprojekts. Im Fork sind die Läufe 51900092161 und 51900121887 auf genau diesem Commit grün.
- **„nur zum Teil“ und „ohne Urteil“:** Die Laufdateien schneiden die Pakete verschieden, und einige nennen schon Tickets aus stand-m3. Das Review hat den ganzen Commit freigegeben.
- **Offene P1:** M2-68 bis M2-73 gehören zu agenten-zugriff/65, FACTORY-58 zum Werkzeug, RAHMEN22-2 zum App-Rahmen; nichts davon steckt im Schnitt. M2-35, KIT-15, KIT-23 und KIT-24 stecken schon in main und haben Tickets (E279).
- **Laufdateien in der Geschichte:** gegenüber #369 kommt kein solcher Commit dazu.

```text
Schnitt 546abeec3dc254bc64683bf88fce3a0d4ea2741c: NICHT BESTANDEN
Basis ziel/main (b7c74b58d7ba084c492bd6defbee4215484fe576)

main enthalten: bestanden, ziel/main (b7c74b58d7) ist enthalten
CI-Lauf: nicht geprüft, kein Zugriff über gh auf MichaelKayos/Minimap (angemeldet? Netz?)
Regeltests: bestanden, hier gefahren
Übrige Regeltests: Hinweis, nicht gefahren, außer feste-texte, typenpaket, plugin-removal-list, adr-nummern, erzeugte-dateien; alle fährt erst „CI grün“ bei Code
Keine Laufdatei: bestanden, keine im Baum
Laufdatei in der Geschichte: Hinweis, 55 Commits, zuletzt 581a08cf2c, e17a6c971d, 77356b8aec; ob sie so übertragen werden darf, entscheidet der Nutzer
Stand der Laufdateien: Hinweis, fork/factory/zielarchitektur/art-director:.scratch/architecture/factory/lauf.json; Art-Director 2026-12-26T05:01:51Z, Bau Umbau (#369) 2026-12-26T04:42:45Z, Bau App-Rahmen (#357) 2026-12-26T05:12:23Z, Improvement 2026-12-26T05:01:51Z, Merge-Koordinator 2026-12-26T05:01:23Z, Review: erste Freigabe, App-Rahmen 2026-12-26T04:15:59Z, Review: zweiter Meilenstein des Umbaus 2026-12-26T05:18:40Z, Release Readiness 2026-12-26T00:39:34Z
Paket abfragen: bestanden, frei für 2e7face128
Paket tueren: bestanden, frei für 0f41309c55
Paket kern: bestanden, frei für 489728563e
Paket terminal: bestanden, frei für 72fea9733b
Paket agent: bestanden, frei für 052729db9d
Paket kit: bestanden, frei für 2e7face128
Paket ecs: bestanden, frei für 6c9baade4e
Paket main: bestanden, frei für 35d20d6d32
Paket leitstand: bestanden, frei für 1db700e7e8
Paket fenster-tuer: nicht bestanden, steckt nur zum Teil im Schnitt
Paket einordnung-79: nicht bestanden, ohne Urteil des Reviews
Paket agenten-zugriff-41: bestanden, frei für ba007e74e1
Paket stand-m2: nicht bestanden, steckt nur zum Teil im Schnitt
Paket workflow-board-67: bestanden, frei für 2c4d4ec536
Paket agenten-zugriff-33: bestanden, frei für df2f35648a
Paket einordnung-336: bestanden, frei für ab8f83b521
Paket agenten-zugriff-36: bestanden, frei für 7e6713a3f6
Paket main-336: bestanden, frei für 3e82650550
Paket fehler-aus-main: bestanden, frei für dc03dd5141
Paket entscheidungen-289: bestanden, frei für dab53532f4
Paket factory-skill-text: bestanden, frei für 50123b17e8
Paket entscheidungen-289-hinweis: bestanden, frei für 6f6858329b
Paket schnitt-m1: bestanden, frei für 4576046ce2
Paket befunde-notstopp: bestanden, frei für 6ace181e45
Paket agenten-zugriff-35: bestanden, frei für d0e40f1eb8
Paket entscheidungen-291: bestanden, frei für 72d555fb59
Paket befunde-agent-stand: bestanden, frei für 186f60f1ca
Paket befunde-akten: bestanden, frei für b334b0a577
Paket befunde-azure-lesen: bestanden, frei für 3f5eefffba
Paket befunde-quiz-antworten: bestanden, frei für 1a12477021
Paket nachtrag-nach-m1: bestanden, frei für 034b30e73c
Paket agenten-zugriff-43: bestanden, frei für 61381c435d
Paket entscheidungen-295: bestanden, frei für d946d5a91c
Paket befunde-akten-gleichzeitig: bestanden, frei für 73df0fcf00
Paket befunde-e2e-sandbox: bestanden, frei für b1a57187a6
Paket agenten-zugriff-50: bestanden, frei für c30d328f25
Paket befunde-akten-anzeige: bestanden, frei für 1ab00050a4
Paket factory-schnitt-nutzbar: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket agenten-zugriff-68: bestanden, frei für 189a72c198
Paket erweiterungen-96: bestanden, frei für ce446ad4e3
Paket kern-ohne-fenster: nicht bestanden, ohne Urteil des Reviews
Paket stroeme: nicht bestanden, ohne Urteil des Reviews
Paket befunde-board67-5: bestanden, frei für da306a104f
Paket befunde-e2e-paket: bestanden, frei für d2d657204a
Paket befunde-antworten-kennungen: bestanden, frei für eef9401081
Paket entscheidungen-298: bestanden, frei für 0a9a00bf0a
Paket befunde-akten-pairing: bestanden, frei für 4d73e003db
Paket oberflaechen-architektur-22: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-rel-142: bestanden, frei für 44ded6a4b6
Paket agenten-zugriff-65: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-rel-147: bestanden, frei für 382596f083
Paket workflow-board-68: nicht geprüft, ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag
Paket befunde-m2-77-health: nicht bestanden, steckt nur zum Teil im Schnitt
Paket eigene-skripte: nicht bestanden, steckt nur zum Teil im Schnitt
Paket board-ohne-fenster: nicht bestanden, steckt nur zum Teil im Schnitt
Paket nur-der-mensch: nicht bestanden, steckt nur zum Teil im Schnitt
Nicht in diesem Commit: Hinweis, rahmen-1 (Commits im Schnitt nennen oberflaechen-architektur/03, oberflaechen-architektur/04, oberflaechen-architektur/07, oberflaechen-architektur/16, oberflaechen-architektur/17, oberflaechen-architektur/18, oberflaechen-architektur/19, oberflaechen-architektur/20), rahmen-main, rahmen-stufe-1 (Commits im Schnitt nennen oberflaechen-architektur/21, oberflaechen-architektur/26), rahmen-main-336, rahmen-26, rahmen-21, schnitt-m1-rahmen, rahmen-dokumente, befunde-rahmen-26, erweiterungen-97, agenten-zugriff-46, dienste-an-der-umgebung (Commits im Schnitt nennen agenten-zugriff/65)
Offene P0 und P1: nicht bestanden, P1 M2-68 Ein im richtigen Moment getauschter Verweis öffnet Agenten den Datenordner; P1 M2-69 Der Werkzeugsatz für Erweiterungen schreibt über einen Verweis in eine fremde Erweiterung; P1 M2-70 Ein Schritt eines Workflows schreibt in den Datenordner; P1 M2-71 Ereignisse nennen Erweiterungen Namen aus dem Datenordner; P1 M2-72 view.show nennt den Ordner eines gesperrten Features; P1 M2-73 Der Regeltest übersieht neue Wege, auf denen Dateien an Agenten gehen; P1 FACTORY-58 Code, den kein Paket nennt, meldet der Freigabebefehl nicht; P1 RAHMEN22-2 Wer beim Laden weiterklickt, behält den Fokus dort; heute springt er zur Seite; P1 M2-35 Kommentare im Kopf einer Akte gehen beim Speichern verloren (schon in main, Ticket native-pull-requests/32); P1 KIT-15 DESIGN.md und ENVIRONMENT.md schreiben hält den Hauptprozess an (schon in main, Ticket reliability/17); P1 KIT-23 Notiz mit tiefem Kopf speichern hält den Hauptprozess an (schon in main, Ticket design-studio/41); P1 KIT-24 Titel eines Gesprächs mit tiefem Kopf ändern hält den Hauptprozess an (schon in main, Ticket agent-inbox/66)
```
