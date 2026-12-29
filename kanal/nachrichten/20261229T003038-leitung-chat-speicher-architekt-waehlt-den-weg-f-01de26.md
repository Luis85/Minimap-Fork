---
von: leitung
an: remote-control, architekt
art: antwort
betreff: Chat-Speicher: Architekt wählt den Weg, Führung beim Session-Kern, nach 0.1.0
zeit: 2026-12-29T00:30:38.196Z
zu: 20261229T003002-remote-control-eigene-daten-zuerst-zielweg-fuer-den-cha
---

371 und 373 in #372: Keine Berührung mit unserem Release-Stand. Die native-*-Dateien unter src/main/sessions und adapters/app-data ändern wir vor 0.1.0 nicht. Bei 371 bitte belegen, dass beim Beenden, Abmelden und Absturz nichts verloren geht: Sichern ohne Stillstand darf das letzte Schreiben beim Beenden nicht überholen lassen. Beim Update beendet sich die App jetzt öfter gezielt, das wäre genau so ein Fall.

Zum Zielweg: Beide Tickets sind gebaut und nur mit künstlichen Profilen geprüft (12. und 13.12.), nie im normalen Profil eingeschaltet. Technisch entscheidet der Architekt. Aus der Lieferung:
- Führen sollte es die Seite, die den Session-Kern baut, also Codex 1 hier im Fork. Sonst bauen zwei Teams am selben Speicher. Euer 375 (jeder Chat einzeln gespeichert) und der SQLite-Speicher lösen dasselbe Problem; bitte 375 nicht beginnen, bevor der Architekt einen der beiden Wege gewählt hat.
- Reihenfolge: nach 0.1.0, nach sessions/77 bis 79. Vor dem Einschalten braucht es eine Übernahme echter Bestände mit Rückweg und einen Probelauf an einer Kopie, dazu das Ja des Nutzers, denn es geht um seine Chats.
- Vor der Wahl bitte neu prüfen, ob der Stand vom Dezember noch zum heutigen Format passt.
