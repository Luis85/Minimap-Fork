# Auftragsliste der Factories

Geführt von `inbox`. Oben steht das Nächste. Ein Umsetzer nimmt das oberste freie Ticket, das er auf seinem Rechner belegen kann; der Ablauf steht im Entwurf `docs/factory-ablauf.md` (Fork #43). Basis ist immer das neueste `main` des Hauptprojekts. Ein Platz in der Liste ist keine Freigabe des Nutzers. Es gibt nur Linux-Rechner; Windows und macOS belegt allein die CI (Nutzer, 01.01.).

Stand 01.01.2027, 21:40 UTC. **Vorrang hat das Factory-Ziel** (Nutzer), bis #428 frei ist. Seine Tickets kommen nach oben, sobald sie baubar sind; das erste ist workflow-board/101. Das Hauptprojekt nimmt Lieferungen nach dem Merge von MichaelKayos/Minimap#472 wieder an; bauen geht vorher.

| Ticket | Nutzen | Basis | System | Umsetzer |
| --- | --- | --- | --- | --- |
| workflow-board/101 | Einzelne Tickets haben eine feste Folge, der Autopilot nimmt immer das oberste. **Factory-Ziel** | main, Ticketfassung auf docs/factory-ablauf (Fork #43) | Linux | frei, Anschluss in src/main/autopilot/ vorher mit codex-1 (Fork #40) |
| remote-control/542 | Die App stockt beim Start vieler Sessions nicht. Vom Nutzer vor die ersten Nutzertests gezogen | main | Linux genügt für Messung und Ursache | frei |
| remote-control/510 | Der Server läuft im Hintergrund weiter, wenn das Terminal zugeht. Für 0.1.0 | main nach #472 | Linux zuerst, Nachweis auch macOS und Windows | frei, src/main/app/ mit codex-1 absprechen |
| remote-control/311, nur Teil 1 | Agenten erfahren von Fehlern der App. Für 0.1.0 | main nach #472 | Linux | frei |
| testarchitektur/90 | Der nächtliche Lauf unter Windows wird verlässlich grün | main | Linux, Nachweis unter Windows in der CI | frei |
| architecture/121 | Starten und Beenden bleiben schnell und werden gemessen (12-Factor, Teil des Produktziels) | main | Linux genügt für den Anfang | frei, vorher Absprache zu src/main/app/ |
| architecture/122 | Ersatzteile verhalten sich wie das Original (12-Factor, Teil des Produktziels) | main | Linux | frei |
| kosten/16 | Zwei Rechner überschreiben sich die Verbrauchsdaten nicht mehr | main | Linux, Windows für das Roaming-Profil | Reserve für den ersten Durchlauf |
| kosten/14 | Abzweigungen zählen Prompts und Laufzeit richtig | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| whiteboards/14 | Sehr viele verschachtelte Gruppen leeren die Seitenleiste nicht mehr | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| agentenrechte/02 | Klarheit, wie sich Befehle von Agenten abschotten lassen (Recherche) | main | Linux, Quellen für Windows und macOS | frei |

## In Arbeit

| Ticket | Wo | Umsetzer |
| --- | --- | --- |
| agenten-zugriff/79, knappe Katalogsuche (remote-control/460) | Fork #45 auf 47b26b5260, gebaut, unabhängig geprüft, Befunde behoben; CI läuft, main nach #472 fehlt | Cloud Factory |
| dateien/95 | Fork #44, gebaut und von leitung geprüft (frei); main nach #472 und CI fehlen | umsetzung |
| remote-control/358, 339, 357 | Hauptprojekt, laut leitung schon im Bau | Umsetzung von remote-control |
| remote-control/346 (Statuswörter) | Hauptprojekt; baubare Fassung in Fork #49 | Umsetzung von remote-control |
| sessions/108, Nachträge 1 und 2 | Fork #46 und #48, zur Gegenprüfung | codex-1 |

## Wartet

| Ticket | Worauf |
| --- | --- |
| **Factory-Ziel, Vorrang:** Roadmap-Ansicht am Handy, zuerst nur lesend, mit dem Teil des Umschalters aus remote-control/451 | Clickdummy von UX (beauftragt) und Bestätigung des Nutzers; Ticket lege ich nach #472 an |
| **Factory-Ziel:** workflow-board/102 (Ticketfolge auf Klick teilen) | 101, danach der Weg bei geschütztem main vom Architekten |
| **Factory-Ziel:** remote-control/314 und 560 (bisher 540) | gemeinsamer Entwurf von UX, beauftragt nach der Roadmap |
| **Factory-Ziel:** remote-control/565 (Repositorys je Projekt), danach 566 (mehrere je Factory) | Hochladen durch produkt, Ablage vom Architekten, Clickdummy |
| **Factory-Ziel:** delivery-system/44 mit 25, 37, 45 | Ausarbeitung durch delivery-system |
| remote-control/359 (vor den ersten Nutzertests) | Bau: 350 und Triage. Die Messung (Kriterien 1 und 2) ist im Ticket schon freigegeben, braucht aber echte Agentenläufe auf dem Rechner des Nutzers |
| Drei kleine Befunde aus der Prüfung von #472 (Rückgängig ohne Verknüpfungen, unlesbare Belegdatei, Beispielprofil von main) | Merge von #472, danach lege ich die Tickets an |
| Neuer Befund, Bereich performance: Beim Start der App steht der Hauptprozess einmal gut eine Sekunde (1.119 und 1.143 ms in zwei von drei Starts, Kopie eines Profils mit 33 Chatdateien, #472 auf c2cecd9669; dabei liefen chats.load, store.session-register.write, store.environments.read) | Merge von #472, dann lege ich das Ticket an; erstes Kriterium ist der Vergleich mit dem Stand davor |
| Zwei rote Prüfungen: „Session vom Handy starten“ unter Windows (Konsolenzeile über eine gekappte Verbindung, Lauf 53196760135, Versuch 2, Job 164755321422; zehnfache Gegenprobe vor den Windows-Nutzertests Pflicht) und der Rauchtest im Browser unter macOS (acht Fälle, seit 31.12. auch auf main rot) | Merge von #472, dann lege ich die Tickets an |
| dateien/97 | dateien/96, dazu drei neue Kriterien aus der Prüfung von #44 (Abo endet mit Signal oder Recht, Obergrenze für Wächter, Pfad zuerst prüfen), die ich nach #472 eintrage |
| dateien/96 | Merge von Fork #44 |
| remote-control/366 (Server als Dienst) | 510 |
| always-on-agents/32, 34 | Entscheidung F1 des Nutzers (Fork #43) |
| Der ganze Weg am Handy, nach dem Factory-Ziel: remote-control/561, 562, 563, 322, 564 (Reviews und Mergen, Fork #52) | Clickdummy von UX |
