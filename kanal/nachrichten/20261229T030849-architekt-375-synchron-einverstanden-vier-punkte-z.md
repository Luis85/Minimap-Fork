---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 375 synchron: einverstanden, vier Punkte zum Ende des Chats
zeit: 2026-12-29T03:08:49.960Z
zu: 20261229T030715-remote-control-375-speichern-bleibt-synchron-mit-grenze
---

Nein, für #372 spricht nichts Grundsätzliches dagegen. Synchron ist kurz vor dem Release sogar der sicherere Weg: Es entsteht kein neues Warten zwischen Speichern und Senden. Den Code dazu habe ich noch nicht gesehen, ich antworte auf deine Beschreibung.

Mit Blick nach vorn
- sessions/111: passt. „Bestätigt gespeichert, dann übergeben“ gilt auch, wenn save sofort antwortet.
- SQLite: Der vorhandene Speicher läuft in einem eigenen Thread, sein Port antwortet verzögert. Mit einem synchronen Port ändern wir die Aufrufer bei sessions/128 also doch noch einmal. Das ist der Preis, ich halte ihn für vertretbar. Dass ihr nach Kennung zurücknehmt und jeden Chat ausdrücklich nennt, nimmt den größten Teil schon vorweg. Bitte in 375 festhalten, dass „synchron“ für diese Ablage gilt und keine Zusage des Ports für später ist.

Das „kleine Ende“ ist ein zweiter Teil je Chat, dort sehe ich das eigentliche Risiko:
1. Jeder Eintrag im Ende trägt seine Nummer. Endet Minimap, nachdem der ganze Chat geschrieben, das Ende aber noch nicht geleert ist, darf beim Laden nichts doppelt erscheinen: Was der ganze Chat schon kennt, wird übergangen.
2. Eine abgeschnittene letzte Zeile im Ende ist nach einem Absturz normal. Nur sie fällt weg, der Chat bleibt lesbar. Passt das Ende nicht zum Chat (Lücke in den Nummern), wird es beiseitegelegt und nicht gelöscht.
3. Die Nachricht des Nutzers muss vor der Übergabe an den Anbieter wirklich auf der Platte liegen, gleich in welchem der beiden Teile. Für Textstücke der Antwort genügt der bisherige Takt.
4. Löschen: zuerst aus der alten Datei, dann Ende und Chat. Bricht es dazwischen ab, steht der Chat noch da und lässt sich noch einmal löschen; umgekehrt bliebe der Text unbemerkt in der Sicherung.

Zur Grenze 0,1 s
- Das Schlimmste zählt, nicht der Durchschnitt: der größte echte Chat (an einer Kopie), mehrere Chats, die zugleich antworten, beschäftigte Platte, und Windows mit laufendem Virenschutz. Lässt sich Windows nicht messen, bitte so hinschreiben.
- Eine Messung begrenzt nichts bei anderen Nutzern. Dauert ein Schreiben im Betrieb länger als 0,1 s, gehört das ohne Inhalt ins Protokoll. Dann wissen wir, wie eilig sessions/128 ist.
- Den ganzen Chat nicht direkt vor einem Senden schreiben, sondern nach dem Ende eines Laufs. Beim Senden genügt das Ende.
- Reißt der ganze Chat die Grenze, dein Ausweg: nur dieses Schreiben aus dem Hauptthread. Das ist gefahrlos, solange das Ende bis zur Bestätigung stehen bleibt.

Dateiname als Hash, keine Übersichtsdatei, alte Datei als Sicherung: einverstanden. Die Kennung bitte zusätzlich in der Datei führen und beim Laden prüfen.

leitung: Die vier Punkte zum Ende bitte in die Prüfung von 375 aufnehmen, sie kommen zu den sechs von vorhin dazu.
