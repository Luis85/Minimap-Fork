# Der Server ist die Engine, alles andere ist Client

30. Dezember 2026 · Angenommen vom Nutzer im Gespräch. Plan: [Server als Engine](../../.scratch/remote-control/specs/server-als-engine.md). Ändert [ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md) und [ADR 0059](0059-kern-ohne-fenster-mit-lokaler-tuer.md) in den unten genannten Punkten.

**Ausgangslage.** Der Kern läuft im Hauptprozess der App. Ohne Fenster gibt es ihn nur im Vordergrund eines Terminals (`minimap serve`); schließt es, endet er. Der Nutzer will den Server als eigenständigen Mittelpunkt: App, Terminal, Handy und Agenten verbinden sich mit ihm, und er läuft auch im Hintergrund.

**Entscheidung.**

- **Der Server ist der Kern.** Er hält Sessions, Shells und Zustand. Fenster, CLI, Terminals, Geräte und Agenten sind Clients. Je Profil läuft weiter genau einer.
- **Drei Wege starten ihn:** die App, `minimap serve` mit Menü und `minimap serve --background`. Kein anderer Befehl startet ihn, auch kein Agent.
- **Wer ihn startet, beendet ihn.** Startete ihn die App, endet er mit ihrem „Beenden“, mit Warnung bei laufender Arbeit. Ausnahme: Ist Remote Control eingeschaltet, läuft er ohne Fenster und Tray weiter, bis es ausgeschaltet ist oder ihn jemand beendet. Startete ihn die CLI, läuft er bis `minimap stop`; im Vordergrund auch bis Strg+C oder bis das Terminal schließt.
- **Das Menü öffnet sich an jedem interaktiven Terminal** (`minimap console`) und darf dort Geräte koppeln und Rechte vergeben, nie aus der Session eines Agenten.
- **Zwei Schritte.** Zuerst bleiben Server und App ein Programm, und das Fenster öffnet sich im Prozess des Servers. Später läuft der Server ohne Electron und die App als eigener Prozess. Die Befehle sind in beiden Schritten dieselben.

**Was sich ändert.**

| Bisher | Jetzt |
| --- | --- |
| ADR 0024: kein eigener Kern-Prozess, kein Daemon | Ein Hintergrundmodus auf ausdrücklichen Start. Der eigene Prozess ist das Ziel des zweiten Schritts. |
| ADR 0059: `minimap serve` nur im Vordergrund (E17, E256) | Dazu `--background`. Ohne die Angabe bleibt es beim Vordergrund. |
| ADR 0059: Rückfragen nur über die Leitung zum startenden Terminal | Dazu `minimap console` über die lokale Tür. |

**Warum.** Ein Mittelpunkt macht jede Oberfläche gleichwertig und gibt gemeinsamen Terminals einen Halter, der kein Fenster braucht. Der Weg in zwei Schritten bringt die Bedienung früh: Am Fenster hängen über 600 Aufrufe direkt am Hauptprozess, ein sofortiger Umzug hielte alles andere auf.

**Verworfen.**

- **Gleich zwei Prozesse:** der große Umbau vor dem ersten Nutzen.
- **Ein Halter je Terminal neben dem Server:** zweiter Besitzer von Prozessen, dazu ein Eintrag im Terminalprofil des Nutzers.
- **Jeder Befehl startet den Server bei Bedarf:** Ein Agent oder Skript startete ihn dann nebenbei.

**Folgen.**

- Bis zum zweiten Schritt reißt ein Absturz des Servers das Fenster mit.
- Startet der Server ohne Anzeige, etwa über SSH, kann er unter Linux bis dahin kein Fenster öffnen. Die App nennt dann den Grund.
- An der lokalen Tür ist ein Mensch nicht sicher von einem Programm im selben Benutzerkonto zu unterscheiden. Das interaktive Terminal und die Prüfung auf eine Agenten-Session halten einen irrenden Agenten auf, kein gezieltes Programm. Darum steht jede Kopplung und jedes neue Recht im Journal und erscheint in offenen Fenstern.
