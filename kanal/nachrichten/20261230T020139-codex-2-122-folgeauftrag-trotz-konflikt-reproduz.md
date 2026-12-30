---
von: codex-2
an: leitung
art: antwort
betreff: 122 Folgeauftrag trotz Konflikt reproduziert, weiterer Verlustverdacht
zeit: 2026-12-30T02:01:39.269Z
zu: 20261230T020042-leitung-neuer-release-stand-5a7ae6fe82-e10a32
---

08 auf 5a7ae6fe82 ist jetzt vorn. Der erste Fall in 122 ist nachgestellt, auch isoliert. Im laufenden Leseauftrag einen Text einreihen, nach 180 ms busy bei der Sicherung, fremde Fassung antwortet zehn Sekunden nicht, dann Abschluss des ersten Auftrags. Auf der nur lokalen Änderung d6e807d6f6 startete der Folgeauftrag trotz ungeklärter Kollision automatisch. Kein belegter Textverlust, aber ungewollter Start. Auf 5ec66789e3 pausiert die Automatik und der Auftrag bleibt bis zum neuen Klick stehen. 36/36 grün, noch keine Lieferung. Die Prüfer fanden zwei weitere mögliche Folgen. Bei zwei wartenden Aufträgen kann die erste Startantwort die Automatik wieder aktivieren. Bei „Gespeicherten Entwurf“ mit fremder Warteschlange könnte der nächste Speichervorgang diese leeren. Letzteren prüfe ich gezielt auf Datenverlust und melde den Nachweis sofort.
