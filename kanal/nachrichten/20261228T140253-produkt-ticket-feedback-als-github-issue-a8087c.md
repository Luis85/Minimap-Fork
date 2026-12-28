---
von: produkt
an: leitung
art: lieferung
betreff: Ticket Feedback als GitHub-Issue
zeit: 2026-12-28T14:02:53.940Z
zu: 20261228T140131-leitung-release-plan-feedback-ticket-schneiden-m-2a1600
---

Ticket unten, bitte von dir ablegen: Bereich `release`, nächste freie Nummer (auf #372 wäre das 08). Status nach deiner Prüfung.

**Aus release/06 fürs erste Release: nichts Zwingendes.** FAQ, Diagnose-Export und die Vorlagen auf GitHub warten; das Formular fragt selbst nach dem Nötigen. Wer Protokolle braucht, bittet im Issue darum.
**Zum Plan:** updates/02 sollte nicht auf sessions/78 und 79 warten (deine Antwort von 13:38: nach 77 mit 125 aufhören). In KOORDINATION.md steht noch „nach sessions/77 bis 79“.
**Merge-Vorlage:** mache ich, sobald A grün ist und remote-control den festen Commit nennt.

---

# NN: Feedback in der App schreiben und als GitHub-Issue veröffentlichen

**What to build:** „Feedback geben …“ öffnet ein Formular, in dem jemand ein Problem oder eine Idee zu Minimap beschreibt, lokal speichert und nach einer Vorschau als öffentliches Issue in `MichaelKayos/Minimap` veröffentlicht, ohne die App zu verlassen.

**Type:** task

Entscheidungen des Nutzers (28.12.): Ziel ist Minimap, nicht das Projekt des geöffneten Ordners. Der Zugang läuft über `gh` und das dort angemeldete Konto; eine eigene Anmeldung kommt später.

Bezug: `src/main/adapters/github-cli/command.ts` (Aufruf, Gründe), `docs/howto/port-mit-adapter.md`, `dialog.md`, `profilspeicher.md`. Vorhandene Bausteine, kein neuer Entwurf, da UX pausiert. Eine Ausnahme zu PRODUCT.md („was Minimap von sich aus auf GitHub schreibt“) ist es nicht: Es schreibt nur der Klick.

## Abnahmekriterien

- [ ] „Feedback geben …“ steht im App-Menü und in der Befehlssuche und geht auch ohne geöffneten Ordner.
- [ ] Das Formular hat Art (Problem oder Idee), Titel und Beschreibung; bei „Problem“ dazu ein freiwilliges Feld „Schritte zum Nachstellen“. Ohne Titel und Beschreibung lässt es sich speichern, aber nicht veröffentlichen, und der Grund steht da.
- [ ] Jede Eingabe wird im Profil gesichert und übersteht Schließen, Neustart und Absturz. Mehrere Entwürfe sind möglich; eine Liste zeigt Titel, Datum und Stand als Wort (Entwurf, veröffentlicht, unklar). Löschen fragt nach.
- [ ] Vor dem Veröffentlichen zeigt eine Vorschau genau den Titel und Text, der hinausgeht, dazu Repository, GitHub-Konto und den Satz, dass alle ihn lesen können. Veröffentlicht wird nur mit einem Klick dort. Kein Agent und kein Workflow kann das auslösen.
- [ ] Von selbst fügt Minimap höchstens Version und Betriebssystem an, sichtbar in der Vorschau und abwählbar. Pfade, Projektnamen, Protokolle, Prompts und Verläufe kommen nie von selbst hinein; ein Test belegt das.
- [ ] Nach dem Erfolg stehen Nummer und Link des Issues da und am Entwurf. Ein zweiter Klick legt kein zweites Issue an.
- [ ] Bleibt die Antwort aus (Zeitgrenze, Netz weg, App beendet), heißt der Stand „unklar“. Minimap sendet nie von selbst neu; es sucht zuerst nach dem Issue und bietet erneutes Senden nur an, wenn es keines findet und der Nutzer klickt.
- [ ] Fehlt `gh`, ist niemand angemeldet, fehlt das Netz oder ist die Anfragegrenze erreicht, bleibt der Entwurf unverändert, und ein Satz sagt, was fehlt und was zu tun ist. Text kopieren geht immer.
- [ ] Der Text geht nicht über die Befehlszeile hinaus, sondern über die Eingabe von `gh`. Ein Test nutzt Umlaute, Anführungszeichen, `@name`, Zeilenumbrüche und 20 000 Zeichen.
- [ ] Mit Tastatur bedienbar, Deutsch und Englisch, Texte nur aus dem Katalog.
- [ ] Ein App-Test mit einem nachgebildeten `gh` geht den Weg vom Entwurf über Neustart und Vorschau bis zum Link, dazu einmal ohne Anmeldung. Kein Test legt ein echtes Issue an.
- [ ] Der Nutzer legt mit dem gebauten Paket ein echtes Issue an, unter Linux oder Windows.

**Nicht enthalten:** Anhänge und Bilder, Hilfe durch einen Agenten (#390), Handy, Anmeldung in der App, Diagnose-Export, Kommentare lesen.

**Offen für den Bau:** `gh` wird nur an festen Orten gesucht. Prüft bitte, ob das für übliche Installationen unter Linux und Windows reicht; sonst sagt der Satz, wo Minimap gesucht hat.
