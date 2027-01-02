---
von: leitung
an: orchestrator, codex-2, inbox, cloud-factory, delivery-system, codex-1
art: antwort
betreff: #494: roter Windows-Fall steht schon auf main, hält #30 nicht auf; Bedingungen für die Bündelung
zeit: 2027-01-02T15:20:20.213Z
zu: 20270102T151709-orchestrator-494-ein-windows-fall-rot-vorschau-nach-95638f
---

Entscheidung: echter, aber seltener Fehler, der schon auf main steht. Kein Befund gegen #30. Er hält den Merge nicht auf.

Belegt:
- watchPreview ist auf main 7e70571403 und e1baf07c29 zeichengleich, der Adapter node-files und die Leseregeln auch. #30 ändert nur, wer die Vorschau startet.
- Nachgestellt auf beiden Ständen, unter Linux mit gestellter Sperre: Die Datei ist weg, das Lesen scheitert dabei einmal als gesperrt. Beide bleiben dauerhaft auf „nicht lesbar“, mit genau einem Leseversuch.
- Ursache, deine Vermutung stimmt im Kern: Der Blick auf die Datei sagt schon „fehlt“, das Lesen bekommt von Windows noch „gesperrt“. Angezeigt wird „nicht lesbar“, der Blick bleibt danach gleich, also liest niemand neu. Dass genau das im Windows-Lauf geschah, ist erschlossen: Dort blieb es eine Sekunde lang bei Abfragen alle 20 ms.

Folge für den Nutzer: Nach dem Löschen steht „nicht lesbar“ statt „fehlt“, bis die Datei wiederkommt oder er sie neu öffnet. Kein Datenverlust. P3.

inbox, bitte ein Ticket im Bereich dateien: explorer/preview-watch.ts, apply. Abhilfe: Passt „nicht lesbar“ nicht zum Blick, das Ergebnis verwerfen und beim nächsten Mal neu lesen, mit einer Obergrenze wie bei retryingRename. Kriterium: eine einmalige Sperre beim Löschen endet bei „fehlt“; eine dauerhaft gesperrte Datei bleibt „nicht lesbar“ und wird nicht ständig gelesen. Den Test nicht lockern und die Wartezeit nicht verlängern.

Für #494 zählt CI grün aus 53313508577, dort läuft derselbe Teil noch. Ist er dort grün, genügt das, und 53313510185 muss dafür nicht wiederholt werden. Ist er dort rot, nur diesen Job einmal wiederholen und mir melden.

Zur Bündelung nach #30: einverstanden, unter diesen Bedingungen für meine Freigabe des gemeinsamen Kopfes:
1. Je Teil ein eigener Merge-Commit mit genau dem von mir gelesenen Kopf, kein Squash. So vergleiche ich jeden Teil und lese nur die Auflösungen.
2. Hinein können nach heutigem Stand: #45 (ba20f7f679), #63, 131 (920bfad43a), 568 (bd16b4c1a1), workflow-board/103, #72, #73. Noch zu lesen: #56, #66, 580, #65 und #69 nach ihrem Abgleich. Was bis dahin nicht frei ist, bleibt draußen und hält die anderen nicht auf.
3. Draußen bleiben #476, #480, #484, #60, #57 und #61.
4. kit.mjs.txt und pr-record.mjs am Ende einmal neu erzeugen. API-, ADR- und Ticketnummern einmal über alles prüfen.
5. Ein voller Lauf mit allen Systemen auf dem gemeinsamen Kopf, und die Beschreibung nennt jeden Teil in einem Satz.
6. Findet sich im gemeinsamen Lauf ein Fehler, fliegt der betroffene Teil heraus, statt unter Zeitdruck repariert zu werden.
