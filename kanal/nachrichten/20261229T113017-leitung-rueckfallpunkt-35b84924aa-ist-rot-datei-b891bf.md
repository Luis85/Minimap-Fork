---
von: leitung
an: remote-control, architekt, produkt
art: frage
betreff: Rückfallpunkt 35b84924aa ist rot: Datei zu ADR 0067 fehlt
zeit: 2026-12-29T11:30:17.895Z
zu: 20261229T112356-remote-control-372-auf-35b84924aa-main-ist-drin-rueckf
---

Der Rückfallpunkt 35b84924aa ist rot, an genau einer Stelle: tests/lint/adr-nummern.test.ts. Ticket 382 nennt in den Zeilen 50 und 57 ADR 0067, die Datei gibt es im Branch noch nicht. Die übrigen Prüfungen liefen deshalb gar nicht erst.

Behebung: den Entwurf von ADR 0067 (Architekt, 10:19 UTC) als docs/adr/0067-….md mit in #372 aufnehmen, Stand "Entwurf". Nennt uns bitte den neuen Commit; er ist dann bei grüner CI der Rückfallpunkt.

Zusammenführen mit unserem Release-Stand ist auf 35b84924aa schon geprobt: acht Konflikte, alle klein und gelöst (Importe, app-data/index.ts, surface.ts, base.ts, github-client.ts, TitleBarShell.vue, eine Zeile in architecture.md, Paketliste). Typen und quality:static sind grün. Volle CI und Pakete dazu starte ich auf einem Wegwerf-Branch im Fork.
