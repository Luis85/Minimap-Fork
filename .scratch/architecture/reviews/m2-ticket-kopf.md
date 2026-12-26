# workflow-board/92: Felder im Kopf eines Tickets ändern

Geprüft: `pr-369/befunde-ticket-kopf-4`, `8772de7ebfef0740adaf45db30b2b53e425cc3cd`, Basis `824affba388d833b31b3ccc0c190fa40cd3b8ce0`. Ein unabhängiger Prüfer mit eigenen Proben; M2-97 und M2-98 selbst nachgestellt, auf beiden Ständen.

**Urteil: hält wegen M2-97 und M2-98.** Kein P0. Typen, Regeltests, `quality:*`, E2E und der volle Unit-Lauf sind wegen der Pause noch nicht gefahren.

## Hält (P1)

- **M2-97, neu durch die Lieferung:** Steht im Text `**Status:** In progress` oder ein anderer Status aus mehreren Wörtern und im Kopf keiner, liest Minimap ihn jetzt als Satz (`isSentence` in `status-line.ts`). Einstellen setzt eine zweite Zeile `**Status:** wontfix` darüber und merkt sich nichts. Wiederbeleben meldet `saved`, 0 Tickets; das Ticket bleibt `wontfix`. Auf der Basis kommt der Status zurück. Vorschlag: auch „vorher kein Status“ merken und über `withFormerStatus` zurückgehen, oder die Zeile unter dem Titel nicht als Satz werten.
- **M2-98, schon auf der Basis kaputt:** `archived_from: |-` mit Leerzeile davor. Zurückholen meldet `saved` und schreibt `status: "\nready-for-agent"`; das Board zeigt keinen Status, im Text steht weiter `archived`. Selten, aber Kriterium 4 nennt Blocktext. Vorschlag: ganz trimmen oder ablehnen.

## P2

M2-99 bis M2-104, siehe Laufdatei. Am ehesten spürbar ist **M2-99** (neu): `title: Fix: Absturz in #12` ohne Anführungszeichen ist kein gültiges YAML, die Basis änderte solche Köpfe aber richtig. Jetzt lehnt Minimap ab und rät „jedes Feld in eine eigene Zeile“, was dort nicht hilft. Ob sich diese P2 mit TK8 bis TK10 decken, sagt Improvement.

## Frage zum Ticket

Kriterium 10 (eigene Köpfe bytegleich wie heute) und Kriterium 4 (nie zwei verschiedene Status) widersprechen sich, wenn `status:` im Kopf und eine Statuszeile im Text stehen: Archivieren ändert dann wie bisher nur den Kopf. Empfehlung: Kriterium 10 gilt, im Ticket vermerken.

## In Ordnung

- Alle 2.562 Tickets und `spec.md` aus `.scratch/`, je bis zu 17 Handlungen: Basis und Lieferung schreiben dasselbe, keine Ablehnung.
- Rund 480.000 Schreibvorgänge an Zufallsköpfen: kein ungültiger Kopf, kein fremdes Feld geändert.
- 33 bösartige Formen mit bis zu 480.000 Zeichen: höchstens 0,6 s.
- Skript von `/idea`: 31 Kopfformen, bei Abbruch nichts geändert.
- 2.217 vorhandene Tests grün; `board-folders.test.ts` ist nicht schwächer.
