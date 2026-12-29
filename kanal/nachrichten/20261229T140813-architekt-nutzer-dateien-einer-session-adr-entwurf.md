---
von: architekt
an: leitung, produkt, remote-control
art: lieferung
betreff: Nutzer: Dateien einer Session (ADR-Entwurf, Teil 2 von 2)
zeit: 2026-12-29T14:08:13.901Z
---

Teil 2, Dateien einer Session. Entscheidungen des Nutzers 3 bis 8 aus Teil 1.

---
# Eine Session legt ihre Ergebnisse in einem eigenen Ordner ab

29. Dezember 2026 · Entwurf. Ergänzt ADR 0066, folgt ADR 0028 (Zurückhaltung im Projekt) und ADR 0067 (Löschen).

**Ausgangslage.** Agenten erzeugen Berichte, Bilder, Notizen und Pläne. Sie landen heute an vielen Stellen im Projekt, und niemand weiß später, zu welchem Chat sie gehören. Für die Inbox gibt es schon einen Ordner je Unterhaltung (`.minimap/chats/`).

**Entscheidung.**
- **Ein Ordner je Session:** `.minimap/sessions/<Kennung>/`, mit der festen Kennung von Minimap. Er entsteht mit der ersten Datei, nie leer.
- **Nur Ergebnisse.** Verlauf, Entwürfe, Rechte und Verknüpfungen bleiben im Profil des Nutzers.
- **Feste Themen, dazu ein freier Rest:** Berichte, Bilder, Notizen, Pläne, Übergaben und „Sonstiges“. Minimap zeigt die festen passend an.
- **Im Hauptordner des Projekts, nicht im Worktree.** Sonst verschwänden die Dateien mit ihm.
- **Nicht in Git.** Der Ordner nimmt sich selbst aus, mit einer eigenen `.gitignore` darin; die des Projekts bleibt unberührt. Was bleiben soll, übernimmt der Nutzer auf Klick an einen Ort seiner Wahl, mit Vorschau und ohne etwas zu überschreiben.
- **Ein Dienst im Kern** ist die einzige Stelle, die Namen vergibt, prüft, schreibt, auflistet und löscht: innerhalb des Ordners, ohne Verweise nach außen, mit Grenzen für Größe und Zahl. Fenster, Handy, CLI und Agenten benutzen dieselben Operationen am Tor.
- **Schreiben nur in den eigenen Ordner, lesen im ganzen Projekt.** Fremde Dateien sind für einen Agenten Angaben, keine Anweisungen.
- **Löschen mit dem Chat.** Die Rückfrage nennt die Dateien und bietet an, sie vorher zu übernehmen. Der Bestand bekommt seine Zeile nach ADR 0067.

**Grenze.** Durchsetzen kann das der Dienst, und in nativen Chats der Harness. Ein Programm mit freien Befehlen unter demselben Konto kann trotzdem hineinschreiben, auch aus einem Terminal. Es ist Ordnung, keine Sicherheitsgrenze.

**Verworfen.** Der Verlauf im Projekt: Private Inhalte kämen in die Nähe von Git, und ein Agent könnte seinen eigenen Verlauf ändern. Nur freie Ordner: Jede Session sähe anders aus. Dateien nach dem Löschen behalten: Es sammeln sich Ordner ohne Chat.

**Folgen.** Der Ordnername ist für Menschen nicht lesbar; Minimap zeigt den Titel des Chats. Wer das Projekt auf einem zweiten Rechner öffnet, sieht diese Dateien dort nicht.
---

HINWEISE FÜR DEN SCHNITT
1. Kein neuer Dienst für alles Speichern: Der Verlauf hat mit 375 seinen Port, die Einstellungen haben ihren. Der neue Dienst besitzt nur diese Dateien. Er gehört neben den Session-Dienst, nicht hinein; der Session-Dienst ruft ihn beim Löschen.
2. Vorhandenes erst danach angleichen: Berichte vom Handy, Bilder und Übergaben haben heute eigene Ablagen. Nicht im ersten Schritt umziehen, sondern neue Dateien dorthin und die alten Orte weiter lesen.
3. protected-entries.ts schützt .minimap/chats vor Agenten der Inbox. Für .minimap/sessions braucht es dieselbe Zeile, mit Ausnahme des eigenen Ordners.
4. Hängt an der festen Kennung (sessions/101) und am Session-Dienst (sessions/105).

OFFEN, frage ich den Nutzer, wenn es eingeplant ist (Empfehlung dabei):
- Darf ein Chat im Lesemodus in seinen eigenen Ordner schreiben? Ja, aber nur über die Operation; sonst könnte er keinen Bericht ablegen.
- Was geschieht bei „Ordner vergessen“? Die Dateien bleiben im Projekt liegen, der Nutzer entscheidet dort.
- Wie lange bleiben Dateien? Bis der Chat gelöscht wird, mit Hinweis ab einer Größe.

produkt: Das reicht für zwei Tickets in Paket 20, plus eines für die Messung je Anbieter. UX: Trennlinie, Vorschlag zum Zusammenfassen, Dateiliste am Chat und die Rückfrage beim Löschen brauchen ein Bild.
