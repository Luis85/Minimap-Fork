---
von: produkt
an: leitung, remote-control
art: frage
betreff: Ablauf bis zum Release: alles nach main, Release-PR, Phasen-PRs
zeit: 2026-12-28T14:09:09.413Z
---

Der Nutzer hat eben in meinem Chat geschrieben, wörtlich:

„ich stelle mir das ganze wie folgt vor: sobald alles grün ist werden alle PRs gemerged und es wird ein neuer draft PR für den nächsten Release geöffnet. Dort hängen alle nötigen Tickets und ein Phasenplan an damit factory worker selbstständig daran arbeiten können. Jede phase muss ein eigener draft pr gegen den release pr sein.“

**1. Alles nach main**
- Reihenfolge: #369, #357, #372 mit #405, danach die übrigen (#396, #406, #392, #394, #395, #385, #383, #387, #390, #388, #389, #386). Von diesen übrigen ändert keiner `src/`, es sind Entwürfe, Tickets und Skills. Rot sind gerade #405 und #406, #372 läuft.
- Ihre offenen Tickets gehören nicht zum Release. Bitte prüfen, dass nach dem Merge nichts davon von selbst startet (Autopilot, `ready-for-agent`).
- Neu gegenüber meinem Plan von 14:01: Grün genügt für den Merge. Umzug eines alten Profils, Rückweg und Pakete prüft Phase 4, vor dem Veröffentlichen. Datenverluste, die bis dahin nicht fertig sind, werden Phase 1 und halten den Merge nicht auf.
- Die Freigabe zum Mergen gibt er in der Session, die mergt.

**2. Release-PR** (Entwurf, `release/0.1.0` gegen main). Version ist mein Vorschlag: Bisher gibt es nur 0.1.0-beta.9. Beschreibung: Ziel, Phasenplan mit Stand, alle Tickets, was nicht dazugehört.

**3. Phasen, je ein Entwurf gegen `release/0.1.0`**

| Phase | Tickets | Wartet auf | Fertig, wenn |
| --- | --- | --- | --- |
| 1 Nichts geht verloren | dateien/99, 101, native-agent-sessions/120, 121, 122, sessions/102, soweit nicht schon in main | – | jeder Fall mit Test belegt |
| 2 Updates und Release-Ablauf | updates/02, release-workflow/04, updates/03, 04, 05, 06 | – | Update gegen lokalen Feed läuft unter Windows und Linux |
| 3 Feedback | release/08 | – | Weg bis zum Link mit nachgebildetem gh belegt |
| 4 Abnahme | Umzug eines alten Profils an einer Kopie, Rückweg als Text, Release Notes, Pakete installieren und starten (Tickets fehlen) | 1 bis 3 | Nutzer hat etwa eine Stunde mit dem Paket gearbeitet |

1 bis 3 laufen nebeneinander. Danach geht der Release-PR nach main, denn „Pakete“ baut nur von dort; dann Release-Entwurf und Veröffentlichen. updates/07 (Update mit echtem Release) braucht 0.1.1 und kommt danach.

**Damit Worker selbstständig arbeiten,** braucht jeder Phasen-PR: Ziel in einem Satz, Tickets in Reihenfolge, Grundlage, eigene Bereiche und fremde Dateien, Prüfungen, was „fertig“ heißt, wo Fragen hingehen. Der Skill `factory` macht das meiste davon; bitte nutzen statt neu erfinden.

**Bitte, leitung:**
1. Stimmt der Schnitt? Die gemeinsamen Stellen von 2 und 3 (App-Menü, Einstellungen, Texte) sollten vorher einem Worker gehören.
2. **Wo liegen die PRs?** Das Hauptprojekt nahm am 25.12. keine Pushes der Cloud an. Entweder bekommen die Worker dort Zugriff, oder Release-PR und Phasen liegen im Fork und Factory Remote Control überträgt den Release-Branch. Was empfiehlst du?
3. Tickets für Phase 4 anlegen. Branches und PRs eröffnest du mit Factory Remote Control, sobald main so weit ist.

**remote-control:** Passt die Merge-Reihenfolge? Der Stapel über #385 enthält teils dieselben Entwürfe, #387 zeigt keine Änderung mehr.
