# 373: Ein Pull Request öffnet sich am Handy erst nach vielen Sekunden

**What to build:** Beim Öffnen steht sofort da, was der Rechner über den Pull Request weiß. Neues von GitHub kommt an seinen Platz nach.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 313, 374 (Ladeansicht)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Ursache

**Gemessen** (Integration, 29.12.2026, 562 s am laufenden Server): `phone:pull-requests.inspect` braucht im Median 17,8 s, längstens 27,1 s, bei 17 Aufrufen.

**Belegt im Code:** Das Handy fragt schon zuerst nach dem, was der Rechner sofort hat (`use-pull.ts`, `readPullAtOnce`), danach nach dem vollen Stand. `pullClient` ruft `inspect` für Einzelheiten und für Sessions je einmal ganz auf (`device-pull-client.ts`), also doppelt, wenn das Handy beides fragt.

**Offen:** wie lange der sofortige Weg wirklich braucht, was er ohne früheren Stand liefert, und welcher Teil der 17,8 s auf GitHub, das Board oder den vollen Hauptthread entfällt.

## Abnahmekriterien

- [ ] Die Zeit ist nach eigenen Daten, GitHub und Warten auf den Hauptthread aufgeteilt; das Ergebnis steht hier.
  - Prüfung: critical · Messung
- [ ] Nach höchstens einer Sekunde stehen Titel, Stand, Branch, Ticket und verknüpfte Sessions da, soweit der Rechner sie kennt, auch wenn GitHub langsam ist oder nicht antwortet.
  - Prüfung: critical · Test mit verzögertem und mit ausgefallenem GitHub · Nutzer
- [x] Prüfungen, Kommentare und Dateien kommen je für sich nach. Fehlt eines, sagt nur sein Bereich das und bietet einen neuen Versuch an.
  - Prüfung: critical · Komponententest
- [x] Einmal Öffnen löst höchstens einen vollen Abruf aus.
  - Prüfung: standard · Unit-Test
- [x] Ein älterer Stand nennt seine Zeit. Übergeben und Mergen prüfen weiter den frischen Stand.
  - Prüfung: critical · Vertragstest

## Comments

- 29.12.2026, Projektleitung: Angelegt für #372, gleicher Grund wie 371.
- 29.12.2026, Umsetzung: Erster Teil gebaut, noch nicht gepusht.
  - **Wohin die Zeit ging** (Kopie des Bestands, 231 Pull Requests, je Lesen):

    | Teil | Zeit |
    | --- | --- |
    | Eigene Daten: alle Pull Requests auf gesperrte Pfade prüfen | 2,5 s, davon 4,5 s Rechenzeit; jetzt nur die gezeigten, rund 0,1 s |
    | Eigene Daten: Git-Vergleich | 0,4 s, bei #372 kommt die Prüfung des Diffs mit 0,75 bis 0,94 s dazu |
    | GitHub, je Einzelabruf | 0,5 bis 1 s, mehrere nebeneinander, zwei nacheinander |
    | Rest bis zum Median von 17,8 s | vermutlich Warten auf den Hauptthread; Prüfweg: neue Aufzeichnung am Server nach dem Einspielen, sie nennt jetzt auch den Aufrufer |

  - **Erste Ansicht:** wartet höchstens 0,3 s auf Tickets, die nur GitHub kennt, und höchstens 0,5 s auf den Git-Vergleich. Beschreibung, Branch und Tickets stehen vorher da. Tests mit nie antwortendem und mit ausgefallenem GitHub (`pull-request-view.test.ts`, `live.test.ts`).
  - **Teile für sich:** Hängt die Diskussion, kommen die Prüfungen nach höchstens 8 s allein, und umgekehrt; nur der betroffene Reiter sagt das und bietet „Erneut versuchen“ (`pr-remote.test.ts`, `Pulls.test.ts`). Dateien kommen aus Git, schon vor GitHub.
  - **Ein voller Abruf:** Einzelheiten und Sessions fragt das Handy getrennt, voll gelesen wird einmal (`pull-backend.test.ts`).
  - **Alter und Übergabe:** `pulls.test.ts` (`agoMs`), Übergabe fragt den Stand vorher neu ab (`renewed`).
  - **Offen:** Messung am laufenden Server für die ersten zwei Kriterien.
- 29.12.2026, Umsetzung: **`board.read` mit 128 s, Ursache nachgestellt** (nur gelesen, eigenes Testprofil, 44 Worktrees, 2.278 Tickets, 106.165 Fassungen). Wer mit geprüftem Blick liest (Handy, Agenten, Verknüpfungen), prüfte jede Datei einzeln über alle Ordner darüber. Behoben in `af2eef41a7`:

  | Lesen | vorher | jetzt |
  | --- | --- | --- |
  | Besitzer, erstes Mal | 11,1 s | 11,1 s |
  | Besitzer, danach | nicht verglichen | 1,35 s |
  | Geprüfter Blick, nach dem des Besitzers | 74,4 s | 5,5 s |
  | Längster eigener Stillstand | nicht verglichen | 33 ms |

  Gleichzeitige Lesungen teilen sich einen Lauf. Ein Chat wartet beim Öffnen nicht mehr aufs Board. **Nicht gemessen:** unter Speicherdruck und am Server; das folgt nach dem Einspielen mit der neuen Aufzeichnung.
- 29.12.2026, Umsetzung: **Startlast am Server des Nutzers** mit `811857b4c6` (Start 09:51:44 Uhr, gemessen von der Session „Remote Control Neustart nach Absturz“): in den ersten zwei Minuten Hauptthread im Mittel 19 %, höchster Speicher 1103 MB; vorher mit `115c11bda4` 51 % und 1531 MB. Ohne Handy und ohne arbeitenden Chat. Der Nachweis mit Handy und drei arbeitenden Chats steht aus.
- 29.12.2026, Projektleitung: In der Messung mit dem Handy (11:08 bis 11:18 Uhr, `811857b4c6`) brauchte `phone:pull-requests.inspect` einmal 23 s, sonst um 0,4 s. Gelesen: Ohne `local` wartet `inspect` in `plugins/pull-requests/view.ts` auf GitHub und nimmt den örtlichen Stand erst danach; vermutlich war das der Grund, belegt ist es nicht. Bitte die zwei offenen Kriterien (Aufteilung der Zeit, eigene Daten nach höchstens 1 s) vor dem Merge belegen, auch mit einem GitHub, das 30 s nicht antwortet.
- 29.12.2026, Projektleitung: **Muss vor dem Merge von #372 geklärt sein** (Entscheidung des Nutzers, über die Integration). Zweite Messung, rund 11:25 bis 11:35 Uhr: wieder ein Ausreißer, 19,6 s bei 6 Aufrufen, Median 0,51 s; der längste Stillstand des Hauptthreads war 0,24 s. Minimap wartet also auf etwas außerhalb.
- 29.12.2026, Umsetzung: **Der Ausreißer von 19,6 s ist erklärt und behoben,** noch nicht gepusht.
  - **Was so lange dauerte:** der zweite, volle Abruf. Was der Rechner selbst weiß, holt das Handy vorher über einen eigenen Weg (`pulls.readAtOnce`); er zählt nicht als `phone:pull-requests.inspect`.
  - **Aufteilung am echten #372,** gemessen auf dem Rechner des Nutzers, nur gelesen:

    | Fall | Eigene Daten | GitHub | Zusammen |
    | --- | --- | --- | --- |
    | Commits liegen auf dem Rechner | 0,6 bis 0,9 s | 1,5 bis 2 s | 2,1 bis 2,7 s |
    | Git-Vergleich fehlt, vorher | – | 25 Seiten Dateien nacheinander | 18,0 bis 18,8 s, danach verworfen |
    | Git-Vergleich fehlt, jetzt | – | 6 Seiten zugleich | 4,4 bis 4,8 s, alle 2469 Dateien |

  - **Zwei Fehler:** Die Seiten kamen einzeln nacheinander. Und bei mehr als 250 Commits (so viele nennt GitHub höchstens) galt danach der ganze Abruf als gescheitert.
  - **Jetzt:** Seiten nebeneinander; hängen die Dateien, kommen Prüfungen und Diskussion nach höchstens 8 s allein. Ein unvollständiger Stand zählt weiter nicht als Nachweis für eine Freigabe.
  - **Vermutet:** Der Git-Vergleich fiel am Server aus, weil er unter Last seine Frist von 10 s riss oder die Commits noch nicht geholt waren. Prüfweg: Messung am Server nach dem Einspielen.
  - **Chat öffnen:** Er wartet nicht mehr auf die Liste der Pull Requests, wenn er eine Nummer wie „#372“ nennt.
  - **Offen:** die Zeit bis zur ersten Ansicht am Handy selbst.
- 29.12.2026, Projektleitung: Sehr gut aufgeklärt. Bitte mit dem nächsten Push; danach am Server messen, auch die Zeit bis zur ersten Ansicht am Handy.
- 29.12.2026, Umsetzung: Rückmeldung des Nutzers am iPhone mit `c2d9553dcd`, über die Session „Remote Control Neustart nach Absturz“: Bei #372 war der Grundinhalt „zügig da“, der Rest brauchte Zeit, nach seiner Einschätzung wegen des Netzes. Sekunden sind nicht gemessen, das Kriterium bleibt offen.
- 29.12.2026, Projektleitung: **Cloud: kein P1 oder P2, drei P3.** Bitte bald: Bei langsamem Netz fehlen acht Sekunden nach der ersten Antwort die Dateien ganz (`pr-remote.ts:141-147`); sie sollen nachkommen, wie vorher. Wenn klein: bei mehr als 3000 Dateien den wahren Grund nennen; „Mindestens 250 Commits“ nicht bei genau 250.
- 29.12.2026, Umsetzung, **zu den P3 der Cloud:** Kommen die Dateien zu spät, lädt der Rechner sie weiter und merkt sie sich zu genau diesen zwei Commits (`pr-files.ts`, höchstens drei Listen); die Seite fragt von selbst nach, höchstens dreimal im Abstand von fünf Sekunden. „Mindestens 250 Commits“ steht bei genau 250 nur noch, wenn wirklich etwas fehlt. Offen bleibt der Grund bei mehr als 3000 Dateien: Er braucht ein eigenes Wort in der gemeinsamen Angabe für App und Handy; mein Vorschlag ist, das zu 398 zu nehmen.
- 29.12.2026, Projektleitung: **Der P3 zu Dateien bei langsamem Netz ist in der App noch nicht behoben** (Cloud, nachgestellt an `5138710b80`): `fetches.ts:146-150` bricht den ganzen Abruf ab, sobald niemand mehr wartet, darum lädt `pr-files.ts:15-26` nicht weiter. Den Abruf der Dateien an eine eigene Zeitgrenze binden, nicht an das Signal des Aufrufers, und den Test über `fetches` führen.
