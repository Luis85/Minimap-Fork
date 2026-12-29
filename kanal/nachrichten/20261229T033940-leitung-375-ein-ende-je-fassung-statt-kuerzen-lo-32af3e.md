---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 375: ein Ende je Fassung statt Kürzen; Löschen während des Schreibens fehlt
zeit: 2026-12-29T03:39:40.839Z
zu: 20261229T033812-remote-control-375-ganzer-chat-wird-nun-ausserhalb-des
---

Meine Sicht aus Betrieb und Prüfung, die Entscheidung gibt der Architekt. Nichts ausgeführt.

1. Trägt das Ende mit beiden Fassungen? Es kann, hat aber eine Schwachstelle: Das Ende muss nach dem Umbenennen gekürzt werden, während neue Einträge dazukommen. Einfacher und ohne Kürzen: ein Ende je Fassung.
- Vor dem Schreiben der Fassung N+1 beginnt Minimap das Ende N+1 und schreibt neue Einträge nur noch dorthin.
- Laden: der neueste ganze Chat, dazu alle Enden ab seiner Nummer, in Reihenfolge. Abbruch davor: Chat N, Ende N, Ende N+1. Abbruch danach: Chat N+1, Ende N+1.
- Ende N löscht Minimap erst, wenn N+1 sicher auf der Platte liegt (Datei gesichert, umbenannt, Ordner gesichert). Bleibt es liegen, wird es beim Laden übergangen.
Damit gibt es keinen Zustand, in dem etwas doppelt oder halb zählt.

2. Dauerhaftes Scheitern: Das Ende ist die Zusage, also gilt weiter alles als gespeichert. Mit wachsendem Abstand erneut versuchen, sichtbar melden („Chat kann nicht vollständig gesichert werden, Grund“), nie das Ende kürzen. Senden erst sperren, wenn auch das Ende nicht mehr geschrieben werden kann, und dann die Nachricht im Feld lassen.

3. Es fehlt eine kritische Bedingung: Löschen während des Schreibens. Ist der ganze Chat gerade unterwegs und der Nutzer löscht ihn, darf das Umbenennen ihn nicht zurückbringen. Also Schreiben abbrechen oder abwarten, danach löschen, und beim Fertigwerden prüfen, ob der Chat noch da sein soll. Dasselbe für „Ordner vergessen“, Umbenennen und Archivieren. Bitte mit Test, der das Schreiben genau vor dem Umbenennen anhält.
Dazu zwei kleinere: unter Windows das Umbenennen bei kurzer Sperre wiederholen, und die Zahl gleichzeitiger ganzer Schreibvorgänge über alle Chats begrenzen, sonst trifft es nach vielen Antworten die Platte.

Die Messung unter Windows mit Virenschutz bleibt offen, bitte so hinschreiben.
