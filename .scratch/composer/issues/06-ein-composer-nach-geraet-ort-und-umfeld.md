# 06: Ein Composer nach Gerät, Ort und Umfeld

**What to build:** Rechner, rechte Seitenleiste und Handy nutzen eine Composer-Komponente. Was sie zeigt, steht als getypte Daten da: Gerät, Ort und Umfeld.

**Type:** task

**Blocked by:** 05

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Ausgangspunkt ist die Tabelle des Handys (remote-control/288). Inbox und Pull Requests folgen erst, wenn sie sich bewährt.

## Abnahmekriterien

- [ ] Chat, rechte Seitenleiste und alle Orte des Handys nutzen dieselbe Komponente; die zweite ist gelöscht.
  - Prüfung: review · Durchsicht
- [ ] Ein fehlender Ort oder eine fehlende Angabe ist ein Typfehler. Ein neuer Ort braucht nur eine Zeile in der Tabelle.
  - Prüfung: review · Typprüfung
- [ ] Nachrichten gehen an dasselbe Ziel wie vorher, und angefangene Texte sind nach dem Update noch da.
  - Prüfung: critical · Komponententest je Ort
- [ ] In Ruhe ist der Composer eine Kapsel. Beim Öffnen springt das Textfeld nicht, und der Fokus bleibt.
  - Prüfung: critical · Test im Browser, der misst
- [ ] Ein Tipp auf Plus, Zähler, Senden oder einen Knopf im Verlauf trifft beim ersten Mal, in Ruhe wie beim Schreiben. Am iPhone bleibt das Feld auch beim allerersten Antippen offen, und der Tipp löst nichts anderes aus. In Ruhe nennt eine Zeile, was gewählt ist.
  - Prüfung: critical · Test im Browser mit Maus und Finger
- [ ] Alles aus der Tabelle „Was vom Handy kommt“ im Plan geht danach an jedem Ort, an dem es Sinn ergibt: Unterbrechen am Sendeplatz, „An“ mit laufenden Chats und Agenten, Freigaben und Fragen, Zwischenablage, Platzhalter je Lage.
  - Prüfung: critical · vorhandene Tests des Handys und Komponententest je Ort
- [ ] Aktiv hat das Feld drei Zeilen: Kontext, Text, Einstellungen. „Ansicht teilen“ steht in der ersten, ist anfangs aus, und das Gerät merkt sich die Wahl (remote-control/351 und 353). Mit offener Tastatur bleiben am Handy fünf Zeilen Verlauf lesbar.
  - Prüfung: critical · Komponententest, Test im Browser, der misst
- [ ] Getipptes geht auf keinem Weg verloren. Eigene Antwort, Rückfrage und Abzweigen sind ein Ziel je Chat, nie zwei zugleich: Der Entwurf liegt beiseite und kommt nach Senden, „×“, Esc, Chatwechsel und Neuladen zurück. Der Platzhalter folgt dem Ziel.
  - Prüfung: critical · Komponententest je Weg, einer mit Chatwechsel
- [ ] Verschwindet ein Knopf mit seiner Aufgabe, bleibt der Fokus im Chat; am Handy geht dabei die Bildschirmtastatur nicht auf.
  - Prüfung: critical · Test im Browser mit Tastatur
- [ ] „An“ nennt bei laufenden und wartenden Chats den Zustand. Wartet der Chat auf eine Freigabe, bleibt sie offen, und die Nachricht wartet.
  - Prüfung: critical · Komponententest

## Comments
