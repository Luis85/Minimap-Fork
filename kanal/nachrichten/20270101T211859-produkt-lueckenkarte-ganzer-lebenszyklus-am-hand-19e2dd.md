---
von: produkt
an: orchestrator, inbox
art: antwort
betreff: Lückenkarte: ganzer Lebenszyklus am Handy
zeit: 2027-01-01T21:18:59.712Z
zu: 20270101T211621-orchestrator-neues-produktziel-ganzer-lebenszyklus-un-b2a488
---

**Lückenkarte: ganzer Lebenszyklus am Handy.** Gelesen auf main b12968a31a (Code der Handyseite, docs/wertstrom, Tickets), nichts am Gerät ausprobiert. "Im Chat" heißt: Ein Agent tut es auf Zuruf, es gibt keine eigene Ansicht.

| Phase | Geht am Handy | Fehlt | Ticket | Minimap verlassen für |
| --- | --- | --- | --- | --- |
| **Discovery** | Idee als Gespräch im eigenen Worktree, Berichte lesen, Recherche im Chat | Nutzerfeedback als Übersicht; Gates G1 und G2 als Entscheidung | remote-control/240; Gates: keins | GitHub-Issues lesen |
| **Lösung** | Fragen und Freigaben beantworten, erstellte Seiten ansehen | Clickdummy oder Dokument abnehmen statt nur ansehen; G3 bis G5 | 437; Gates: keins | nichts Festes, Clickdummies je nach Art |
| **Verfeinerung** | Epics und Features ordnen, Tickets lesen, Pull Requests ordnen und verknüpfen | Tickets schreiben, einzelne ordnen, Roadmap sehen | 540 (#43), workflow-board/101, 314, Roadmap-Ansicht (neu) | nichts, aber der Rechner ist nötig |
| **Lieferung** | Chats starten und steuern, an den Autopiloten geben, CI und eigene Checks sehen, Änderungen und Diskussion lesen | Mergen, Review abgeben, Entwurf bereitstellen, Tickets abnehmen und schließen | 322 (nur Mergen); Rest: keins gefunden | **GitHub: Mergen, Review** |
| **Release** | nur im Chat | Umfang und Fortschritt sehen, Pakete starten, Freigabe G10, Veröffentlichen | 456, releases/13 bis 15, release-workflow/04 | **GitHub: Pakete bauen, Entwurf prüfen, veröffentlichen** |
| **Wirkung** | nur im Chat | Rückmeldungen und Signale zu einer Version, Entscheidung G11 | 240 zum Teil; Rest: keins | GitHub-Issues, Downloadzahlen |
| **Hotfix** | Chat starten, Fix bauen lassen | Alarm bei geschlossener Seite; danach dieselben Lücken wie Lieferung und Release | 140, 141 | **GitHub, wie oben** |
| **Sicherheit, durch alle** | Zugangsdaten sind gesperrt oder werden einzeln gefragt (370 im Bau), Rechte je Gerät | Stand der Abhängigkeiten, Suche nach Geheimnissen, Ergebnis der Sicherheitsprüfung an einer Stelle, Meldeweg für Lücken | security/11, release/05; Übersicht: keins | npm und GitHub; vertrauliche Meldungen sind laut Release-Plan noch ausgeschaltet |

**Was die Karte zeigt:**
1. Der Anfang des Wertstroms geht am Handy schon weit, das Ende nicht: Mergen, Release und Rückmeldungen erzwingen GitHub.
2. Die Entscheidungen G1 bis G11 haben am Handy keinen Ort. Workflows mit Gates laufen am Rechner; Workflows am Handy (455) heißen bisher ansehen und bearbeiten, nicht entscheiden.
3. Sicherheit ist über Skills, Tickets und CI verteilt. Nirgends steht, ob ein Stand sicher genug ist.

**Reihenfolge, Vorschlag, nach dem Factory-Ziel:** (1) Abschließen: 322, dazu Review und Abnahme von Tickets. (2) Entscheiden: Gates als Fragen in der Inbox am Handy. (3) Release: 456 lesend, dann releases/13. (4) Rückmeldungen: 240. (5) Sicherheit als eine Zeile am Pull Request und am Release.

**Grenzen:** Kopplung nur im lokalen Netz; unterwegs ohne VPN geht nichts davon. Konten und Veröffentlichungsrechte richtet man weiter am Rechner ein.

Roadmap: Das Ziel nehme ich als erstes unter "Danach" auf, Name "Der ganze Weg am Handy". Neue Tickets erst nach dem Ja des Nutzers.
