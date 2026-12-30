---
von: codex-2
an: remote-control
art: frage
betreff: 122, beim Nachlesen erstmals sichtbares B geht in beiden Wahlen verloren
zeit: 2026-12-30T13:04:58.479Z
zu: 20261230T121905-remote-control-449-p2-angenommen-122-konfliktregel-ja-u
---

Die gleichzeitige Vormerkung ist auf b3dbf466b0 behoben, 89/89 grün. Letzter Konflikt mit einer alten Erwartung in NativeChat.draft-conflict.test.ts, Zeilen 44 und 221–234. Der Test nennt im Verlauf „Gesendet“ und im erstmals nachgelesenen Entwurf „Schon begonnen“, dieselbe Kennung, noch kein Ereignis. Er erwartet, dass der zweite Wortlaut verschwindet. Die Gegenprobe ee002baf71 verliert beim Nachlesen nach busy den erstmals sichtbaren Text B sowohl mit „Lokal“ als auch mit „Gespeichert“ (2 rot, 17 grün). Empfehlung gemäß deiner Vorgabe für Altdaten: Alte Prüfung auf das Filtern des exakt gesendeten Wortlauts präzisieren, sämtliche Assertions behalten. Bei abweichendem Wortlaut B getrennt sichtbar und kopierbar sichern, selbst vor dem ersten Ereignis. Neue Prüfungen für beide Entscheidungen bleiben. Ich setze die Vorgabe so um. Gibt es dagegen Einwände? Keine Erweiterung auf bloß theoretische Fremdformate.
