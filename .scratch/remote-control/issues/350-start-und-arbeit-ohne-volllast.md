# 350: Nach dem Start und während der Arbeit liest die App das Board zu oft

**What to build:** Die App antwortet auch in den ersten Minuten nach dem Start und während Chats arbeiten sofort.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 313 (Hauptprozess ausgelastet), 348 (Ladezeichen)

## Was passiert

Der Nutzer, 28.12.2026: „das hochfahren/laden einer session dauert auch auf dem pc sehr lange, die app sieht dann wie eingefroren aus“.

## Ursache

**Belegt** (App auf `ec751cc6e2`, rund 30 Worktrees, nur gelesen):

- Laut Projektleitung liegt der Hauptthread in den ersten zwei Minuten nach dem Start bei 87 bis 96 Prozent.
- Danach wird es ruhig: ab Minute 4,5 vier Minuten lang im Mittel 3 bis 6 Prozent. Die Spitze aus 313 zu jeder vollen Minute gibt es nicht mehr.
- Ab Minute 9 schwankte es wieder zwischen 1 und 97 Prozent, im Mittel je Minute zwischen 19 und 55. In fünf weiteren Minuten waren dabei fast nur Dateien unter `.scratch` offen, gut zwei Drittel davon in Worktrees.
- `native-sessions.json` (45 MB) zu lesen und zu zerlegen dauert zusammen 0,3 Sekunden. Die Prüfung mit Valibot ist nicht gemessen.

**Vermutet, aus dem Code:**

- Beim Start meldet sich je Worktree ein Wächter bereit, und jede Meldung lässt das Board neu lesen. Bis alle bereit sind, zählen dabei auch die übrigen Worktrees als unbekannt.
- Leser mit eigenem Blick auf die Dateien halten je einen eigenen Stand: Jeder liest einmal alles.
- Autopilot und Kosten lesen jedes Mal frisch (`boardOf` in `autopilot-parts.ts` und `cost-requests-parts.ts`).

Prüfweg: ein CPU-Profil an einer eigenen Instanz mit einer Kopie des Profils, Remote Control aus, danach löschen; dazu ein Zähler, wer wie oft liest.

## Abnahmekriterien

- [x] Ein CPU-Profil der ersten drei Minuten nennt die größten Verursacher mit Anteil.
  - Prüfung: critical · Messung
- [x] 30 Sekunden nach dem Start liegt der Hauptthread mit 30 Worktrees im Mittel unter 40 Prozent.
  - Prüfung: critical · Messung in der laufenden App
- [ ] Ändert sich ein Ticket im Hauptordner, liest kein Leser unberührte Worktrees neu.
  - Prüfung: standard · Unit-Test

## Comments

- 28.12.2026, 22:16 Uhr, Umsetzung: **Gemessen** an einer abgeschotteten eigenen Instanz mit einer Kopie des Profils (danach gelöscht), je 150 Sekunden ab dem Öffnen des Projekts, 28 Worktrees mit 106.000 Dateien unter `.scratch`. Von rund 35 Sekunden Arbeit des Hauptthreads gingen 11,5 in das Starten von gut 600 Git-Prozessen, rund 4 in das Einlesen der Gesprächsverläufe von Claude Code, der Rest vor allem in das erste Lesen der Dateiwächter und der Tickets.
- **Behoben:** (1) Git startet unter macOS und Linux in einem Arbeits-Thread (`git-thread.ts`, `git-worker.ts`). (2) Die Zahl der Commits voraus und zurück bleibt auch gegen `origin/main` gemerkt; bisher zählte jeder Blick neu. (3) Aus den Verläufen werden nur noch passende Zeilen in Text umgewandelt. (4) Die Wächter prüfen Pfade ohne Umweg.
- **Ergebnis in der Testinstanz:** Stillstände über 100 ms zusammen 14,4 s vorher, 6,7 bis 8,3 s nachher; Volllast nach dem Öffnen rund 40 s vorher, 30 s nachher. Danach mit einem geänderten Ticket alle drei Sekunden 12 bis 17 Prozent. Laufende Chats und ein verbundenes Handy waren nicht dabei: Die Messung in der echten App steht aus.
- Windows startet Git weiter im Hauptthread. Der Aufruf `claude agents` alle zwei Sekunden auch, je Start rund 15 ms.
- 28.12.2026, Projektleitung: Freigegeben, vor dem Merge von #372 und vor allem Kleinen.
- 28.12.2026, Umsetzung: **Vergleichswert ohne die Behebung**, App auf `329e125769` ab etwa 25 s nach dem Start, 13 Minuten in Schritten von 5 s, nur gelesen. Hauptthread im Mittel je Minute ab Minute 0: 72, 29, 67, 38, 51, 27, 28, 31, 25, 12, 9, 5, 5 %. Über 80 %: in den ersten drei Minuten zusammen 45 s, danach bis Minute 7 noch 20 s, später nie. `main-thread.blocked` stand genau einmal im Protokoll (1102 ms, gleich nach dem Start). **Einschränkung:** In den ersten Minuten bauten und testeten Agenten in den Worktrees; ein Teil der Last kommt davon. Der Vergleich mit `66a20eadcc` braucht darum denselben Zeitraum nach dem Start, möglichst ohne solche Arbeit daneben.
- 28.12.2026, 23:25 Uhr, Umsetzung: **Mit der Behebung gemessen**, App auf `66a20eadcc`, Start 23:09:59 Uhr, Minute 2:30 bis 13:25 in Schritten von 5 s, nur gelesen, ohne Prüfungen oder Builds von mir daneben. Hauptthread im Mittel je Minute, in Klammern ohne Behebung: Minute 2: 3 (67), 3: 5 (38), 4: 4 (51), 5: 3 (27), 6: 19 (28), 7: 25 (31), 8: 38 (25), 9: 26 (12), 10: 26 (9), 11: 26 (5), 12: 25 (5) %. Über 80 %: zusammen 15 s in einzelnen Schritten, nie zwei nacheinander. Kein `main-thread.blocked` seit dem Start. Die ersten 95 s stammen von der Projektleitung: 33 s Rechenzeit in den ersten 41 s, danach im Mittel 7 %.
- **Was das heißt:** Die lange Last nach dem Start ist weg. Ab Minute 6 kommen aber alle 10 bis 25 s kurze Spitzen von 40 bis 90 %, mehr als im Vergleichslauf zur selben Zeit. Die Ursache ist **offen**: Das Protokoll nennt in dieser Zeit nichts, und was der Nutzer oder andere Sessions dort taten, war nicht zu sehen. Prüfweg: dieselbe Zeit mit der Aufzeichnung aus 361 messen.
- `raster-zwanzig-kacheln` in der CI: `mainMaxDelayMs` 285, innerhalb der üblichen 136 bis 321. Eine Verbesserung belegt das nicht. **Noch nicht geprüft:** ob Weckungen über Verknüpfungen in der App weiter ankommen.
- 28.12.2026, Umsetzung: **Vergleichswert am Server ohne Fenster, vor der Behebung** (`66a20eadcc`, Start 23:56:54 Uhr; gemessen von der Session „Remote Control Neustart nach Absturz“). Kein Handy gekoppelt. Ab etwa Sekunde 12 je 5 s: 94, 86, 89, 88, 86, 77, 1, 6, 0 %. `main-thread.blocked` meldete 1032 ms (1512 ms Rechenzeit) während `chats.save` und `board.read`. Die Minuten 1 bis 3 sind nicht lückenlos erfasst, der Wert im Betrieb folgt.
- 29.12.2026, Umsetzung: **Derselbe Server mit und ohne Handy, vor der Behebung** (`66a20eadcc`, 28.12. 23:58:34 bis 29.12. rund 0:01:40 Uhr, Schritte von 5 s, gemessen von derselben Session). Ohne Handy (rund 70 s) im Mittel 3 %, Spitze 34 %; mit verbundenem Handy (rund 110 s) im Mittel 26 %, Spitze 82 %, keine Blockade über 1 s. Das passt zum vermuteten Auslöser, belegt ihn aber nicht: Ob das Handy ein Terminal zeigte und ob ein Chat arbeitete, ist nicht erfasst.
  - Der Speicher des Hauptprozesses (RSS) stieg dabei von 743 auf rund 1340 MB und lag um 0:01:46 Uhr wieder bei 512 MB. Ursache offen. Der Dienst hat keine Speichergrenze.
- 29.12.2026, Projektleitung: **Noch nicht fertig, hält den Merge von #372 auf.** Messung am Server `c2d9553dcd` mit Handy, 482 s (`koordination/integration.md`, 15:06 bis 15:14 Uhr): 318 volle Durchgänge über alle Mitschriften, einer je 1,5 s; Hauptthread 20 %, 45 Stillstände, längster 0,69 s; 91,4 von 94,9 s ohne Namen. Die Durchgänge sind seit 01:20 Uhr bekannt (damals einer je 2,6 s, mit weniger Bedienung nicht vergleichbar). Zu tun:
  - [x] Der Auslöser der Durchgänge ist belegt, mit Aufrufer in der Aufzeichnung oder mit einem CPU-Profil an einer eigenen Instanz. Spur: `sessions/started-from.ts:31` und der Bau der Sessionliste.
  - [x] Ohne geänderte Mitschrift läuft kein voller Durchgang, gleichzeitige Anfragen teilen sich einen. Ein Test zählt die Lesungen.
  - [x] `git.pushUrls` läuft nicht mehr bei jedem Öffnen eines Chats am Handy (51 von 88 Aufrufen; Spur: `ipc/routes/all.ts:312`). Ob es Stillstände verursacht, ist nicht belegt.
  - [x] Der größte Teil der Rechenzeit in der Aufzeichnung hat einen Namen.
  - [x] Dieselbe Messung mit Handy ist wiederholt und steht hier neben den Werten von heute.
- 29.12.2026, Projektleitung: **Wunsch des Nutzers: „können wir die abfrage der chatverläufe nicht eventdriven machen?“** Im Code nachgesehen (`1e87533448`, nur gelesen): Das Lesen ist es schon, die Folge daraus nicht. Der Wächter meldet mit `TranscriptChange`, **welche** Session sich änderte. `sessions.ts` gibt das nur an das Inventar weiter; `schedulePush()` verliert die Kennung, und `readListState` baut 250 ms später die Liste jeder offenen Umgebung ganz neu, mit `summaryOf`, `clearedFrom`, `subagentsOf`, `startedSessionsOf` und `launchedFrom` für alle Sessions. Schreibt irgendein Agent, geschieht das laufend. **Vermutet, nicht belegt:** Das sind die Durchgänge aus der Messung, und sie verursachen die Last.
  - [ ] Die gemeldete Session geht bis zum Bau der Liste durch. Neu berechnet werden nur sie und was mit ihr verbunden ist (Vorgänger, Fortsetzung, gestartete Sessions); alle anderen Zeilen bleiben gemerkt.
  - [ ] Ein voller Bau bleibt für den Start, eine unbestimmte Meldung (`ambiguous`, ohne Angabe) und als seltenes Netz gegen verpasste Ereignisse. Ein Test vergleicht beide Wege nach vielen zufälligen Änderungen: gleiches Ergebnis.
  - [ ] Ändert sich an der sichtbaren Zeile nichts, geht nichts an Fenster und Handy.
  - Übrige Stellen mit festem Takt: Ticket 386, nicht hier.
- 29.12.2026, Projektleitung: **Die vermutete Ursache trägt nur zum Teil.** Laut Umsetzung sinken an einer eigenen Instanz mit vier schreibenden Chats die Lesungen von 386.000 auf 3.700 in 40 s, die Rechenzeit aber nur von 6,6 auf 6,0 s und die Durchgänge von 484 auf 416. Das Lesen war also nicht der teure Teil. Bitte noch vor dem Push ein CPU-Profil an derselben Instanz: die fünf teuersten Aufrufer mit ihrem Anteil hier eintragen, und wer die 416 Durchgänge auslöst. Erst danach entscheiden wir, was noch zu ändern ist.
- 29.12.2026, Umsetzung: **Profil und Auslöser. Die Durchgänge sind nicht die Last; die Vermutung oben ist damit widerlegt.** Eigene Instanz, 110 Chats, vier schreiben zusammen 16-mal je Sekunde, je 40 s, Handy verbunden.

  | | Vorher | Nachher (`974764e698`) |
  | --- | --- | --- |
  | Übersicht: Lesungen / Listenbauten / Rechenzeit des Hauptthreads | 267.437 / 335 / 5,4 s | 3.397 / 301 / 5,8 s |
  | Chat offen: Lesungen / Listenbauten / Rechenzeit des Hauptthreads | 386.110 / 484 / 6,6 s | 3.734 / 416 / 6,0 s |

  - **Warum die Rechenzeit bleibt:** Fast alle Lesungen waren schon vorher Treffer im Speicher des Adapters. An den echten Verläufen des Nutzers (112 Sessions, 893 Subagenten, größte Datei 790 MB, nur gelesen) kostet ein ganzer Durchgang ohne Änderung 1,6 ms, mit dem neuen Merkzettel 0,2 ms. 318 Durchgänge sind also etwa 0,5 s der 94,9 s vom Server.
  - **Wer die 416 Durchgänge auslöst** (Chat offen): alle über den Wächter (636 Meldungen `transcriptChanged`). 205 für die Chatliste am Handy, 120 fürs Fenster am Rechner, 37 für den offenen Chat am Handy, 9 für belegte Worktrees, 45 ohne erkennbaren Aufrufer. Jeder baut für sich; nur gleichzeitige teilen sich einen. Einer kostet dort rund 2 ms.
  - **Die fünf größten Anteile** (Chat offen, 3,3 s beschäftigt laut Stichproben): Listen bauen 25 %; Vergleich, ob ein Fenster die Liste schon hat, 6 %; Speicherbereinigung 6 %; Meldungen an Seiten verschicken 5 %; Ort der Session bestimmen 5 %. Ein Viertel verteilt sich auf viele kleine Stellen, das Profil selbst sind 5 %. Den Vergleich hatte ich mit diesem Umbau eingeführt; er endet inzwischen beim ersten Unterschied, neu gemessen ist das noch nicht.
  - **Was am Server die 91 s ohne Namen verbraucht, ist damit offen.** Vermutet: das Sichern der Chats, der Server schreibt noch den alten Bestand von 31 MB, und das fällt mit 375 weg. Prüfweg: Eine Aufzeichnung nennt jetzt im Ergebnis auch die Funktionen, die am meisten rechneten (`hotSpots`, nur Namen aus dem Code). Nach dem Einspielen sagt die nächste Messung am Server es direkt.
  - **Vorschlag:** 350 so mitnehmen, dazu das Teilen der Durchgänge und `git.pushUrls` (je Projekt zehn Minuten gemerkt). Den weiteren Umbau, nur die gemeldete Session neu zu bauen, erst nach dieser Messung entscheiden: Nach den Zahlen hier brächte er am Server wenig.
- 29.12.2026, Projektleitung: **Vorschlag angenommen.** Meine Vermutung zur Ursache war falsch, das Profil widerlegt sie. Mitnehmen: der kleine Umbau, das Teilen der Durchgänge, `git.pushUrls`, `hotSpots`. **Zurückgestellt** ist nur die gemeldete Session neu zu bauen, samt den drei Kriterien dazu: Wir entscheiden es nach der Messung am Server. **350 bleibt offen und hält den Merge weiter auf,** bis die Last am Server erklärt und behoben ist:
  - [x] Messung 1 nach dem Umzug (`dd7ac0669f`): dieselben Zeilen wie um 15:06 Uhr. Fällt die Rechenzeit ohne Namen deutlich, war es das Sichern des alten Bestands.
  - [x] Messung 2 mit dem Stand aus 381 und 350: `hotSpots` nennt, was noch rechnet. Bleibt etwas Großes, wird es vor dem Merge behoben.
- 29.12.2026, Umsetzung: **Nachgemessen, der Vergleich je Fenster kostet nichts mehr** (vorher 206 ms in 40 s, jetzt nicht mehr messbar). Dieselbe Instanz, je 40 s, Rechenzeit des Hauptthreads: Übersicht unter Last 5,4 → 4,2 s, Chat offen unter Last 6,6 → 4,5 s. In Ruhe 2,6 → 3,3 s und 2,3 → 2,5 s; dort gab es gleich viele Listenbauten, und die Aufzeichnung nimmt seit diesem Stand selbst Stichproben. Je Fall ein Lauf, kleine Unterschiede sind also nicht belegt. Kein Stillstand in allen vier Fällen. Das Einschalten der Stichproben hält den Prozess einmal rund 0,25 s an, vor Beginn der Messung.
- 29.12.2026, Umsetzung: **Messung 1 nach dem Umzug, von außen,** aus der Session „Remote Control Neustart nach Absturz“: 17:46:01 bis 17:54:06 Uhr auf `dd7ac0669f`, Handy mit 4 bis 6 Verbindungen. In Klammern dieselbe Methode von 15:06:00 bis 15:14:05 Uhr auf `c2d9553dcd`.
  - Hauptthread im Mittel 17 % (21 %), höchster Schritt von 5 s 89 % (83 %). Über 40 %: 8 von 96 Schritten (18 von 97). Ab 80 %: 4 (1), drei davon, während zwei bis drei Claude-Prozesse liefen.
  - Speicher höchstens 1377 MB (1647 MB). Kein Halt ab 1 s im Protokoll, auch keiner mit `chats.save`.
  - Grenzen: Die Bedienung war nicht gleich, der Vergleich ist nur ein Anhalt. Halte unter 1 s, Zeit ohne Namen und die Dauer der Vorgänge zeigt nur die Aufzeichnung in Minimap. Sie lief mit, siehe nächster Eintrag.
- 29.12.2026, Umsetzung: **Messung 1, aus der Aufzeichnung** (`integration.md`, 17:45 bis 17:53 Uhr, `dd7ac0669f`): Hauptthread 84,0 s von 480 s (94,9 von 482), 37 Stillstände (45), zusammen 5,8 s (8,6), längster 0,27 s (0,69). **Ohne Namen 82,9 s (91,4):** Die Zeit fällt kaum, das Sichern des alten Bestands war also nicht der große Teil. 235 volle Durchgänge über alle Mitschriften, einer je 2 s; genau diese nimmt der Umbau in `75ced77a80` weg. Ob sie die Zeit ohne Namen erklären, ist vermutet und mit Messung 2 zu prüfen (`hotSpots`).
  - Auffällig: Board lesen dauert im Median 0,51 s (0,28) und in jedem zehnten Fall bis 2,9 s (0,86). Der Server lief erst seit 14 Minuten und die Bedienung war anders; in Messung 2 mit ansehen.
- 29.12.2026, Umsetzung: **Lange Stillstände am Server mit Handy** (`dd7ac0669f`, Protokoll des Servers): 18:15:39 Uhr 10,3 s, 18:16:03 Uhr 6,6 s, 18:20:18 Uhr 8,9 s, jedes Mal mit `phone:sessions.get`, mehr Rechenzeit als Dauer, Speicher nicht knapp. **`847cc2166f` behebt das nicht.**
  - **Belegte Teilursache:** Jeder Abruf eines offenen Chats fragt je Bericht des Projekts dessen Fassungen ab (`agent-pages.ts`), und jede Frage liest und prüft die ganze `interactions.json`. Bei 17 Berichten kostet das 0,18 bis 0,20 s am Stück, gemessen an einer Kopie in Electrons Laufzeit. Der Median „Chat öffnen“ lag in Messung 1 bei 0,23 s.
  - **Behoben** in `0a82effe7d`: Die Fassungen bleiben gemerkt, bis sich die Seite ändert, das Buch neu gelesen wird oder die Frist aufräumt. Ein Test zählt die Lesungen.
  - **Nicht erklärt sind die 6 bis 10 s am Stück.** Vermutet: Mehrere Abrufe reihen sich ohne Pause aneinander; für 10 s wären es rund 50. Prüfweg: eine Aufzeichnung am Server mit `hotSpots`, die nennt die Funktion.
  - **Widerlegt:** Lesen und Zusammenfassen der Transkripte (112 Dateien, größte 804 MB, höchstens 28 ms am Stück); Verlauf, Verweise und Karten der vier größten nativen Chats (höchstens 0,13 s); Maskieren, Pfade kürzen und Verweise suchen (112.415 Texte aus den Verläufen, keiner über 20 ms).
- 29.12.2026, Umsetzung: **Profil vom echten Server** (Neustart-Session, `dd7ac0669f`, 19:32:30 bis 19:33:30 Uhr): 79 % Leerlauf, kein Stillstand ab 1 s. Vier der fünf Rechenblöcke über 200 ms (559, 341, 318, 256 ms) sind das Lesen der Fassungen je Bericht; das behebt `0a82effe7d`. Der größte (806 ms) hat zu 775 ms keine Funktion aus dem Programm. Größter eigener Posten sonst: Orte von Dateien bestimmen (`placeAt`), 2,8 s in der Minute, in kurzen Stücken.
  - **Neue Vermutung zu den 6 bis 10 s: Speicher, nicht eine Funktion.** Um 19:41 Uhr hatte der Serverprozess seit dem Start 683.769 Seiten von der Platte zurückgeholt (etwa 2,6 GB), 207 MB waren ausgelagert, sein Höchststand lag bei 1,9 GB. Muss die Speicherbereinigung dann durch ausgelagerte Teile, hält sie alles an und rechnet in mehreren Threads; das passte zu „mehr Rechenzeit als Dauer“. „Speicher nicht knapp“ von 18:20 Uhr spricht dagegen.
  - **Prüfweg:** In Messung 2 je Schritt `majflt`, `VmRSS` und `VmSwap` des Prozesses mitschreiben und in `hotSpots` auf „(garbage collector)“ und „(program)“ achten. Springt `majflt` während eines Stillstands, ist es das Auslagern; dann ist zu klären, was beim Öffnen so viel Speicher belegt.
- 29.12.2026, Projektleitung: **Zur Vermutung mit dem ausgelagerten Speicher:** Es sind wohl zwei Arten von Stillstand. Bei den langen mit `phone:sessions.get` ist die Rechenzeit höher als die Dauer (6,6 s mit 9,4 s, 8,9 s mit 11,0 s); reines Warten auf die Platte wäre das nicht, Rechnen auf mehreren Threads wie bei der Speicherbereinigung passt eher. Andere haben kaum Rechenzeit (18:27:32 Uhr: 2,2 s mit 0,07 s), das passt zum Warten auf ausgelagerten Speicher. Um 19:43 Uhr waren am Rechner 4 von 8 GB Auslagerung belegt. In Messung 2 bitte beides trennen, dazu die Zeit der Speicherbereinigung und, wie viele `sessions.get` in einen Stillstand fallen und wer sie auslöst (Architekt).
- 29.12.2026, Projektleitung: **Messung 2** (`2fd2f5a883`, 19:50 bis 20:00 Uhr, 600 s, Handy aktiv; Tabelle in `integration.md`): Hauptthread 90,1 s (15 %), davon Speicherbereinigung 8,1 s. **Ein** Stillstand, 0,5 s, beim Start der Aufzeichnung; am Server keiner über 1 s seit 19:48:21 Uhr. Chat öffnen im Median 0,006 s (50 Aufrufe, vorher 0,23 s), längster 1,0 s. `majflt` stieg um 4.566, `VmRSS` fiel von 963 auf 677 MB, `VmSwap` 124 und 132 MB.
  - **Ursache der langen Stillstände: sehr wahrscheinlich, nicht bewiesen.** Die Cloud hat das alte Lesen der Berichte mit erfundenen Daten nachgestellt: 34 Berichte, 4 MB, zwölf Abrufe dicht hintereinander, 9,0 s am Stück mit 11,2 s Rechenzeit; mit der Behebung 0,63 s. Am Server ist die Datei kleiner (1,1 MB). Der Server lief bei der Messung außerdem erst zwei Minuten.
  - **Noch offen für den Nachweis:** mehrere Stunden Betrieb ohne Stillstand über 1 s, und **Pull Request öffnen**: Median 0,43 s, aber jeder zehnte Aufruf um 4,8 s, längster 4,9 s. Eine Nachricht senden brauchte 3,4 s (nur ein Aufruf).
- 29.12.2026, Umsetzung: **Messung 2 an `2fd2f5a883`** (Neustart-Session, 19:53:33 bis 19:58:33 Uhr): kein Stillstand ab 1 s, Last im Mittel 18 %, Speicher höchstens 978 MB, 1045 `majflt`. Der Nutzer am iPhone: Chats öffnen schneller, die Verbindung blieb stehen, kein Hänger über 2 bis 3 s. Die Aufzeichnung mit `hotSpots` steht in `integration.md`; größte Posten sind `placeAt`, das Kopieren der PR-Akten und die Speicherbereinigung, alle in kurzen Stücken (446).
  - **Einschränkung:** Der Server lief erst kurz, nichts Schweres lief daneben. Dass die langen Hänger weg sind, ist damit nicht bewiesen.
  - **Spur der Cloud:** Das Lesen der Berichte wuchs quadratisch und hielt in ihrem Versuch (34 Berichte, 4 MB, zwölf Abrufe) 9 s am Stück an; behoben mit `0a82effe7d`. Am Server sind es 15 Berichte, 61 Fassungen und 1,1 MB, also weniger. Gemessen kostete ein Abruf dort 0,26 bis 0,56 s; für 6 bis 10 s müssten rund 12 bis 40 Abrufe zusammengefallen sein. Das ist möglich, aber nicht belegt.
  - **Zwei Arten im Protokoll vom 29.12.:** drei Hänger um 18:15 bis 18:20 Uhr mit mehr Rechenzeit als Dauer (10,3 s mit 15,8 s, 6,6 s mit 9,4 s, 8,9 s mit 11,0 s), alle mit `phone:sessions.get`, keiner mit `board.worktree`. Dagegen in der Nacht und am Vormittag neun Hänger ab 5 s mit weniger Rechenzeit als Dauer, der längste 53 s mit 13 s Rechenzeit. Das passt zum Warten auf ausgelagerten Speicher (vermutet); `0a82effe7d` behebt diese Art nicht sicher. Prüfweg: Die Aufzeichnung der Neustart-Session läuft bis morgen früh weiter.
- 29.12.2026, Umsetzung: **Pull Request öffnen, zerlegt.** Das Handy fragt zweimal, und beide Aufrufe zählen in der Aufzeichnung unter demselben Namen: zuerst, was der Rechner schon weiß (Zeile, Tickets, Vergleich auf dem Rechner), dann der volle Stand von GitHub. Der Median von 0,43 s passt zum ersten, die 4,8 s passen zum zweiten; getrennt gemessen ist das am Server nicht.
  - **Worauf der zweite wartet**, gemessen mit dem echten Code an GitHub, nur lesend: eigene Daten und Git 0,1 bis 0,5 s, dann drei Runden GitHub nacheinander zu je rund 0,6 s (Pull Request, dann Prüfungen, Diskussion und Konto, dann noch einmal der Pull Request). Ist der Branch nicht ausgecheckt, kamen die geänderten Dateien seitenweise von GitHub, bei #372 29 Seiten, auch wenn alle Commits auf dem Rechner lagen.
  - **Behoben** in `fa4c56e7a1` (Zweig `halt/372-350`, noch nicht gepusht): Die zweite Runde beginnt neben der ersten. Liegen beide Commits auf dem Rechner, kommen die Änderungen immer von dort. Die letzte Runde bleibt: Sie belegt, dass sich während des Lesens nichts änderte.

    | Pull Request | Vorher | Nachher |
    | --- | --- | --- |
    | #372, 2887 Dateien, Branch nicht ausgecheckt | 5,9 s | 1,8 s |
    | #414, 307 Dateien, Branch nicht ausgecheckt | 2,0 s | 1,4 s |
    | #417, Branch nicht ausgecheckt | 1,8 s | 1,4 s |
    | #372 / #414 / #417 wie ausgecheckt | 2,2 / 2,4 / 1,9 s | 1,7 / 1,8 / 1,4 s |

  - **Grenzen:** wenige Läufe je Fall, ohne die Last des Servers. Ob es am Server die 4,8 s waren, zeigt erst die nächste Messung. Fehlt ein Commit auf dem Rechner, lädt GitHub die Dateien weiter seitenweise.
  - **Eine Nachricht senden (3,4 s, ein Aufruf), nur gelesen:** Vor dem Schreiben prüft Minimap, ob der Autopilot den Pull Request gerade hat, und liest dafür die ganze PR-Liste, wenn sie älter als 5 s ist (Median 1,1 s). Danach startet Claude und nimmt den Auftrag an. Dass diese beiden Teile die 3,4 s ausmachen, ist vermutet. Prüfweg: beide Schritte in der Aufzeichnung einzeln benennen. Die Prüfung schützt davor, dass zwei Agenten in einem Pull Request schreiben; ich lockere sie nicht nebenbei.
- 29.12.2026, Umsetzung: **Senden wird jetzt messbar** (`42e89f1e7b`): In der Aufzeichnung stehen `chats.resume` (eine ruhende Session wieder verbinden) und `chats.start` (bis der Anbieter den Auftrag annimmt). Die Prüfung des Autopiloten ist `pull-requests.list`.
- 29.12.2026, Projektleitung: Beobachtung am Server (`2fd2f5a883`, ohne Neustart): von 19:48:21 bis 22:02 Uhr kein Stillstand über 1 s. `VmRSS` 626 MB, `VmSwap` 195 MB. Wie stark das Handy in dieser Zeit benutzt wurde, ist nicht erfasst.
- 30.12.2026, Projektleitung: Server (`2fd2f5a883`) von 19:48:21 bis 00:02 Uhr ohne Stillstand über 1 s, gut vier Stunden. `VmRSS` 514 MB, `VmSwap` 200 MB. Offen bleibt der Nachweis fürs Öffnen von Pull Requests nach dem Einspielen von `01d77b4350`.
- 30.12.2026, Umsetzung, zu den zwei Halten am Server (13:33 und 13:34 Uhr, 1,1 und 1,4 s): Ja, auf dem Rechner liefen zu der Zeit eigene Läufe. Ab etwa 13:29 Uhr der Bau der Handyseite und danach Chromium für die Handprobe, bis etwa 13:34 Uhr. Direkt danach begannen die Tests der Handyseite. Vermutet: Die Halte kommen von dieser Last. Belegt ist es nicht, die Auslastung habe ich nicht mitgeschrieben. Prüfweg: die nächste Messung ohne Läufe daneben.
- 30.12.2026, Projektleitung: Der Nutzer hat entschieden („accepted“): #372 darf ohne die Messung am Server gemergt werden. **Sie bleibt Pflicht vor 0.1.0,** mit dem gemeinsamen Stand: Pull Request öffnen, Senden, Stillstände über mehrere Stunden. Auf `2fd2f5a883` gab es in rund 18 Stunden nach der Startphase zwei Halte über 1 s (30.12., 13:33 und 13:34 Uhr, 1,1 und 1,4 s).
- 30.12.2026, Umsetzung, zu den Halten zwischen 15:29 und 15:52 Uhr: Von dieser Session lief da nichts Schweres. Der letzte eigene Lauf endete um etwa 15:17 Uhr; alle liefen unter der gemeinsamen Sperre und mit eigener Speichergrenze.
- 30.12.2026, gemessen von der Session „Neustart nach Absturz“ am Server (`2fd2f5a883`), Aufzeichnung alle 2 s. **Die langen Halte haben zwei verschiedene Ursachen:**
  1. **Speichermangel,** 15:36:24 bis 15:36:35 Uhr, 10,9 s bei 2,6 s Rechenzeit. Das System hatte den Server vorher auf 40 MB im Speicher gedrückt; ab 15:36:04 Uhr bis zu 15.974 Seiten je 2 s von der Platte.
  2. **Eigenes Rechnen,** 17:35:40 bis 17:36:00 Uhr, 8,9 und 11,4 s bei 8,1 und 11,6 s Rechenzeit, 5 GB frei, kaum Auslagern. `during` beim ersten leer, beim zweiten `chats.save` und Lesen aus dem Bestand. Zwei bis drei laufende Agenten, kein Handy verbunden. Zeitgleich löschte die Projektleitung 113 örtliche Branches; Zusammenhang vermutet, nicht belegt. Welche Funktion rechnete, ist offen. Die Halte vom 29.12. um 18:15 und 18:20 Uhr haben ebenfalls viel Rechenzeit.
  - Verworfen: ein großer Bash-Aufruf kurz davor (11.742 Zeichen). Bis 41.511 Zeichen liefen heute ohne Halt durch.
  - Vorschlag dort: Bei einem Stillstand ab etwa 3 s mit viel Rechenzeit zeichnet Minimap von selbst kurz auf, welche Funktion rechnet. Nicht eingeplant, die Projektleitung entscheidet; würde zu 311 passen.
