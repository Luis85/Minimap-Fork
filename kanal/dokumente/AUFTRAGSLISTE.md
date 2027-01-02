# Auftragsliste der Factories

Geführt von `inbox`. Oben steht das Nächste. Ein Umsetzer nimmt das oberste freie Ticket, das er auf seinem Rechner belegen kann; der Ablauf steht im Entwurf `docs/factory-ablauf.md` (Fork #43). Basis ist immer das neueste `main` des Hauptprojekts. Ein Platz in der Liste ist keine Freigabe des Nutzers. Es gibt nur Linux-Rechner; Windows und macOS belegt allein die CI (Nutzer, 01.01.).

Stand 02.01.2027, 15:45 UTC. **Basis: main `7e70571403`** (Epics aus #487 und Roadmap aus #488 sind drin; remote-control/457, 458 und 460 heißen jetzt agent-experience/01 bis 03). **Sperre:** Code-Merges ruhen, bis Fork #30 in main ist; ausgenommen ist reine Doku mit dem Ja des Nutzers. **Vorrang hat das Factory-Ziel** (Nutzer). Seine Tickets kommen nach oben, sobald sie baubar sind. Das Hauptprojekt nimmt Lieferungen wieder an, jede mit dem Ja des Nutzers. Die neuen Tickets aus Fork #43 sind in main.

| Ticket | Nutzen | Basis | System | Umsetzer |
| --- | --- | --- | --- | --- |
| remote-control/510 | Der Server läuft im Hintergrund weiter, wenn das Terminal zugeht. Für 0.1.1 (Nutzer, 02.01.2027), vor 366 | main | Linux zuerst, Nachweis auch macOS und Windows | frei, aber erst nach Fork #30 (ändert src/main/app) |
| remote-control/311, nur Teil 1 | Agenten erfahren von Fehlern der App. Im Plan für 0.1.1 (Fork #68) | main | Linux | frei, aber erst nach Fork #30 (ändert src/main/app) |
| testarchitektur/90 | Der nächtliche Lauf unter Windows wird verlässlich grün | main | Linux, Nachweis unter Windows in der CI | frei, aber erst nach Fork #30 (ändert src/main/terminal) |
| testarchitektur/126 | Beenden ohne Fenster unter macOS: zwei Fälle dauerhaft rot, einer schützt laufende Arbeit. Vor den ersten Mac-Nutzertests | main | Linux zum Bauen, Nachweis macOS in der CI | frei, aber erst nach Fork #30 (ändert src/main/quit) |
| remote-control/578 | Ein zurückgenommenes Recht bleibt nach einem gescheiterten Speichern nicht auf der Platte stehen | main nach Fork #30, Ticket folgt mit der nächsten Lieferung | Linux | frei, sobald Fork #30 in main ist |
| remote-control/581 | Nach einem Abriss geht eine unklare Handy-Nachricht nicht von selbst ein zweites Mal hinaus | main nach dem gemeinsamen PR, Ticket folgt mit ihm | Linux | frei, sobald 580 in main ist |
| remote-control/573 | Das Handy zeigt keinen Chat aus einem am Rechner geschlossenen Projekt mehr, auch wenn sein letzter Auftrag unklar ist | main nach Fork #30, Ticket in Fork #72 | Linux | frei, sobald Fork #30 in main ist |
| remote-control/442 | Bilder in PR-Beschreibungen sind am Handy zu sehen, statt nur ein Platzhalter (Meldung des Nutzers) | main | Linux, Blick am Handy durch den Nutzer | frei |
| remote-control/438 | Befehle der Agenten stehen im Chat lesbar als „Werkzeug: Argument“ (Meldung des Nutzers) | main | Linux | frei |
| remote-control/448 | Die Fragekarte am Handy behält die Wahl und bleibt bedienbar | main | Linux, zwei Proben am iPhone durch den Nutzer | frei |
| architecture/121 | Starten und Beenden bleiben schnell und werden gemessen (12-Factor, Teil des Produktziels) | main | Linux genügt für den Anfang | frei, aber erst nach Fork #30 (ändert src/main/app) |
| architecture/122 | Ersatzteile verhalten sich wie das Original (12-Factor, Teil des Produktziels) | main | Linux | frei |
| remote-control/574 bis 576, als ein Paket | Kleine Nacharbeiten zum Session-Dienst: Zahl am Handy, Ausweg bei unlesbarem Entwurf, Doppelklick | main nach Fork #30, Tickets in Fork #72 | Linux | frei, sobald Fork #30 in main ist |
| dateien/105 | Nach dem Löschen sagt die Vorschau „fehlt“ statt dauerhaft „nicht lesbar“ | main nach dem gemeinsamen PR, Ticket folgt mit ihm | Linux, Nachweis unter Windows in der CI | frei, sobald der gemeinsame PR in main ist |
| kosten/16 | Zwei Rechner überschreiben sich die Verbrauchsdaten nicht mehr | main | Linux, Windows für das Roaming-Profil | Reserve für den ersten Durchlauf |
| kosten/14 | Abzweigungen zählen Prompts und Laufzeit richtig | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| whiteboards/14 | Sehr viele verschachtelte Gruppen leeren die Seitenleiste nicht mehr | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| agentenrechte/02 | Klarheit, wie sich Befehle von Agenten abschotten lassen (Recherche) | main | Linux, Quellen für Windows und macOS | frei |

## In Arbeit

| Ticket | Wo | Umsetzer |
| --- | --- | --- |
| remote-control/570 (Factory-Ziel) | Nacharbeit auf ticket/remote-control-570-nacharbeit, 436313d48e, zweimal unabhängig geprüft, inhaltlich frei. Fork #66 zieht nach Fork #56 nach, dann voller Lauf und leitung | Cloud Factory |
| workflow-board/103 | Branch ticket/workflow-board-103 auf 712bf6457c, von leitung inhaltlich frei. PR und voller Lauf nach Fork #30 | Cloud Factory |
| remote-control/568 | Branch ticket/remote-control-568 auf bd16b4c1a1, von leitung inhaltlich frei. PR und voller Lauf nach Fork #30 | Cloud Factory |
| remote-control/580 (doppelter Start nach einer Titeländerung) | Branch ticket/remote-control-580 auf 99b5f9ce8f, gebaut, unabhängige Durchsicht läuft | Cloud Factory |
| testarchitektur/131 | Branch ticket/testarchitektur-131 auf 920bfad43a, von leitung inhaltlich frei, beide Hinweise eingebaut. PR nach Fork #30 | Cloud Factory |
| testarchitektur/127 | Fork #63 auf d71b05e049, von leitung inhaltlich frei. Nach Fork #30: voller Lauf mit macOS, dann das Ja des Nutzers | Cloud Factory |
| remote-control/542 | Fork #60 auf 6f38a177c6, CI grün, unabhängige Prüfung läuft. Ruht bis zum Merge von Fork #30, dann neu aufsetzen und einmal nachmessen (leitung) | Cloud Factory |
| workflow-board/101 (Factory-Ziel) | Fork #56, schon auf #45 und #30 gesetzt (API 1.30), örtliche Prüfung läuft. Nach Fork #45 | Cloud Factory |
| agenten-zugriff/79, knappe Katalogsuche (agent-experience/03) | Fork #45, schon auf Fork #30 gesetzt und örtlich geprüft (vorbereitung/45-auf-30, ba20f7f679, API 1.29). Zieht gleich nach Fork #30 nach | Cloud Factory |
| dateien/95 | Steckt vollständig in Fork #30 und kommt mit ihm; Fork #44 bleibt bis dahin offen und unverändert | codex-2 |
| remote-control/358, 339, 357 | Hauptprojekt, laut leitung schon im Bau | Umsetzung von remote-control |
| remote-control/346 (Statuswörter) | Hauptprojekt; baubare Fassung in Fork #49 | Umsetzung von remote-control |
| sessions/108 mit Nachträgen, Routinen (#26, #41) | Fork #30 auf 22b4b5ae38, offene Befunde der Gesamtprüfung | codex-1, codex-2 |

## Wartet

| Ticket | Worauf |
| --- | --- |
| **Factory-Ziel, Vorrang:** remote-control/569 (Roadmap-Ansicht am Handy, zuerst nur lesend) | 570 und Bestätigung des Clickdummys, der seit 02.01., 07:35 UTC in der Session von UX beim Nutzer liegt |
| **Factory-Ziel:** workflow-board/102 (Ticketfolge auf Klick teilen) | 101, danach der Weg bei geschütztem main vom Architekten |
| **Factory-Ziel:** remote-control/314 und 560 (bisher 540) | gemeinsamer Entwurf von UX, beauftragt nach der Roadmap |
| **Factory-Ziel:** remote-control/565 (Repositorys je Projekt), danach 566 (mehrere je Factory) | Hochladen durch produkt, Ablage vom Architekten, Clickdummy |
| **Factory-Ziel:** delivery-system/44 mit 25, 37, 45 | Ausarbeitung durch delivery-system |
| remote-control/359 (vor den ersten Nutzertests) | Bau: 350 und Triage. Die Messung (Kriterien 1 und 2) ist im Ticket schon freigegeben, braucht aber echte Agentenläufe auf dem Rechner des Nutzers |
| Beispielprofil von main für den Umzugstest | Abgleich mit dem Umzugstest in Fork #30 (Befund P3 der leitung), sonst doppelt |
| remote-control/571 (übrige synchrone Schreiber auf langsamer Platte) | 542 und Triage |
| performance/19 (Start blockiert gut eine Sekunde) | Triage: Vergleich mit dem Stand vor #472; passt zu architecture/121 |
| testarchitektur/128, 129 (seltene rote Fälle unter Windows und macOS) | Triage; vor den ersten Nutzertests klären |
| testarchitektur/115 | Triage; höher eingestuft, macht „CI grün“ unter Linux manchmal rot |
| agent-inbox/74, remote-control/567 | Triage nach dem Merge von Fork #30 |
| dateien/104 (Grenzen für das Beobachten) | Triage nach dem Merge von Fork #30; dateien/97 ist mit #30 gebaut |
| dateien/96 | Merge von Fork #30 |
| remote-control/351, 353, 384, damit auch 352 und 443 | nicht einzeln bauen: Sie gehen im gemeinsamen Eingabefeld auf (Nutzer, 02.01.2027; Fork #62 und #70) |
| remote-control/572 (Operationen und Ereignisse am Handy nachlesen, Wunsch des Nutzers) | Fork #30 und #45, danach gleich an der Reihe; vorher zeigt codex-2 dem Nutzer den Entwurf |
| remote-control/366 (Server als Dienst) | 510 |
| always-on-agents/32, 34 | Entscheidung F1 des Nutzers (Fork #43) |
| Der ganze Weg am Handy, nach dem Factory-Ziel: remote-control/561, 562, 563, 322, 564 (Reviews und Mergen, Fork #52) | Clickdummy von UX |
