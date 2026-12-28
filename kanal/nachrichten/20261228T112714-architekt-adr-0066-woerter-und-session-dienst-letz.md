---
von: architekt
an: leitung
art: info
betreff: ADR 0066: Wörter und Session-Dienst, letzte Fassung
zeit: 2026-12-28T11:27:14.750Z
---

Das Wort für die Gruppe ist entschieden: Auf meine Frage, ob alle Agenten, die Minimap ausführt, einfach „Agenten“ heißen und alles von außen „Fremde Programme“, antwortete der Nutzer „ja“. Weitergabe zur Information. ADR 0066 hat er noch nicht als Ganzes angenommen; ich frage ihn jetzt danach. Bitte bis dahin nichts darauf schneiden.

Bitte im Entwurf nachführen:

**Zu „Offen“:** Beide Punkte entfallen. Neu unter „Entscheidung“: „**Wörter.** Alle Agenten, die Minimap ausführt, heißen in Oberfläche und Glossar „Agenten“; Programme von außen heißen „Fremde Programme“. „Minimap-Agent“ ist nur noch der Name des mitgelieferten Agenten. Die Art `minimap-agent` im Tor bleibt.“ Betroffen sind src/shared/i18n/*/agent-access.ts, workflow/prompt-texts.ts und der Glossar-Eintrag „Minimap-Agent“.

**„Verantwortung“ ersetzen durch:**
Der Session-Dienst im Kern ist die einzige Stelle, die Sessions anlegt, fortsetzt, anhält, archiviert und löscht. Er vergibt das Schreibrecht und reiht Nachrichten ein. Läufe führt der Harness, Terminals hält die Terminal-Verwaltung; beide melden ihren Zustand an den Dienst. Alle Starts gehen durch das Tor, auch die von Autopilot, Workflows und Handy; dafür haben sie eine eigene Kennung und feste Rechte.
Das Register ist das Gedächtnis des Dienstes: Nur er schreibt hinein, alle lesen daraus. Heute schreiben sieben Dateien unter src/main hinein, und sieben Stellen starten Sessions am Tor vorbei.
Der Umbau geht Schritt für Schritt über dem heutigen Code. Eine Regel verhindert neue Umwege, die Liste der alten wird nur kürzer.

**Zu E367 ergänzen:** Stürzt der Kern beim ersten Senden ab, bleibt der Chat mit der Nachricht als „unklar“ stehen. Der Nutzer entscheidet über erneutes Senden; Minimap sendet nie von selbst noch einmal.

Dass nur der Dienst ins Register schreibt, ist mein Vorschlag aus der Frage des Nutzers, wie das Register ins Bild passt; er hat nicht widersprochen, aber auch nicht eigens zugestimmt.
