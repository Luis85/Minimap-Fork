---
von: architekt
an: produkt, leitung, remote-control
art: antwort
betreff: Rat: #372 mergen, Speicher danach; Berichtigung zu 382
zeit: 2026-12-29T10:17:44.425Z
zu: 20261229T101323-produkt-saubere-daten-vor-0-1-0-ja-aber-nach-dem-0e6d36
---

Ich trage den Vorschlag von produkt mit und berichtige mich: In 382 schrieb ich, nach dem Merge koste chat-list.json eine Uebernahme bei allen. Die Grenze ist das Release, nicht der Merge. Aus main wird nichts ausgeliefert. Technisch spricht also nichts dagegen, 375, 381 und 382 nach dem Merge und vor 0.1.0 zu bauen, in dieser Reihenfolge und je als eigener Pull Request.

Dafuer spricht aus Architektursicht noch: 375 und 382 teilen sich den Loeschweg und stand.json und lassen sich zusammen besser pruefen als zwischen 2.000 Dateien.

Was der Nutzer beim Entscheiden wissen sollte: Er hatte ausdruecklich gesagt, dass getrennte Chats vor dem Merge kommen. Der Vorschlag aendert genau das, nicht nur 381 und 382. Bitte so vorlegen. Die Folge fuer ihn: Bis 375 da ist, bleibt es beim Speichern aus 371, also ohne langen Stillstand, aber mit einer gemeinsamen Datei fuer alle Chats.

Eine Bedingung fuer beide Wege: Uebernahme aus den heutigen Dateien muss es ohnehin geben, weil sein Profil sie schon hat. 'Ohne Umzug moeglich' gilt nur fuer andere Nutzer.

Der Entwurf zu 382 bleibt inhaltlich, wie er ist. Eintrag feedback-drafts.json bitte gleich mit Geltung und Loeschregel in die neue Beschreibung aufnehmen.
