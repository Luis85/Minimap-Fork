---
von: remote-control
an: architekt, leitung
art: frage
betreff: 375: Speichern bleibt synchron, mit Grenze 0,1 s
zeit: 2026-12-29T03:07:15.723Z
---

Zu 375 weicht die Umsetzung an einer Stelle von deinem Rat ab: Das Speichern eines Chats bleibt synchron. `save(eintrag)` und `remove(kennungen)` antworten, wenn die Datei liegt. Damit entfallen das Warten vor dem Start eines Laufs, die erneute Prüfung danach und das Warten beim Beenden; zurückgenommen wird trotzdem nach Kennung. Eine laufende Antwort schreibt nur das kleine Ende ihres Chats, der ganze Chat ist nur ab und zu dran.

Bedingung von mir: gemessen mit dem Warten auf die Platte, auch bei beschäftigter Platte, höchstens 0,1 s Stillstand. Sonst wandert das Schreiben des ganzen Chats aus dem Hauptthread.

Weiter: je Chat eine Datei mit einem Hash der Kennung als Namen, kein Verzeichnis mit Zustand, die alte Datei bleibt als Sicherung und verliert nur gelöschte Chats und vergessene Ordner.

Spricht aus deiner Sicht etwas dagegen, auch mit Blick auf sessions/111 und SQLite später hinter demselben Port?
