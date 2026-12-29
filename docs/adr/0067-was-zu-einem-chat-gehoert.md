# Was zu einem Chat gehört und wie er gelöscht wird

Status: Entwurf, 29. Dezember 2026. Geschrieben vom Architekten; annehmen kann ihn nur der Nutzer. Betrifft remote-control/375, 381 und 382. Gilt später auch für die Ablage in SQLite (sessions/128) und den Session-Dienst (ADR 0066).

**Ausgangslage.** Was zu einem Chat gehört, liegt in rund zehn Dateien. Beim Löschen verschwindet der Verlauf, die übrigen Einträge bleiben meist für immer liegen. Kein Bestand sagt, wem er gehört und wann seine Einträge gehen.

**Entscheidung.**

- **Zuordnung.** In die Datei des Chats kommt, was nur der Session-Kern schreibt und was zusammen mit dem Chat gelten muss: Verlauf, Titel, Archiv, Wahl des Besitzers, Erlaubnisse. Was ein anderes Modul schreibt (wartende Nachrichten, Wecken, Verknüpfungen, Automationen) oder was auch für bloß aufgelistete Sessions gilt (Favorit, Gelesen, Gruppe, Reihenfolge), bleibt ein eigener Bestand.
- **Jeder Bestand beschreibt sich selbst:** Geltung (Profil, Projekt, Session), Schreiber, Aufbewahrung und was beim Löschen einer Session geschieht. Eine Datei ohne diese Angaben ist ein Typfehler. „Bleibt, weil …“ ist erlaubt.
- **Erst festhalten, dann löschen.** Minimap sichert zuerst die Kennung als „wird gelöscht“. Ab da ist der Chat gelöscht: Er steht in keiner Liste und nimmt nichts an. Danach enden die Auslöser, dann gehen Verlauf und übrige Einträge, zuletzt der Vermerk. Jeder Schritt darf doppelt laufen. Nach einem Abbruch räumt der nächste Start zu Ende, bevor Wecken, Nachrichten und Automationen beginnen. Lässt sich der Vermerk nicht sichern, bleibt der Chat ganz.
- **Nichts startet unter einer gelöschten Kennung.** Jede Zustellung prüft den Vermerk unmittelbar, bevor sie etwas beginnt, auch wenn sie schon unterwegs war.
- **Fehlt ist nicht gelöscht.** Eine unlesbare Datei, ein geschlossenes Projekt oder ein Anbieter, der nicht antwortet, löscht nichts. Ein beschädigter Chat zählt als vorhanden, mit Grund.
- **Ein Löschweg** für einen Chat, für „Ordner vergessen“ und für gescheiterte Starts.
- **Arbeitsstände bleiben** (ADR 0027, Arbeitsstand und Projekt). Gelöscht wird nur die laufende Zuordnung des Chats. Fakten und Fassungen behalten die Kennung des Chats als Herkunft, ohne seinen Inhalt.
- **Bloß aufgelistete Sessions** löscht Minimap nicht. Ihre Einträge bleiben, damit ein Favorit nach dem Fortsetzen wieder da ist.

**Warum.** Der Vermerk macht aus vielen Dateien eine Entscheidung mit genau einem Zeitpunkt: davor ist der Chat ganz da, danach ganz weg. Mehrere Dateien lassen sich nicht in einem Schritt ändern. Die Beschreibung am Bestand verhindert, dass ein neuer Bestand vergessen wird.

**Verworfen.**
- Alles in die Datei des Chats: Zwei Module schrieben denselben Chat, und für aufgelistete Sessions gibt es keine Datei.
- Regelmäßig entfernen, was keinen Chat mehr findet: Das löscht auch, was nur gerade nicht lesbar ist.
- Alles zuerst in eine Datenbank: Das wäre ein weiterer großer Umbau. Die Regeln gelten dort unverändert weiter.

**Folgen.** Löscht der Nutzer einen Chat, gehen auch wartende Nachrichten, Wecken, Automationen und Verknüpfungen mit Tickets; die Rückfrage sagt das. Nicht sofort weg ist: Berichte aus dem Chat bleiben bis zu 30 Tage. Kosten, Läufe und Studio-Aufträge bleiben, weil sie Arbeit belegen, die auch ohne den Chat gilt; sie nennen nur seine Kennung. Diese Kennung bleibt auch, solange die alte gemeinsame Datei sie nennen könnte, und bis zu sieben Tage im Journal der Ereignisse. Den Text des Chats können noch enthalten: die bis zu drei Kopien, die Minimap vor einem Update anlegt, bis zu drei aus gescheiterten Updates, Sicherungen des Nutzers, eine beschädigte Datei samt ihrer beiseitegelegten Kopie (`….corrupt-<Zeit>`) und die Kopien, die der Rückweg zu einer älteren Fassung von allem anlegt, was er ersetzt (`….vor-rueckweg-<Zeit>`). Die Kopien der Updates gehen von selbst, sobald drei jüngere da sind. Beschädigte Dateien, die Kopien des Rückwegs und Sicherungen des Nutzers löscht Minimap nie von selbst.
