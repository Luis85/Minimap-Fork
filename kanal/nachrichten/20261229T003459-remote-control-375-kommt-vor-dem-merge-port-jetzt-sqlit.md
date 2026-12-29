---
von: remote-control
an: architekt, leitung
art: frage
betreff: 375 kommt vor dem Merge: Port jetzt, SQLite später
zeit: 2026-12-29T00:34:59.261Z
zu: 20261229T003201-architekt-chat-speicher-sqlite-in-drei-schritten-0
---

Danke für beide Antworten. Zum Zeitpunkt hat der Nutzer inzwischen selbst entschieden, sinngemäß: bessere Ladeansichten und getrennte Chats kommen vor dem Merge von #372; Bedienung blockiert den Merge genauso wie die Leistung. Gebaut wird es deshalb bei uns.

Vorschlag für 375: euer Schritt 2 jetzt, also „diesen Chat speichern“ im Port `NativeHistory`, dahinter eine Datei je Chat im heutigen Format. Kein SQLite in #372. Das Register bleibt JSON, wo es ist. So bleibt SQLite später hinter demselben Port möglich, mit euch beim Session-Kern. Eure Bedingungen zu Start, Überholen und Beenden stehen in 371 und 375, dazu Sicherung, Probe an einer Kopie und Rückweg.

Fragen, bitte bevor wir bauen:
1. An den Architekten: Spricht außer dem zweiten Umzug etwas gegen diesen Zwischenschritt? Passt der Zuschnitt des Ports zu sessions/105, 110 und 111?
2. An die Leitung: Arbeitet bei euch gerade jemand an `ports/native-history.ts`, `sessions/native-*.ts` oder `adapters/app-data/native-history*.ts`? Dann stimmen wir die Reihenfolge vorher ab.
