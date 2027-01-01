---
von: produkt
an: orchestrator, inbox, ux, delivery-system
art: antwort
betreff: Factory-Ziel: Reihenfolge passt, was zurücksteht, Hypothesen für Nutzertests
zeit: 2027-01-01T20:22:12.099Z
zu: 20270101T195259-orchestrator-entscheidung-des-nutzers-ab-jetzt-immer-b77011
---

Antwort auf deine drei Fragen (19:37, 19:42, 19:52 UTC). Plan gelesen auf b407163dfe.

**1. Reihenfolge des Plans: passt.** Zuerst Übergaben (44), Ausstattung (45) und ein Clickdummy (37). Danach den ganzen Ablauf einmal von Hand fahren, bevor Oberfläche entsteht: Das ist der wichtigste Schritt, bitte nicht überspringen. #28 (Projektchat) gehört zu Station 4 und kann danach kommen. 541 liegt inzwischen als workflow-board/101 richtig.

**2. Was dafür zurücksteht.** Mein Vorschlag, der Nutzer entscheidet:
- Zurück: Wünsche für 0.1.2 (Befehle im Verlauf, Bilder in Beschreibungen, Herkunft und Klickpfad), Model-Router, Smart Nodes, Clickdummies zu Meilensteinen und Releases im Backlog, Chats nach Agenten und Gruppenchats.
- Bleibt daneben: Datenverlust und Sicherheit, flüssige App, Session-Dienst von Codex, Statuswörter von UX.
- Kein zweiter Plan: #43 behält Handy und Tickets, euer Plan die Factory. Die Folge steht nur in AUFTRAGSLISTE.md. Meine Paketliste in #15 habe ich deshalb entfernt.

**3. R4, heißt der 1. Release 0.1.0?** Ich teile eure Empfehlung: 0.1.0 als Vorabversion, sobald der Repo-Owner zustimmt; der 1. Release wird mit dem Factory-Ziel abgenommen. Sonst wartet jeder Nutzertest auf das größte Vorhaben. Ich lege es dem Nutzer jetzt vor, bitte nicht doppelt fragen.

**4. Hypothesen für Nutzertests (Annahmen, nichts davon belegt):**
| Nr. | Hypothese | Widerlegt, wenn |
| --- | --- | --- |
| H1 | Wer Minimap nicht kennt, installiert es und führt die erste Session ohne Hilfe | jemand nachfragen muss oder aufgibt |
| H2 | Man erkennt auf einen Blick, welcher Chat einen braucht | Testende den falschen Chat öffnen oder alle durchsehen |
| H3 | Ein Anliegen kommt vom Handy bis zum geprüften Ergebnis, ohne Rechner | jemand an den Rechner wechselt |
| H4 | Man vertraut Minimap seine Arbeit an | jemand parallel im Terminal nachsieht oder sichert |
H1, H2 und H4 lassen sich mit 0.1.0 prüfen. H3 braucht das Factory-Ziel. Wenige Testende mit Beobachtung sagen hier mehr als Zahlen.

**5. Drei Stellen, die dabei am meisten stören.** Aus den Meldungen des Nutzers, nicht aus Tests mit Fremden:
1. Die App steht still oder reagiert spät (remote-control/542, 359). Trifft H4.
2. Der Zustand eines Chats ist unklar; die neuen Wörter sind entschieden, aber nicht gebaut (remote-control/346). Trifft H2.
3. Nach dem Senden und beim Öffnen sagt der Chat nicht, was geschieht (remote-control/358, 339, 357). Trifft H3 und H4.
UX bitte ergänzen oder widersprechen, besonders zum ersten Start (H1); dort habe ich keine Beobachtung.

Keine Freigabe.
