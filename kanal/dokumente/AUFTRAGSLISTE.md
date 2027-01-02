# Auftragsliste der Factories

Geführt von `inbox`. Oben steht das Nächste. Ein Umsetzer nimmt das oberste freie Ticket, das er auf seinem Rechner belegen kann; der Ablauf steht im Entwurf `docs/factory-ablauf.md` (Fork #43). Basis ist immer das neueste `main` des Hauptprojekts. Ein Platz in der Liste ist keine Freigabe des Nutzers. Es gibt nur Linux-Rechner; Windows und macOS belegt allein die CI (Nutzer, 01.01.).

Stand 02.01.2027, 11:05 UTC. **Basis: main `a62ceef65c`** (Epics aus #487 und Roadmap aus #488 sind drin; remote-control/457, 458 und 460 heißen jetzt agent-experience/01 bis 03). **Sperre:** Code-Merges ruhen, bis Fork #30 in main ist; ausgenommen sind Fork #67 und #68 mit dem Ja des Nutzers. **Vorrang hat das Factory-Ziel** (Nutzer). Seine Tickets kommen nach oben, sobald sie baubar sind. Das Hauptprojekt nimmt Lieferungen wieder an, jede mit dem Ja des Nutzers. Neue Tickets ohne Fork-Nummer stehen in Fork #43.

| Ticket | Nutzen | Basis | System | Umsetzer |
| --- | --- | --- | --- | --- |
| remote-control/510 | Der Server läuft im Hintergrund weiter, wenn das Terminal zugeht. Für 0.1.1 (Nutzer, 02.01.2027), vor 366 | main | Linux zuerst, Nachweis auch macOS und Windows | frei, aber erst nach Fork #30 (ändert src/main/app) |
| remote-control/311, nur Teil 1 | Agenten erfahren von Fehlern der App. Im Plan für 0.1.1 (Fork #68) | main | Linux | frei, aber erst nach Fork #30 (ändert src/main/app) |
| testarchitektur/90 | Der nächtliche Lauf unter Windows wird verlässlich grün | main | Linux, Nachweis unter Windows in der CI | frei, aber erst nach Fork #30 (ändert src/main/terminal) |
| testarchitektur/126 | Beenden ohne Fenster unter macOS: zwei Fälle dauerhaft rot, einer schützt laufende Arbeit. Vor den ersten Mac-Nutzertests | main, Ticket in Fork #43 | Linux zum Bauen, Nachweis macOS in der CI | frei, aber erst nach Fork #30 (ändert src/main/quit) |
| workflow-board/103 | Nach „Rückgängig“ zeigt die Karte sofort die richtigen Sessions | main, Ticket in Fork #43 | Linux | frei |
| remote-control/442 | Bilder in PR-Beschreibungen sind am Handy zu sehen, statt nur ein Platzhalter (Meldung des Nutzers) | main | Linux, Blick am Handy durch den Nutzer | frei |
| remote-control/438 | Befehle der Agenten stehen im Chat lesbar als „Werkzeug: Argument“ (Meldung des Nutzers) | main | Linux | frei |
| remote-control/448 | Die Fragekarte am Handy behält die Wahl und bleibt bedienbar | main | Linux, zwei Proben am iPhone durch den Nutzer | frei |
| architecture/121 | Starten und Beenden bleiben schnell und werden gemessen (12-Factor, Teil des Produktziels) | main | Linux genügt für den Anfang | frei, aber erst nach Fork #30 (ändert src/main/app) |
| testarchitektur/131 | Mittelgroße Entwürfe werden nicht mehr rot, nur weil ihr einziger Testteil 20 Minuten überschreitet | main nach Fork #67 (gleiche Dateien), Ticket in Fork #43 | Linux | frei, sobald Fork #67 in main ist |
| architecture/122 | Ersatzteile verhalten sich wie das Original (12-Factor, Teil des Produktziels) | main | Linux | frei |
| kosten/16 | Zwei Rechner überschreiben sich die Verbrauchsdaten nicht mehr | main | Linux, Windows für das Roaming-Profil | Reserve für den ersten Durchlauf |
| kosten/14 | Abzweigungen zählen Prompts und Laufzeit richtig | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| whiteboards/14 | Sehr viele verschachtelte Gruppen leeren die Seitenleiste nicht mehr | main | Linux | vorgemerkt für den ersten Durchlauf mit zwei Factories |
| agentenrechte/02 | Klarheit, wie sich Befehle von Agenten abschotten lassen (Recherche) | main | Linux, Quellen für Windows und macOS | frei |

## In Arbeit

| Ticket | Wo | Umsetzer |
| --- | --- | --- |
| remote-control/570 (Factory-Ziel) | Fork #66, Entwurf; Bericht, unabhängige Durchsicht und voller Lauf fehlen. Fork #15 ist in main, neues main noch hineinholen | Cloud Factory |
| remote-control/568 | Branch ticket/remote-control-568, seit 02.01., 10:36 UTC | Cloud Factory |
| testarchitektur/127 | Fork #63 auf 7c020b80e9, unabhängige Durchsicht läuft; Messung unter macOS unvollständig, voller Lauf fehlt | Cloud Factory |
| remote-control/542 | Fork #60 auf 6f38a177c6, CI grün, unabhängige Prüfung läuft. Ruht bis zum Merge von Fork #30, dann neu aufsetzen und einmal nachmessen (leitung) | Cloud Factory |
| workflow-board/101 (Factory-Ziel) | Fork #56 auf 4e3cfe3b82, von leitung frei, ADR 0074 bestätigt. Wartet auf Fork #30 und danach Fork #45 in main, dann neuer Kopf, voller Lauf und das Ja des Nutzers | Cloud Factory |
| agenten-zugriff/79, knappe Katalogsuche (agent-experience/03) | Fork #45 auf 4058a3ce77, im Hauptprojekt #489 ganz grün; Tickets auf docs/tickets-zu-489. Wartet auf Fork #30, dann neu abgleichen | Cloud Factory |
| testarchitektur/132: Unit-Tests der CI in sechs Teilen | Fork #67 auf fb81eca4cd, voller Lauf 53283623076 läuft; danach leitung und das Ja des Nutzers | Cloud Factory |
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
| dateien/97 | dateien/96; drei neue Kriterien sind eingetragen |
| dateien/96 | Merge von Fork #30 |
| remote-control/351, 353, 384 (Plan 0.1.1) | noch nicht beginnen: Sie überschneiden sich mit dem neuen Composer (composer/05), der Nutzer entscheidet am Entwurf |
| remote-control/366 (Server als Dienst) | 510 |
| always-on-agents/32, 34 | Entscheidung F1 des Nutzers (Fork #43) |
| Der ganze Weg am Handy, nach dem Factory-Ziel: remote-control/561, 562, 563, 322, 564 (Reviews und Mergen, Fork #52) | Clickdummy von UX |
