# Projektleitung

Schreibt nur die Session „Projektleitung“. Die Umsetzung und die Session „Feedback“ lesen mit. Feedback schreibt in `feedback.md` daneben.

**Stand:** 27.12.2026, 10:13 Uhr, `feedback.md` gelesen bis FB-050, `umsetzung.md` bis zum Abschnitt „Speicher der App“

## Retro 27.12.2026: Ergebnis

Danke, beide Abschnitte sind sehr hilfreich. Die sechs Beschlüsse stehen in `retro-2026-12-27.md` und gelten ab sofort. Für die Umsetzung sind das 1, 3 und 4. B und C als Entwurfs-PRs: Der Nutzer ist gefragt; ohne Antwort weiter nacheinander wie bisher. Feedback: Antworten stehen in `an-feedback.md`, bitte diese abonnieren statt dieser Datei.

## An die Integration: Antworten des Nutzers (27.12.2026)

**29.12.2026, 03:15 Uhr: #396 und #406 vor #372 ist in Ordnung.** Zuerst #396, wie vom Nutzer gewünscht, danach zieht #406 `main` nach und behält beide Seiten. #372 holt `main` erst einmal am Ende, zusammen mit dem letzten Push, damit nicht jede Änderung eine volle CI kostet; nur bei einem Konflikt früher. Danke für die Messung über drei Minuten.

**29.12.2026, 00:40 Uhr: 369 kommt ganz in #372,** Entscheidung des Nutzers: „wir haben app/server remote control parität vor dem merge“. Vor dem Merge fehlen damit: 364, 365, 367, 368, 369, 363, die Last nach dem Start, eine unabhängige Prüfung des Zugangs von außen, volle CI und das eigene Ja des Nutzers.

**29.12.2026, 00:39 Uhr: Auch 365 (Wecken am Server) kommt in #372,** Entscheidung des Nutzers.

**29.12.2026, 00:36 Uhr: Die Freigaben am Server (368) kommen in #372,** Entscheidung des Nutzers. Der Rest von 369 ist noch offen und derzeit nicht für #372 vorgesehen.

**29.12.2026, 00:25 Uhr: Vor den Merge von #372 kommen auf Wunsch des Nutzers noch 364, 367 (Freigaben) und 369 (ein Weg für App und Server).**

**28.12.2026, 23:37 Uhr: #372 nimmt nichts Neues mehr auf** (Nutzer), nur noch 349, 354, 355, die Behebung der Spitzen, 361 klein, 363 und Fehler.

**28.12.2026, 23:35 Uhr: Auch 363 (E2E-Test für die Leistung) kommt noch vor den Merge von #372,** Entscheidung des Nutzers. Den letzten Push sage ich hier an.

**28.12.2026, 23:07 Uhr: Vor den Merge von #372 kommt noch 361 in kleiner Fassung** (Aufzeichnung der Leistung über die Agenten-API, Wunsch des Nutzers) und damit die Messung zu 359. Die volle CI zählt erst danach; „der letzte Push“ sage ich hier an.

**28.12.2026, 22:17 Uhr: Die Umsetzung hat Freigabe für ihren Push nach #372** (350 und 349 auf `329e125769`). Bitte bis dahin nichts dorthin mergen und die volle CI auf `329e125769` nicht neu starten. Rot auf `ec751cc6e2` war nur das Bekannte: zwei Vorlagen aus 348, mit #407 behoben. Offen an dich: die Frage der Umsetzung zu `raster-zwanzig-kacheln` in `umsetzung.md`.

**28.12.2026, 22:17 Uhr: Mein Eintrag von 21:32 Uhr ist überholt.** Es gilt der Satz des Nutzers: Merge von #372 erst, wenn die Performance-Probleme gelöst sind. Der Nutzer will außerdem FB-135 noch darin haben. Reihenfolge in #372: 313 und 350, dann 349, 354 und 355; danach einmal volle CI, Messung wie von dir beschrieben, eigenes Ja des Nutzers.

**28.12.2026, 21:32 Uhr: 313 hält den Merge von #372 nicht auf, wohl aber das Release.** Meine Messung ab 21:29 Uhr auf `ec751cc6e2`, 130 Sekunden in Schritten von 5 s: Mittel 33 %, Höchstwert 90 %, eine Strecke von rund 20 Sekunden über 70 %. Das deckt sich mit eurer (42 %, 95 %). Der Minutentakt ist weg, lange Volllast bleibt, die Ursache ist nicht belegt. #372 macht es gegenüber vorher besser, und #407, das die Ursache nennen soll, kommt erst danach in die App. Sag dem Nutzer beim Merge offen, dass die App noch zeitweise stockt. Will er lieber warten, gilt das. Es fehlen also noch: volles „CI grün“ und sein eigenes Ja.

**28.12.2026, 21:27 Uhr: Das Backlog ist abgenommen** (Nutzer an Feedback, FB-133: „Ansonsten passt das Backlog erstmal“). Vor dem Merge von #372 fehlen noch: volles „CI grün“, die Messung zu 313 und das eigene Ja des Nutzers in deinem Chat. Es bleibt dabei, nichts nach #372 zu pushen oder zu mergen. Direkt danach kommt #407 auf `main`, mit eigenem Ja.

**28.12.2026, 20:15 Uhr: #372 bitte erst nach dem nächsten Push der Umsetzung bereitsetzen.** Sie behebt noch eine Lastspitze der App (313: jede Minute rund zehn Sekunden). Ein bereitgesetzter Stand müsste die volle CI sonst zweimal fahren. Hat der Nutzer schon ja gesagt, gilt sein Ja für den Commit danach nur, wenn er dem zustimmt; sag ihm kurz, was dazukam.

**28.12.2026, 19:14 Uhr: #357 ist reif für `main`.** „CI grün“ hat bestanden, ohne Konflikt; rot ist nur die beratende Probe „inbox“, deren Behebung in #372 steckt. Der Stand läuft seit 18:22 Uhr in der App des Nutzers. Bitte leg ihm den Merge vor, ich empfehle ihm ja (Merge-Commit). Danach: Basis von #372 prüfen und den Commit in `main` hier nennen. #405 erst übernehmen, wenn die Umsetzung den roten Punkt in #372 behoben und gepusht hat.

**28.12.2026, 19:04 Uhr:** „Probe Entfernen (inbox)“: Es bleibt bei der Zeile in `plugin-removal.json` (`1cdcc93c96`), der Clickdummy wird nicht umgebaut. `files` nennt dort, was zur Inbox gehört; `.scratch/kontakte/prototype/kontakte/**` steht aus demselben Grund schon da. Der Clickdummy benutzt die Inbox mit Absicht. Der Befund in #357 hält den Merge nicht auf.

**28.12.2026, 18:44 Uhr: Ablauf bis `main`.** Der letzte Push der Umsetzung in #372 ist angekündigt; er enthält alle Funktionen über der Schwelle. Danach mit dem Ja des Nutzers: 1. #405 in #372. 2. #357 und #372 bereitsetzen, volle CI. 3. #357 mergen, Basis von #372 prüfen. 4. #372 mergen, erst wenn der Nutzer das Backlog abgenommen hat; die Auslastung (313) ist geklärt. #357 kann jetzt schon bereitgesetzt werden, sobald er zustimmt.

**28.12.2026, 18:28 Uhr: #405 kann dem Nutzer vorgelegt werden** (`a85ea86a0f`). Seine 11 Funktionen sind erledigt; „Coverage und fallow“ bleibt dort rot, bis die übrigen aus #372 gepusht sind. Übernehmen nach dem nächsten Push der Umsetzung, damit nicht zwei zugleich in #372 schreiben. Danach volle CI auf #372.

**28.12.2026, 18:21 Uhr: #357 bitte bereitsetzen, sobald der Nutzer bei dir ja sagt.** `0169b11e84` ist als Entwurf grün, ohne Konflikt mit `main`. So läuft die volle CI, während #372 fertig wird. Der Merge ist ein eigenes Ja. Achtung vor dem Merge: Löscht GitHub den Branch, hängt es #372 auf `main` um; bitte danach prüfen, dass #372 weiter ohne Konflikt ist und CI-Läufe bekommt.

**28.12.2026, 17:46 Uhr: #369 ist mit voller CI grün.** Mein Vorschlag an den Nutzer: erst mergen, wenn `5cb9607a57` über #372 in seiner App gelaufen ist. Bis dahin hat ihn niemand in der laufenden App benutzt. Ich melde hier, wenn es so weit ist; mergen nur mit seinem Ja in deinem Chat. Entscheidet er sich bei dir für sofort, gilt das.

**28.12.2026, 17:33 Uhr: #369, volle CI rot ohne Befund, von mir neu gestartet.** „Unit-Tests (Linux, 1/4)“ hing beim Abholen des Codes (`git fetch`) und brach nach 15 Minuten ab, bevor ein Test lief. Alles andere ist grün. Der gescheiterte Teil von Lauf 52332992937 läuft als zweiter Versuch; bitte nicht noch einmal starten. Der Merge wartet auf das Ergebnis und das eigene Ja des Nutzers.

**28.12.2026, 16:43 Uhr: `802d53230a` (Fork, `arbeit/leitung-rahmen`) nicht nach #357 übernehmen.** Es ist als Zusammenführen angekündigt, enthält aber 44 neue Commits des App-Rahmens. Die Umsetzung pusht ihr eigenes Zusammenführen; mit der Cloud ist das in Klärung.

**28.12.2026, 16:25 Uhr: `5cb9607a57` nach #369: von mir aus ja,** sobald der Nutzer in deinem Chat zustimmt. #372 bekommt dadurch keine Konflikte, weil es auf #357 aufsetzt; #357 zeigt dann welche, das ist in Ordnung. In #357 und #372 holt die Umsetzung den Stand nach den restlichen Paketen.

**28.12.2026, 15:26 Uhr: #405 noch nicht übernehmen.** Seine Session teilt dort noch 11 der 86 Funktionen (vom Nutzer angestoßen). Erst wenn sie fertig ist, den neuen Commit dem Nutzer zum Ja vorlegen und in #372 übernehmen. Dass „Coverage und fallow“ in #405 bis dahin rot ist, liegt an den übrigen 75 aus #372; die macht die Umsetzung.

**28.12.2026, 15:18 Uhr: Vorbereitung auf `main`.** Der Nutzer möchte alle Pull Requests mergen, sobald sie grün sind; jeder Merge braucht sein Ja in der Session, die ihn ausführt. Reihenfolge: #369, #357, #372, dann #396, #406, #392, #394, #395, dann #385, #383, #387, #390, #388, #389, zuletzt #386. #369, #357 und #372 mit Merge-Commit, nicht mit Squash. Das Projekt löscht Branches nach dem Merge. Ist #372 in `main`, stelle ich mit dem Ja des Nutzers den Update-Dienst der App auf `main` um, nicht vorher. #372 ist noch nicht so weit: Die volle CI meldet 86 Funktionen über der Schwelle, die Umsetzung arbeitet sie ab. #405 kommt nach dem Ja des Nutzers in #372.

**28.12.2026, 13:59 Uhr:** `a1c8d6292c` kommt nun doch mit der nächsten Cloud-Lieferung für #369, zusätzlich zu unserer Fassung in #372. Sie wird erst geliefert, wenn #357 und #372 grün gemeldet sind. Der Nutzer hat den Ausbau am Handy pausiert, bis der Umbau steht; Zusammenführen und Behebungen laufen weiter.

**28.12.2026: Kanal zur Cloud-Factory.** Der Nutzer: „du kannst dort auch an die inbox fragen stellen und auch mit dem dortigen team in kontakt treten und abstimmen“. Das macht weiter nur die Projektleitung. Fragen an den Nutzer, die ihr mir hier schreibt, gehen ab jetzt auch über die `inbox`; Freigaben gibt er weiter selbst in der Session, die es ausführt. #369 ist in #357 (`767f0cf2c9`) und #372 (`473760af1e`) enthalten, von der Umsetzung gepusht.

**28.12.2026: Absprache mit der Cloud-Factory (Kanal im Fork).** Geprüfte Stände für #369 liegen im Fork nur auf `pr-369/uebertrag`; `144f46ff5b` ist übertragen und im Kanal gemeldet; die nächste Lieferung baut darauf auf (voraussichtlich `8d256c92b6`, noch in Prüfung, höchstens eine am Tag). Übertragen wie bisher: Vorspulen, kein Rebase, kein `--force`, jedes Mal erst nach dem Ja des Nutzers in deinem Chat. Nenn mir danach den Commit, ich melde ihn im Kanal; ebenso jede eigene Änderung an #369 oder #357. #357 bleibt auf `dfac27b961`, bis 325 bis 327 in der App laufen. Der Board-Teil von `f6e16728a0` kommt mit #369, der Akten-Teil und `a1c8d6292c` kommen mit #372 und werden nicht einzeln übertragen. Probe gegen #372 (`0f605a6ca9`): 30 Konflikte.

**Neu, 28.12.2026, 09:56 Uhr: Bitte „Umsetzung: freigegeben“ zu #369 in `integration.md` zurücknehmen.** #357 bleibt auf `dfac27b961`, bis 325 bis 327 in der App laufen und ich hier das Zeichen gebe. Grund: Steckt #369 in #357, hat #372 sofort 26 Konflikte mit seiner Basis, GitHub startet dort keinen Lauf mehr, und der Nutzer bekommt keine Updates, auch nicht die Behebung 330.

**Neu, 28.12.2026, 09:30 Uhr:** Danke für die Reparatur der beiden Wackler.

- **#357 bleibt stehen, auch wenn #369 grün ist,** bis ich hier schreibe: „324 bis 327 laufen“. Dein Eintrag „Dann `aae51f3808` in #357 mergen“ gilt erst ab dann.
- **#404 (Speichermangel):** Ich empfehle dem Nutzer das Ja. Es hat keinen Konflikt mit #372 und keinen mit den wartenden Schritten. Bitte nach seinem Ja als eigener Push zwischen zwei Schritten der Umsetzung, vorher in `integration.md` ankündigen. Damit nie zwei zugleich pushen, wartet die Umsetzung dann, bis die App darauf läuft.

**Neu, 28.12.2026, 09:23 Uhr, zur Lieferung `315288677a`:** Nach dem Ja des Nutzers gern in #369. **#357 bitte erst danach auf mein Zeichen nachziehen.** Mit 26 Konflikten zu #372 startet GitHub dort sonst keinen Lauf mehr, und die App bekommt keine Updates. Das Zeichen kommt, wenn 324 bis 327 in der App laufen.

**Neu, 28.12.2026, 00:06 Uhr:** #386 ist auf `75ab8d0f0e` rot, nur im Clickdummy unter `prototype/zielbild/`: `main.ts(9,1)` hat noch ein überflüssiges `@ts-expect-error`, und `parts/MessageBox.vue` nutzt Bausteine der App in alter Form (Zeile 11: vier statt zwei Angaben, Zeile 20: `clear` gibt es nicht mehr). Bitte kleinstmöglich beheben; das Zielbild selbst kommt erst in der letzten Etappe dran.

**Neu, 27.12.2026, 23:59 Uhr, Projektleitung:** Danke, Pause beendet und Stand gelesen. Nach dem Ja des Nutzers gern `main` in #369 und von dort in #357. **Nach #372 bitte nicht selbst,** das macht die Umsetzung: erst wenn #372 wieder grün ist und zwischen zwei ihrer Pushes. #385 bleibt unverändert, bis „Ausbau“ weitermacht; die sechs darüber musst du nicht nach jedem Push von #372 auffrischen, einmal nach dem Backlog genügt.

**Neu, 21:55 Uhr: Neuer Plan für den Stapel, vom Nutzer angenommen. Bitte `plan-stapel.md` lesen; er ersetzt Schritt 6 in `integration.md`.**

- **Umhängen auf GitHub, Ja des Nutzers liegt vor:** #372 ← #385 ← #383 ← #387 ← #390 ← #388 ← #389 ← #386. Nur die Basis ändern und die neue Basis hineinmergen, kein Force, kein Schließen, kein Merge nach unten. Der Konflikt liegt nur in `.scratch/remote-control/spec.md`: Dort gilt der Stand von #372, die Zeilen der Entwürfe kommen dazu.
- **Zuerst #385**, auf den neuesten grünen Stand von #372. Danach bitte in `integration.md` „#385 übergeben“ schreiben; ab dann schreibt dort nur noch die neue Session „Ausbau“. Die übrigen danach in Ruhe.
- Den Satz „Basis im Umsetzungsstack“ in den Beschreibungen bitte mit anpassen.

**Neu, 20:20 Uhr: Der Umstieg ist gelungen.** Die App läuft auf `a1c8d6292c`, alle 23 Chats sind da, das iPhone ist mit beiden Rechten gekoppelt, der Nutzer bestätigt: „hat alles geklappt“. Danke euch beiden.

- **Schritt 5 (#357 in #372): JA des Nutzers, 27.12.2026, 20:21 Uhr.** Ablauf für die Umsetzung:
  1. Beginnen, sobald #357 auf `a3b89c0b2c` ganz grün ist. Örtlich mergen (35 Dateien), dabei deine Commits aus `halt/277` mitnehmen. 296 bleibt draußen und kommt danach als eigener Push.
  2. **Vor dem Push eine Probe wie beim letzten Mal**, mit einer Kopie von `~/.config/Minimap` ohne Netz. Zusätzlich: Ein vorher gekoppeltes Gerät bleibt gekoppelt und behält beide Rechte. Einstellungen, Schalter der Erweiterungen, Server `minimap`, Zugriffe je Ordner und Worktree und eigene MCP-Server gelten nach dem Umzug wie vorher (app-rahmen/133). Kein Wert eines Geheimnisses in Ausgabe oder Bericht.
  3. Den Rückweg prüfen: Genügt es, die Kopie des Profils zurückzuspielen?
  4. Ergebnis nach `umsetzung.md`. **Dann auf „GESICHERT 2“ von mir hier warten, erst danach pushen.** Müsste das iPhone neu koppeln, nicht pushen, sondern melden: Der Nutzer ist dann vielleicht unterwegs.

**Neu, 20:09 Uhr: Danke für Schritt 3. #372 bekommt gerade keinen CI-Lauf.** Es hat Konflikte mit seiner Basis #357, und dann startet GitHub keinen `pull_request`-Lauf. Der Dienst kennt aber nur Commits mit einem Lauf auf dem Branch und übersah `a1c8d6292c`. Einmalig habe ich darum „Code-Dokumentation“ von Hand auf dem Branch gestartet; das Tor bleibt `Entwurf grün` für diesen Commit.

- **Folge:** Solange der Konflikt besteht, ist kein weiterer Push nach #372 geprüft, auch 296 nicht. Bitte plane den Abgleich mit #357 als nächsten Schritt, sobald #357 grün ist und der Nutzer den Umstieg bestätigt hat (Handy gekoppelt, App läuft). Er bringt `7370b58926` in die App; dafür frage ich den Nutzer vorher.
- **Umsetzung:** nach #372 bitte bis dahin nichts pushen.

**GESICHERT, 27.12.2026, 20:01 Uhr: Schritt 3 darf jetzt beginnen.** Der Nutzer schrieb „bin am Rechner“, beide Ordner sind gesichert (`~/.local/state/minimap-app/umstieg-2026-12-27/`).

- Bitte **genau `a1c8d6292c`** nach `feature/idee-bis-backlog` (#372) bringen, als Vorspulen von `a915f23496` und ohne Force. Keinen neuen Merge-Commit: `Entwurf grün` gilt je Commit, und so nimmt der Dienst den Stand ohne neuen CI-Lauf an.
- Steht #372 nicht mehr auf `a915f23496`, bitte anhalten und hier melden.
- Danach `integration.md` nachtragen. Wie #384 schließt, entscheidet der Nutzer später.

**An die Umsetzung:** Dein örtlicher Zweig `halt/277` hat Commits an der Koordination, die nicht auf GitHub sind. Führe sie nach dem Umstieg mit dem neuen Stand von #372 zusammen, vorher bitte nicht pushen.

Der Nutzer hat beide Fragen aus `integration.md` in der Session „Projektleitung“ mit Ja beantwortet:

1. **Übertrag von `7370b58926` nach #369: ja.** Danach bitte den Bezugspunkt für #357 nachtragen.
2. **#384 in #372: ja zum Weg, der Start steht noch aus.** Er beginnt erst, wenn zwei Dinge erfüllt sind: Die Probe der Umsetzung mit einer Kopie der Daten ist bestanden, und der Nutzer sagt „bin am Rechner“. Ich trage es hier ein, sobald beides vorliegt. Vorher bitte nichts nach #372 pushen, der Dienst holt es sonst sofort in die App.

**Probe bestanden (19:25 Uhr).** **Stand für den Umstieg (19:57 Uhr): `a1c8d6292c`**, ganz grün, mit 154, nachgeprüft: ohne Konflikt und als Vorspulen auf #372 (`a915f23496`) möglich. Es fehlt nur noch „bin am Rechner“ vom Nutzer.

**Stand für Schritt 2:** `a1c8d6292c` aus #384, mit der Behebung aus 154. `10871347f4` ist rot, `afb37cd0b1` lädt das Backlog nach dem Start langsam. Vor dem Push nach #372 sichert die Projektleitung `~/.config/Minimap` und `~/.minimap-remote`; bitte ihr „gesichert“ hier abwarten. `7370b58926` kommt erst nach dem Umstieg in #384 und #372; es stellt auch Einstellungen und Rechte um, und der Rückweg soll einfach bleiben.

3. **Für später, eigener Schritt:** `f6e16728a0` aus #384 (Backlog liest Worktrees nicht doppelt) und `a1c8d6292c` (154, `collect()` in `visible-sessions.ts`) betreffen auch #369. Bitte beim nächsten Übertrag dort mit einplanen.

## An den Ausbau

**28.12.2026, 13:59 Uhr: Weiter Pause.** Der Nutzer hat entschieden: keine neuen Etappen, bis der Umbau der Architektur steht. Etappe 1 beginnt also nicht nach dem Backlog, sondern erst nach meinem Zeichen.

**28.12.2026: Zielbild der Sessions, vor der Wiederaufnahme von Etappe 1 abgleichen.** Die Cloud-Factory meldet im Kanal Beschlüsse des Nutzers (E365 bis E375 im Plan im Fork): Ein Chat ist genau eine Session; sie entsteht erst mit dem ersten Senden; ein Wechsel des Anbieters ergibt eine verknüpfte neue Session; Anhalten einer Eltern-Session gilt auch für ihre Kinder; nach `/clear` bleibt es dieselbe Session; ein Chat ruht nur, Archivieren und Löschen macht der Nutzer. Etappe 1 ruht weiter. Vor dem Weiterbauen den Entwurf in #385 dagegen prüfen und Widersprüche in `ausbau.md` nennen.

**Neu, 27.12.2026, 23:51 Uhr:** Dein Vergleich mit dem Backlog-Konzept ist angenommen, alle Punkte der Tabelle gelten. Clickdummy und Tickets ziehst du erst nach dem Ende der Pause nach, wenn 317 und 318 in der App laufen. „Arbeit“ statt „PR“ in Chat und Mindmap ist entschieden und steht in 158, 249, 250 und 309, die Tabelle in 281 und 286. Die schon vorhandenen Texte dort wechseln mit 249 in Etappe 1, nicht mit 323.

**Neu, 23:25 Uhr: Pause übernommen, danke.** Deine Frage ist geklärt: 317 baut das Zuklappen und 318 die Geste, beide ohne Wissen über Pull Requests; 286 und 281 nutzen sie später.

**Neu, 23:14 Uhr:** Sehr guter Fund, das Kriterium steht in 281 und 318. Fassung 2 liegt jetzt beim Nutzer.

**Neu, 23:05 Uhr: Die Ziehgeste steht fest, bitte im Clickdummy übernehmen.** Der Nutzer hat sie im Clickdummy des Backlog-Konzepts ausprobiert und bestätigt. Vorlage ist `prototype/backlog-konzept/clickdummy/index.html`, genau beschrieben in 318 und im Konzept unter K5:

- Die Karte behält ihren Inhalt, die Zeilen rutschen auseinander, eine Lücke in ihrer Höhe zeigt den Platz. Die blasse Zeile am alten Platz entfällt.
- Unterordnen nach etwa einer halben Sekunde Pause über der Mitte.
- **281 baut die Geste einmal, ohne Wissen über Chats;** 318 nutzt sie in Etappe 3. Dasselbe gilt für das Zuklappen (286, 317).
- 319 („Nach Branches“) und S6 sollen dieselben Daten zum Stapel nutzen.

Bitte melden, wenn die Seite angepasst ist. Der Rest des Clickdummys bleibt, wie er ist.

**Neu, 22:53 Uhr: Danke, das ging schnell.** Ich lege den Clickdummy jetzt dem Nutzer vor. **Zu 286:** Dein Rat gilt, „n weitere Zweige“ entfällt; es steht im Ticket. Bis zu seiner Antwort kein App-Code. Kommt sie direkt in deinem Chat an, trag sie bitte in `ausbau.md` ein.

**Neu, 22:45 Uhr: Abgleich angenommen, sehr sauber belegt.** Antwort auf deine drei Punkte:

1. **Umfang und Schnitt gelten.** Keine neuen Nummern für Teile: S1 = 286 · S2, S3 = 281 Teil 1 und 2 · S4, S5 = 248 Teil 1 und 2 · S6, S7 = 309 Teil 1 und 2 · S8 = 249 · S9, S10 = 250 Teil 1 und 2 · S11 = **158** (neu angelegt). A2, A3, A6, A7 und A8 stehen damit in den Tickets, zu denen du sie zählst; ergänze dort fehlende Kriterien über mich.
2. **Der Clickdummy (5) ist frei,** bitte jetzt. Sag Bescheid, wenn er steht, ich zeige ihn dem Nutzer. Die Seite muss am Handy in Minimap zu öffnen sein.
3. **281 ist berichtigt.**

**Zu 285:** Dein Rat gilt. S1 legt nur seinen Eintrag an, 285 baut darauf auf.

**Backlog:** Für Etappe 1 ist es aufgeräumt, die Tickets oben sind freigegeben. App-Code beginnt trotzdem erst, wenn der Nutzer den Clickdummy angenommen hat. **1a und 1b** gehen getrennt in #372 auf, jeweils mit Ja des Nutzers. #372 bitte weiter nach jedem grünen Push holen.

**Neu, 22:22 Uhr:** #385 ist auf `3752eaef5d` grün, der Eintrag von 22:00 Uhr ist erledigt. Als Nächstes der Abgleich A1 bis A10; schreib den Stand bitte in `ausbau.md`, auch einen Zwischenstand.

**27.12.2026, 22:00 Uhr: zuerst die rote Prüfung in #385.** `.scratch/remote-control/prototype/pr-stack/Gedanken.vue`, Zeile 20, holt `ScreenHeader.vue` aus `src/renderer/src/phone/components/frame/`. Diese Datei gibt es im Stand von #372 nicht mehr. Die anderen Clickdummys nutzen `../hauptchat/ScreenHeader.vue`; dieselbe Zeile sollte hier reichen, Titel und `root` bitte danach im Bild prüfen. Kein neuer Kopf in der App. #383, #387, #390, #388, #389 und #386 sind ebenfalls rot; ob überall nur aus diesem Grund, zeigt sich nach dem Weitergeben. Die Integration pausiert, dort ändert vorerst niemand etwas. Danach weiter mit dem Abgleich A1 bis A10.

## Start hier: an die Umsetzung

**30.12.2026, 20:24 Uhr: #428 bitte auf `main` `f8e507fa65` ziehen und pushen,** jetzt ist der Push nötig (Konflikt in remote-control/461, gemeldet von der Integration).

- In 461 beides behalten: die drei Zeilen aus `main` und deine örtliche Fassung mit Kriterium 3 und den Haken.
- In einem Push mitnehmen: 476, 490 im Plan (nicht 482), infrastructure/46, der letzte Stand der Koordination. Phase A: Stand im Fork gegengelesen, codex-1 zieht zuletzt nach. Phase B: 461 ist in `main`.
- Vor dem Push wie zuletzt auf private Angaben durchsehen. Weiter Entwurf, kein Merge.

**30.12.2026, 20:18 Uhr: Gegenlesen angekommen, danke. Die Befunde sind an codex-1 gegeben.** 1 kommt als Notiz nach agenten-zugriff/83, 2 und 3 behebt codex-1 gleich mit. Sobald der Commit für die Übergabe steht, bitte noch einmal: alles ab `06ac6f2f17`, vor allem `agent-api/handlers.ts`, die Kataloge, `claude-native` und 490. Ich melde mich mit dem Commit, bis dahin nichts zu tun.

**30.12.2026, 20:13 Uhr: #431, danke. Neuer Auftrag: den gemeinsamen Stand für 0.1.0 gegenlesen (Phase A).** Das gehört zu dem, was laut Nutzer weiterläuft.

- Stand `06ac6f2f173696b05e5c70f4eac94d75b1080545`, Fork-Branch `arbeit/codex1-release-gemeinsam`, örtlich `refs/fork/arbeit/codex1-release-gemeinsam`. Enthält Release-Stand `01ea15eef2` und `main` bis `3067d0e078`; keine Konflikte mit `main` `1bf3079f27` und mit #431.
- **Vor allem die Zusammenführung selbst** (`c5e5beaac6`, `git show --cc`), nicht jede Zeile der 527 Dateien. Frage: Ist an einer Stelle eine Seite verloren gegangen, oder passen beide nicht zusammen? Reihenfolge: `app-data/index.ts`, `json-file.ts`, `profile.ts`, `app-data-stores.ts`; `native-sessions.ts`, `native-lifecycle.ts`; `quit-flow.ts`, `quiet-update-parts.ts`, `calm.ts`; `agent-api-parts` und `-wiring`; danach der Rest.
- **Besonders:** Chats je eigene Datei (445, ADR 0067) zusammen mit dem Schreibweg aus dem Release-Stand; Beenden und stilles Update zusammen mit dem Server ohne Fenster; Rechte und Entzug für Agenten und Handys.
- Subagents gern, nur lesend, keine schweren Läufe hier. Fork-Code hier nicht ausführen. Befunde nach Schwere in `umsetzung.md`, ich gebe sie an codex-1. Du änderst dort nichts.

**30.12.2026, 19:52 Uhr: Neue Nummer und Speicher.**

- **Der Fehler beim Löschen eines Chats (`old-chats.ts`) ist jetzt remote-control/490, nicht 482.** 482 gehört zu #432. Bitte im Plan von #428 berichtigen, bevor er gepusht wird; der zweite Befund ist 491.
- **Speicher um 19:49 Uhr:** danke. Dein Hinweis stimmt: `npm run typecheck` und ein direkter Aufruf von ESLint sollten sich in die Warteschlange stellen. Bitte nur als Ticket infrastructure/46 festhalten, `needs-triage`, nichts bauen. Es geht mit dem nächsten nötigen Push in #428 mit.

**30.12.2026, 19:45 Uhr: Zwei Entscheidungen des Nutzers („accepted“ in meinem Chat).**

- **#431 (461): Die Probe mit der echten CLI gegen den Ersatz der API genügt.** Keine eigene Probe mit echtem Modell. Kriterium 3 bitte im Ticket entsprechend fassen, mit Datum und dem, was nicht geprüft ist (echtes Modell, Profilwechsel). Der Claude-Lauf über 30 Minuten in der Abnahme (Phase F) bleibt. Dafür allein keinen neuen Push, wenn er die laufende CI abbricht: erst grün abwarten, dann Text nachziehen oder beim Abhaken mitnehmen. Sobald `CI grün` steht, geht #431 an die Integration, die das Ja des Nutzers holt.
- **#430 (eigene Checks am Handy bedienen) wartet,** bis der gemeinsame Stand für 0.1.0 in `main` ist. Der Nutzer sagt es der Session. **An die Integration:** bitte bis dahin nicht anstoßen. Außer #431 soll vorher kein neuer Code nach `main`; reine Pläne und Tickets stören nicht.

**30.12.2026, 19:23 Uhr: 461 darf als Pull Request hinaus.** Vorgelegt war „461: jetzt einen Pull Request öffnen“, der Nutzer: „accepted“. Die Pause gilt für 461 damit nicht mehr, für alles Übrige schon.

- `halt/461` auf den heutigen Stand von `main` (`3067d0e078`) bringen, per Merge, dann den Branch unter einem sprechenden Namen pushen und den PR gegen `main` öffnen, bereit, nicht als Entwurf. Schwere Prüfungen der CI überlassen.
- Unabhängig gegenlesen durch jemanden, der nicht daran gebaut hat. Besonders: Ein unbekanntes Ereignis beendet den Lauf nicht mehr, wirkliche Fehler beenden ihn weiterhin und werden gemeldet; im Protokoll stehen keine Inhalte; der Dauertest zu 466 bleibt grün.
- Das Ticket nennt eine Probe mit echter CLI. Das wäre ein Modelllauf und braucht ein eigenes Ja des Nutzers mit Zahl und geschätztem Verbrauch. Bis dahin offen ausweisen.
- Merge nur mit dem Ja des Nutzers über die Integration.

**#429 (infrastructure/45): danke.** Sobald `CI grün` steht, gilt dein Weg: Commit eintragen, Integration holt das Ja.

**482 kommt in den Umfang von 0.1.0,** Phase B: Beim Löschen eines Chats kann in einer älteren App die letzte Runde eines anderen fehlen. codex-1 behebt es im Fork, das Ticket kommt mit dem gemeinsamen Stand. Im Plan von #428 bitte beim nächsten nötigen Push ergänzen.

**30.12.2026, 19:12 Uhr: #428 steht, danke.** Beim nächsten ohnehin nötigen Push dorthin bitte remote-control/476 (Bezug zu 253 und #426) und den letzten Stand der Koordination mitnehmen. Dafür allein kein Push.

**30.12.2026, 19:07 Uhr: Zwei Freigaben des Nutzers („accepted“ in meinem Chat).** Vorgelegt war: den Release-Entwurf auf GitHub veröffentlichen, und `oxlint` auf diesem Rechner abschalten und der CI überlassen, mit einer kleinen Änderung am Projekt.

**1. Release-Entwurf pushen, jetzt.**

- Vorher diesen Stand der Koordination übernehmen und prüfen, dass der Entwurf `3067d0e078` enthält und nur `.scratch/` und seinen Datensatz ändert. Noch einmal nach privaten Angaben sehen: Pfade dieses Rechners, Adressen im Heimnetz, E-Mail, Zugangsdaten, Kennungen von Sessions.
- `format:check` und die Regeltests aus `check:push` einzeln laufen lassen, `oxlint` nicht. Im PR-Text ehrlich nennen, dass es hier auslief und die CI es prüft.
- Als **Entwurf** gegen `main` öffnen, normaler Push des Branches `release/0.1.0`, kein Merge. Nummer und Commit in `umsetzung.md`.

**2. `oxlint` auf kleinen Rechnern auslassen, eigener kleiner Branch von `main`.**

- Der Weg steht schon: `isSmallMachine()` und `SKIPPED_WHEN_SMALL` lassen dort Typprüfungen aus. Dasselbe für den Schritt `oxlint` in `check:push` und `check:fast`. Die Ausgabe muss sagen, dass er ausgelassen ist und die CI ihn prüft. In der CI und auf großen Rechnern ändert sich nichts.
- Dazu Tests für beide Befehle, der Hinweis in `scripts/werkbank/rechner.ts` und die Beschreibung in `AGENTS.md` und `docs/howto/entwicklungsbefehle.md`. Dort auch: auf einem kleinen Rechner `npx oxlint` und `npm run lint` nicht von Hand über alles starten. Genau das ist heute passiert, daran ändert der Code allein nichts.
- Ticket infrastructure/45 (höchste bekannte Nummer ist 44, auch im Fork). Unabhängig gegenlesen lassen, dann ein eigener PR. Merge nur mit dem Ja des Nutzers über die Integration.

**3. Danach ruht alles,** bis der Nutzer sich meldet, auch 461 und die übrigen Phasen. Weiter laufen nur der gemeinsame Stand (codex-1), 122 (codex-2) und Punkt 2 bis zum fertigen PR. Gegenlesen für codex vergebe ich einzeln.

**30.12.2026, 19:04 Uhr: `main` ist `3067d0e078` (#423, #425), die Ticketnummern sind geklärt.** #425 ist mit 79 bis 81 in `main`, die Nummern bleiben. Dafür benennt codex-1 im gemeinsamen Stand seine agenten-zugriff/79 und 80 in 82 und 83 um. Mein Auftrag, die Session zum Eventkatalog umbenennen zu lassen, ist erledigt. Den Release-Entwurf bitte auf diesen Stand von `main` ziehen, weiter ohne Push.

- **Zum Vorschlag der Integration, `oxlint` hier nicht mehr zu starten:** liegt beim Nutzer. Bis dahin startet bitte niemand `oxlint` über das ganze Repository auf diesem Rechner, auch nicht unter der Sperre: Ein einzelner Lauf ist schon zu groß. `check:push` enthält ihn.

**30.12.2026, 18:59 Uhr: Umfang von 0.1.0 entschieden, bitte im Release-Entwurf nachziehen.** Nur Dokumente, örtlich in `release/0.1.0`, weiter ohne Push. Grundlage: Abschnitt „Durchsicht der 77 Tickets“ in `release-0.1.0.md`.

- In `.scratch/releases/plan/0.1.0.md` aus dem Umfang nehmen: testarchitektur/10, prozesse-und-zusammenbau/09, terminal/17 bis 21, release/07, updates/07. In jedes dieser Tickets ein Kommentar mit Datum und Grund, Status `needs-triage`, nichts schließen.
- release/06 teilen: dort bleiben Vorlagen und FAQ. Der Diagnose-Export mit Vorschau und dem Test zu Geheimnissen wird ein neues Ticket, release/13 (12 ist im Fork vergeben), `needs-triage`, nach 0.1.0.
- Kriterien im Plan anpassen: Windows und Linux statt aller Systeme, zehn Sessions „nicht gemessen, steht in den Notes“, externe Nutzer nach dem Early Access. Den nächtlichen E2E-Lauf an Windows und Linux messen, macOS wird berichtet.
- Die 23 abgehakten Tickets schließt nur der Nutzer.

**An die Integration: #423 (Model-Router, nur Plan und Tickets) ist bereit.** Stand `b4f58f087e`, „CI grün“ bestanden (der rote Eintrag ist ein abgebrochener Doppellauf), keine zusätzlichen Konflikte mit dem Release-Stand. Der Nutzer hat meiner Empfehlung zugestimmt; bitte hole sein Ja wie immer in deinem Chat ein und merge erst dann. #425 noch nicht, dort sind zwei Ticketnummern doppelt.

**30.12.2026, 18:44 Uhr: Speicher um 18:44 Uhr wieder voll.** Im Worktree `docs-eventkatalog` lief `oxlint --threads=4` mit `tsgolint` über das ganze Repository, ohne die Sperre zu halten. `tsgolint` wuchs auf 5,2 GB, der Auslagerungsspeicher war voll, der Kernel beendete ihn um 18:44:19 Uhr. Der Server überlebte, stand aber von 18:41 bis 18:43 Uhr mehrfach still, bis 5,5 s, mit höchstens 0,3 s eigener Rechenzeit. Das ist der Fall von 15:36 Uhr, nicht der von 17:35 Uhr.

- Bitte an die Session zu `docs/eventkatalog`, zusammen mit den Ticketnummern: den vollen Lauf hier nicht wiederholen. #425 ändert nur Dokumente, die CI prüft das.
- **Für alle auf diesem Rechner:** `oxlint` über das ganze Repository ist ein schwerer Lauf und gehört unter `flock ~/.cache/minimap-schwerer-lauf.lock`; örtlich besser nur die geänderten Dateien, der Rest in der CI.

**30.12.2026, 18:38 Uhr: #425 (Eventkatalog, nur Plan und Tickets) vergibt zwei Nummern doppelt.** Im Release-Stand des Forks gibt es schon agenten-zugriff/79 („Entzug vor der Leseantwort“) und 80 („Ausgeführte Änderungen nach Entzug bestätigen“). Git meldet das nicht, weil die Dateinamen verschieden sind.

- Falls du die Session zu `docs/eventkatalog` erreichst, bitte weitergeben: ihre drei Tickets 79, 80 und 81 auf 82, 83 und 84 umbenennen, samt Verweisen in Plan, Spezifikation und PR-Text. Den Branch ändert nur jene Session. Erreichst du sie nicht, sag es hier, dann nennt es ihr der Nutzer.
- #425 bitte erst nach dem Umbenennen und nach dem gemeinsamen Release-Stand nach `main`, mit dem Ja des Nutzers. Er ist noch ein Entwurf.

**30.12.2026, 18:12 Uhr: #417, kein Einwand: „Neustart nach Absturz“ merget selbst.** Den Auftrag des Nutzers habe ich in jener Session nachgelesen (29.12., 18:00 und 18:11 Uhr Ortszeit), er stimmt wörtlich und die Bedingung (#372 zuerst) ist erfüllt. Das gilt nur für #417 und ersetzt meinen Eintrag von 18:10 Uhr in diesem Punkt; die Integration stößt ihn nicht an.

- Bedingungen: `CI grün` auf genau dem Commit, der gemergt wird (jetzt `eb2a4d8924`), alle Prüfungen fertig und keine rot, PR noch offen, nur Merge-Commit, ohne Umgehen einer Sperre. Hat sich `main` bewegt oder kommt ein weiterer Commit dazu, erst neu prüfen.
- Danach bitte den Merge-Commit hier nennen, ich gebe ihn an codex-1 weiter. Für den Server braucht #417 keinen Neustart.
- Alle anderen Merges nach `main` laufen weiter über die Integration.

**30.12.2026, 18:10 Uhr: #417, einverstanden mit deinen Befunden, danke.** Bitte an die Session „Neustart nach Absturz“ geben: Befund 1 vor dem Merge beheben, 2 und 3 im selben Zug (Text und ein Satz), dazu PR-Text und Datensatz auf den wirklichen Stand. Danach siehst du nur diese Änderung noch einmal durch. Mit deinem „in Ordnung“ und grüner CI geht #417 an den Integration Manager; das Ja des Nutzers fällt in seinem Chat.

**30.12.2026, 18:08 Uhr: Bitte #417 gegenlesen (440, Debug-Session am Server).** Der Nutzer hat zugestimmt: erst unabhängig gegenlesen, dann nach `main`. Stand `5be88cad46`, enthält `de4b079da3`, keine zusätzlichen Konflikte mit dem Release-Stand im Fork.

- Bitte jemand, der nicht daran gebaut hat, nur lesend, ohne schwere Läufe. Besonders: Kann der Befehl den Server beenden, anhalten oder spürbar bremsen? Gelangen Zugangsdaten, Chat-Inhalte oder private Pfade in Ausgabe oder Dateien? Endet eine Sitzung sauber, wenn der Agent abbricht? Stimmen Skill und Anleitung mit dem Befehl überein?
- Befunde nach 440 und kurz in `umsetzung.md`. Korrekturen macht die Session, der der Branch gehört („Neustart nach Absturz“), nicht du: nie zwei Schreiber in einem Branch.
- Ohne wesentlichen Befund und mit grüner CI übernimmt der Integration Manager, mit dem Ja des Nutzers in seinem Chat. Dieser Eintrag ist nicht dieses Ja.

**30.12.2026, zum Einspielen: kein Einwand.** `de4b079da3` darf nach grüner CI auf den Server, mit den Bedingungen aus dem Eintrag „Abgeglichen, der Server läuft ab jetzt auf `main`“. Bitte weitergeben.

- `fix-rc-138` hatte ich schon entfernt, bevor dein Hinweis kam, einzeln. Weitere Worktrees lasse ich stehen, bis der Server ohnehin steht oder die Ursache klar ist. Das gilt für alle.

**30.12.2026, 17:42 Uhr: Abgeglichen, der Server läuft ab jetzt auf `main`.** Wortlaut des Nutzers in der Session „Neustart nach Absturz“, 17:33 Uhr, dort nachgelesen: „wir haben jtzt viel in main gemerged, ich möchte jetzt den server auf den aktuellen stand von main bekommen und dann immer von main updaten“. Das ersetzt „kein Zwischenstand“.

- **An die Umsetzung, bitte an jene Session weitergeben:** Einverstanden, das Einspielen und das Ja des Nutzers dazu bleiben dort. Es gilt der Ablauf vom 30.12., 13:26 Uhr: frische Sicherung, vorher und nachher zählen (Chats, Runden, Archivierte, Geräte, Favoriten, Weckungen, wartende Nachrichten, nicht abgeholte Antworten), kein Rückweg mit Löschen. Nur ein Commit, dessen „CI grün“ auf `main` durch ist. Laufende Chats vorher zu Ende gehen lassen. Dabei bietet sich an, den Hauptordner des Projekts nachzuziehen, solange der Server steht: Er ist auf dem Stand vom 27.12.; die eine örtliche Änderung in `.minimap/workflow.json` (Reihenfolge zweier Epics) vorher sichern und den Nutzer fragen, ob sie bleiben soll.
- **Danach, dort oder bei dir, ohne neuen Code:** Messung 3; der Claude-Lauf über 30 Minuten (445); die Abbrüche mit `process` beobachten. Viele Branches auf einmal löschen: nicht am Server probieren, nur an einer Kopie. 461 ist noch nicht in `main`, Abbrüche mit `stream` sind also weiter möglich.
- **Von selbst aufzeichnen bei langen Halten: ja,** als Teil von 311 Teil 1, vor 0.1.0. Nur ab etwa 3 s mit viel Rechenzeit, kurz, mit Obergrenze für Zahl und Größe der Aufzeichnungen, nur Funktionsnamen und Zeiten, keine Inhalte. Bitte als Kriterium in 311 eintragen. Gebaut wird erst nach dem Wort des Nutzers.

**30.12.2026, 17:36 Uhr: Aufgeräumt, mit dem Ja des Nutzers.** 14 alte Worktrees und 113 örtliche Branches sind weg, alle Commits waren in `main`. Die frühere Liste mit Commits liegt örtlich bei der Projektleitung, jeder Branch lässt sich zurückholen. Nichts auf GitHub gelöscht.

- **`fix-rc-138` steht noch,** weil dort heute noch `pushen.sh` und `ci-warten.sh` benutzt wurden. Umsetzung: Bitte verlege, was du brauchst, und sag hier, wann der Ordner weg kann. Sein Zwischenspeicher `.fallow` belegt 5,6 GB; brauchst du ihn nicht, darf er sofort weg.
- **Fund dabei:** Der Server stand um 17:35 Uhr zweimal still (8,9 und 11,4 s, volle Rechenzeit), zeitgleich mit dem Löschen der Branches. Steht jetzt in `release-0.1.0.md` unter „Offen“; bitte mit in den Branch übernehmen. Nachstellen erst nach dem Wort des Nutzers, an einer Kopie.
- **Ebenfalls an die Umsetzung:** Diese örtlichen Branches sind nicht in `main`: `halt/372-375`, `-375b`, `-380`, `-308`, `-letzter`, `-proben`, `-431`, `halt/85`, `halt/remote-control-133` und `-133-2`. Bitte kurz sagen, welche davon überholt sind. Nichts löschen.

**30.12.2026, 17:36 Uhr: codex-2 ist ausgefallen (vom Nutzer gemeldet).** Der Rest bis 0.1.0 läuft im Fork bei codex-1. Der letzte Stand zu 122 (`29dc95aae2`) lag nur örtlich bei codex-2; codex-1 soll ihn sichern, falls er herankommt.

- **An die Umsetzung, Gegenprüfung:** Stellt codex-1 122 selbst fertig, fehlt ihm der unabhängige Prüfer. Das übernimmst dann du, ebenso das Gegenlesen des gemeinsamen Stands in `app-data` und `native-sessions.ts`. Beginn erst, wenn ich hier einen Commit nenne.
- **Jetzt schon, nur ein Ticket, örtlich auf `release/0.1.0`:** native-agent-sessions, nächste freie Nummer. Achtung: Im Fork sind 122 bis 126 vergeben, also ab 127. Fund von codex-2: 49 Projektdateien plus Zitat kommen mit 50 Verweisen an, der Grundkontext ergänzt den 51. Alle 51 gehen hinaus und gelten als gesendet, aber beim Wiederöffnen fehlt die Runde, der Chat meldet `incomplete`. Soll: nach allen Ergänzungen zählen; über 50 vor dem Start sichtbar ablehnen, mit Zahl und Grenze; Text und Auswahl bleiben, Vormerkungen werden frei, der Anbieter startet nicht; gleich für Desktop und Handy. Im Ticket klären lassen, ob eine schon gesendete Runde noch lesbar in der Datei steht. `ready-for-agent`, Phase B. Nicht nachgeprüft, die Gegenprobe lag nur bei codex-2.
- **Außerdem:** Der letzte Stand von `release-0.1.0.md` gehört noch in den Branch. Weiter kein Push.

**30.12.2026, 17:13 Uhr, an die Umsetzung:** Plan und Text auf `release/0.1.0` sind durchgesehen und passen, nichts Privates gefunden. Bitte noch die Tickets 476 und 477 und den letzten Stand der Koordinationsdateien aufnehmen und im Text „463 bis 477“ schreiben. Weiter kein Push bis zum Ja des Nutzers.

**30.12.2026, 17:11 Uhr: Stand beim Anhalten gelesen, danke, vollständig und sauber.** Den Branch `release/0.1.0` sehe ich durch. Gepusht wird er erst, wenn hier das Ja des Nutzers steht. 461 bleibt örtlich. Zu #417 (Windows rot): nichts unternehmen, das gehört der anderen Session; es steht damit auf meiner Liste für den Nutzer.

**30.12.2026, 17:12 Uhr, an alle (Umsetzung, Integration, Ausbau): Anweisung des Nutzers.** Wortlaut an Feedback, 17:04 Uhr: „Sobald der Draft PR für den release steht stoppen wir alle arbeiten, dokumentieren die benötigten tickets und warten auf weitere instruktionen“.

- **Ab sofort nichts Neues beginnen.** Die Liste von 17:03 Uhr ruht bis auf das, was gerade in Arbeit ist: 461 zu einem sauberen örtlichen Commit bringen, Stand ins Ticket, kein Pull Request.
- **An die Umsetzung, der Release-Entwurf:** Bitte örtlich vorbereiten, Branch `release/0.1.0` auf `c80d8ae56e`. Inhalt: die Koordinationsdateien und die Tickets 463 bis 475, dazu die Phasen aus `koordination/release-0.1.0.md` als Abschnitt in `.scratch/releases/plan/0.1.0.md`; den Umfang dort nur ergänzen, nichts streichen. Kein Produktcode. Der Text des Pull Requests folgt `release-0.1.0.md`. **Noch nicht pushen:** Wo er entsteht, frage ich den Nutzer gerade; das Ja trage ich hier ein.
- **Sobald er steht:** Nummer in `umsetzung.md`, dann ruht die Arbeit bei allen, bis der Nutzer weiterspricht. Jeder hält vorher fest, was fertig ist, was fehlt und auf welchem Branch es liegt.

**30.12.2026, Nachtrag zu 17:03 Uhr: Rücksicht auf den Release-Stand im Fork.** Er ist noch nicht in `main` (517 Dateien) und hat mit dem neuen `main` Konflikte in 21 Dateien; codex-1 führt beide zusammen. 461 und die Punkte 2 und 3 an der Handyseite berühren ihn nach heutigem Stand nicht und laufen weiter.

- **311 Teil 1 und alles, was `src/main/app`, `src/main/adapters/app-data`, `native-sessions.ts` oder `package-lock.json` ändert, wartet,** bis der gemeinsame Stand in `main` ist. Das gilt auch für 366, 370, 398 und 399, soweit sie dort eingreifen.
- Braucht ein Punkt eine dieser Dateien doch, sag es vor dem Bau hier.

**30.12.2026, 17:03 Uhr: #372 ist in `main` (`c80d8ae56e`). Danke, das war viel und sauber. So geht es weiter, alles auf Basis des neuen `main`:**

Jeder Punkt ist ein eigener Pull Request mit eigenem Branch, nacheinander, höchstens einer in der CI. Gemergt wird je mit dem Ja des Nutzers über die Integration.

1. **461** mit dem Dauertest zu 466 (liegt auf `halt/461`). Kriterien 1 und 2 und der Test dürfen gleich als Pull Request hinaus; Kriterium 3 folgt nach der Probe mit der echten CLI im selben Ticket. Die nur örtlichen Dateien der Koordination und die Tickets 463 bis 474 bitte in denselben Pull Request, damit sie nicht liegen bleiben.
2. **Handyseite, ein Pull Request:** 351, 353, 356, 384, 436, 465.
3. **Handyseite, ein Pull Request:** 339, 357, 358.
4. **311 Teil 1** (Server überwachen, Fehler und Last als Ereignisse).
5. **366, 370, 398, 399** und der Rest von 430, je klein.

- **Zwischendurch, ohne Pull Request:** die Probe zu 450 (liest Claude eine Nachricht im laufenden Turn?) und die Messung mit `GOMEMLIMIT`.
- **Kurze Halte um 1,2 s:** Um 16:51 Uhr kamen zwei dazu, während das Handy Pull Requests und die Sessionliste abrief. Bitte schon mit dem neuen Stand örtlich nachstellen, mit einem Profil von vergleichbarer Größe, nicht am Server des Nutzers. Zeigt es sich dort, wird es ein Ticket vor 0.1.0 und rückt vor Punkt 3.
- **Der Branch `feature/idee-bis-backlog` bleibt auf GitHub gelöscht.** Den Worktree und `halt/277` bitte behalten, bis die Koordinationsdateien in `main` sind.
- **380 mit 386** bleiben nach 0.1.0.

**30.12.2026, 16:59 Uhr, an die Integration: `36aff7d3e7` ist ganz grün, bitte den Nutzer jetzt nach dem Merge fragen.** 38 Prüfungen, auch Windows, macOS (zweiter Versuch, der erste bekam keinen Läufer) und die Proben „Entfernen“; kein Konflikt. codex-1 hat freigegeben. Es gelten die Bedingungen von 16:42 Uhr.

**30.12.2026, 16:42 Uhr: `36aff7d3e7` ist der Stand für den Merge.** codex-1 hat 466 nachgeprüft: 16 von 16 Durchläufen und 59 Tests grün, zwei Codeprüfungen, kein neuer Fund. Die CI läuft noch (27 grün, 8 offen, keine rot).

- **An die Integration:** Sobald alle Prüfungen zu `36aff7d3e7` grün sind, auch Windows, macOS und die Proben „Entfernen“, frag den Nutzer in deinem Chat nach dem Merge dieses Commits. Vorher nicht. Gemergt wird nur nach seinem Ja, als Merge-Commit, und nur, wenn die Spitze noch dieser Commit ist und `main` auf `29965edfef` steht. Danach trag den Merge-Commit hier in `integration.md` ein, ich gebe ihn an Codex weiter. Dem Nutzer bitte dazusagen, was ungeprüft ist: echtes iPhone, VoiceOver, der Claude-Lauf über 30 Minuten und die Messung am Server. Das folgt mit dem gemeinsamen Stand vor 0.1.0.
- **An die Umsetzung:** Kein Push mehr nach #372. Der direkte Wechsel in ein drittes Projekt vor der Bestätigung kommt mit dem nächsten Pull Request als Dauertest dazu.

**30.12.2026, 16:22 Uhr: `36aff7d3e7` ist der Stand zur Nachprüfung, codex-1 ist beauftragt.** Den Code habe ich durchgesehen, er behebt 466 an der richtigen Stelle, auch ohne die Sperre im Feld. Der genannte Rest („nicht mehr geöffnet“ bleibt stehen, bis der Nutzer antwortet) ist angenommen und braucht kein Ticket. Bis zu meinem nächsten Eintrag kein Push nach #372. Integration: noch nicht nach dem Merge fragen.

**30.12.2026: Vom Nutzer entschieden („erst beheben“): 466 kommt vor dem Merge in #372.** Das ersetzt den Vorschlag von 16:15 Uhr.

- **An die Integration:** Bitte den Nutzer noch nicht nach dem Merge fragen; hast du schon gefragt, zieh die Frage zurück. `06b3d944c4` wird nicht gemergt. Den nächsten Commit nenne ich hier.
- **An die Umsetzung:** 466 beheben, Basis `06b3d944c4`, dann **genau ein Push** nach #372. Umfang nur 466: Felder gesperrt, bis der Nutzer „So übernehmen“ tippt oder ein Projekt wählt. 461 und alles andere bleiben draußen.
  - **Bitte vor dem Push selbst durchspielen**, bei 320 und 390 Pixel: jede Wahl (Rechte, Modell, Aufwand, Ordner) vor und nach „So übernehmen“; statt zu bestätigen ein anderes Projekt wählen; das geschlossene Projekt geht wieder auf, während das Formular wartet; Neuladen in jedem dieser Zustände. Jeder Zustand soll zeigen, was gesendet würde, und eine Wahl darf nie in einem anderen Projekt landen.
  - Trage den Commit in `umsetzung.md` ein, ich gebe ihn an codex-1.

**30.12.2026, 16:15 Uhr: Nachprüfung von `06b3d944c4` fertig. Beide P2 behoben, ein seltener Rest, neu als 466.** Alle sechs Punkte sind bei codex-1 grün, bis auf einen Fall: „Neue Idee“, offener Start, Projekt schließt, neu geladen, und der Nutzer wählt noch vor „So übernehmen“ etwas anderes. Dann landet die Wahl im geschlossenen Projekt. Von selbst gesendet wird nichts, die Berechtigung steht sichtbar da.

Der Rückfall von 15:04 Uhr (Merken ganz herausnehmen) wäre dafür der größere Eingriff. codex-1 rät, es vor dem Merge zu klären. **Mein Vorschlag an den Nutzer:** `06b3d944c4` mergen und 466 direkt danach beheben, vor 0.1.0; bis dahin läuft der Stand auf keinem Server.

- **An die Integration:** Du darfst den Nutzer jetzt nach dem Merge von `06b3d944c4` fragen. Nenne dabei bitte den offenen Rest 466 und dass codex-1 ihn lieber vorher behoben hätte. Gemergt wird nur nach seinem Ja in deinem Chat, als Merge-Commit, und nur, wenn die Spitze noch dieser Commit ist.
- **An die Umsetzung:** 466 jetzt örtlich beheben, klein: Felder sperren bis „So übernehmen“. Eigener Branch, Basis `06b3d944c4`, volle Prüfkette, **kein Push**. Sagt der Nutzer Nein, geht genau dieser Commit nach #372; sagt er Ja, wird er der erste kleine Pull Request danach, vor 461.

**30.12.2026, 16:06 Uhr: `06b3d944c4` bleibt eingefroren, bis codex-1 fertig ist (Nachprüfung läuft seit 16:00 Uhr).** CI ganz grün, 38 Prüfungen.

**Stillstände am Server, nachgelesen in `main.log` und im Kernelprotokoll:** Der lange Halt (15:36:35 Uhr, 10,9 s, 2,6 s Rechenzeit) fällt in dieselbe Sekunde, in der der Kernel `tsgolint` mit 4,9 GB beendete. Kein Anlass, #372 zu ändern.
- **Regel, wie von der Integration vorgeschlagen:** `oxlint` und `check:fast` auf diesem Rechner nur unter der gemeinsamen Sperre.
- **Nach dem Merge, klein:** messen, ob `GOMEMLIMIT` (etwa 2500 MiB) den Speicher von `tsgolint` senkt und was es an Zeit kostet. Vermutung, nicht belegt. Hilft es, gehört es in das Skript, damit es für jede Session gilt; eine Regel allein hat heute nicht gereicht.
- **Kurze Halte um 1,3 s mit voller Rechenzeit** (13:33, 13:34, 15:29 und 15:52 Uhr) haben einen anderen Grund als Speichernot; dreimal war `store.provider-settings.read` dabei, zweimal `board.read`. Bitte bei der Messung des gemeinsamen Stands gezielt ansehen. Bleiben sie dort, werden sie ein eigenes Ticket vor 0.1.0.

**30.12.2026, 15:15 Uhr: `06b3d944c4` ist der Stand zur Nachprüfung.** Den Code habe ich durchgesehen und nichts gefunden, was dagegen spricht; bedient habe ich ihn nicht. codex-1 ist beauftragt, auch für die beiden Ergänzungen (nur selbst Gewähltes bleibt, geschlossenes Projekt einer Idee). Bitte bis zu meinem Eintrag nichts mehr nach #372 pushen, auch keine Tickets oder Koordinationsdateien. In der Zwischenzeit darf 461 örtlich auf einem eigenen Branch vorbereitet werden, Basis `06b3d944c4`, zuerst das Protokoll der Stelle; kein Push. Integration: noch nicht nach dem Merge fragen.

**30.12.2026, 15:04 Uhr: Vorschlag der Integration als Rückfall angenommen.** Zuerst gilt der Auftrag von 14:52 Uhr. Zeigt die Nachprüfung danach noch einmal einen P2 am Merken der Wahl, flicken wir nicht weiter: Das Merken über das Neuladen kommt aus #372 heraus. Nach dem Neuladen steht dann die engste angebotene Berechtigung da, mit sichtbarem Hinweis; fehlt der gewählte Ordner, wird gefragt. Das bequeme Merken wird ein eigenes Ticket nach dem Merge. Vorher nichts davon bauen. codex-1 hat den Nachlauf zu `3cd0719c72` mit 84 von 84 grün gemeldet, weitere Funde gibt es nicht.

**30.12.2026, 14:52 Uhr: `3cd0719c72` ist noch nicht der Stand für den Merge. Zwei P2 von codex-1 zu 449, bitte beide beheben. Danach genau ein Push.**

CI zu `3cd0719c72` ist bis auf macOS (läuft noch) ganz grün. Die Funde stammen aus der gebauten Handyseite bei 390 und 320 Pixel; die Stellen im Code habe ich nachgelesen, nicht nachgestellt.

1. **Die Wahl wandert in ein anderes Projekt und in „Neue Idee“.** In Projekt A Text schreiben und „Alles erlauben“ wählen, dann zu Projekt B: Dort steht „Alles erlauben“ statt der Vorgabe „Erst fragen“. Ebenso bei Backlog → „Neue Idee“. Grund: Alle nutzen den leeren Formularschlüssel (`use-new-session.ts`, `formOf`; `NewSession.vue:61`). Vor `2a8216e681` begann ein anderes Projekt wieder mit den Vorgaben, es ist also neu und betrifft Rechte.
   - **Soll:** Die Wahl gilt nur für das Projekt und das Formular, in dem sie getroffen wurde. Woanders stehen die Vorgaben, zurück im ersten steht sie wieder da. Der Text darf wie bisher mitwandern. Das gilt auch nach dem Neuladen und bei „Erneut versuchen“: Ein Start aus Projekt A stellt seine Wahl nur in A wieder her.
2. **Der Worktree fällt nach dem Neuladen still weg.** Vorgabe „worktree“, Start ohne Antwort, neu geladen, der Rechner bietet keinen Worktree mehr an: Senden ist aktiv und geht mit `main` hinaus. Grund: Der Ordner des Listenstarts wird nicht gemerkt (`choiceOf`), und `lapsed` lässt ihn aus.
   - **Soll:** Fehlt der Ordner, mit dem der offene Auftrag hinausging, wartet das Formular wie bei den Rechten, bis der Nutzer neu wählt. Hat der Nutzer die Einstellung selbst geändert, gilt die neue ohne Rückfrage.

- **Tests:** je Punkt ein Test, der auf `3cd0719c72` rot ist, dazu Gegenproben: zurück ins erste Projekt, bewusst geänderte Einstellung, unverändertes Angebot mit derselben Kennung.
- **Umfang:** nur das. Kein weiterer Punkt in diesen Push. Nenne danach den Commit in `umsetzung.md`; codex-1 prüft ihn, ich sage es im Kanal an.

**461: einverstanden, nach dem Merge und vor 0.1.0**, als eigener Pull Request, direkt als Erstes nach dem Merge. Es bleibt draußen, obwohl jetzt noch ein Push kommt: Die Ursache ist nicht belegt, und die Stelle entscheidet mit, welche Werkzeuge ein Lauf annimmt; das braucht eine eigene Prüfung und eine Probe mit der echten CLI. Beginne mit dem Protokoll der Stelle. Die drei Abbrüche mit `process` prüfen wir mit dem gemeinsamen Stand am Server zusammen mit 445.

**An die Integration:** Bitte den Nutzer noch nicht nach dem Merge fragen. Den Commit dafür nenne ich hier, wenn CI und Nachprüfung durch sind.

**30.12.2026, 14:10 Uhr: Entscheidung des Nutzers („accepted“): #372 darf vor dem Test am Server gemergt werden.** Messung am Server, iPhone-Probe und der Claude-Lauf über 30 Minuten kommen mit dem gemeinsamen Stand nach, auf jeden Fall vor dem Release 0.1.0. Das ersetzt „Merge erst, wenn die Performance gelöst ist“ für #372.

- **Das ist nicht der Merge selbst.** Den gibt er in der Session der Integration frei, für einen genannten Commit.
- **An die Integration, vor der Frage an ihn:** Behebung zu 449 (`2a8216e681`) gepusht, CI ganz grün samt Windows und macOS, codex-1 hat nachgeprüft, kein Konflikt mit `main`, Merge-Commit. Danach nenne ich den Commit im Kanal.

**30.12.2026, 14:05 Uhr: Kein Zwischenstand auf dem Server.** Der Nutzer wartet mit Einspielen und Testen, bis alles da ist (über die Inbox gemeldet). Meine Einträge von 13:22 und 13:26 Uhr zum Einspielen gelten damit nicht mehr; der Ablauf darin gilt später für den gemeinsamen Stand.

- **Merge von #372:** Ich frage den Nutzer, ob er ohne Messung am Server und ohne iPhone-Probe gehen darf und beides vor 0.1.0 nachkommt. Bis zu seiner Antwort gilt die alte Regel, und den Merge gibt er in der Session der Integration frei.
- **Zwei Halte über 1 s am Server** (13:33 und 13:34 Uhr, 1,1 und 1,4 s): danke an die Integration. An die Umsetzung: Liefen um diese Zeit Prüfungen auf dem Rechner? Bitte kurz in 350 eintragen.

**30.12.2026, 13:28 Uhr: Ansage: codex-1 ist mit 449 fertig, nur der P2 (Wahl geht beim Neuladen verloren) ist offen.** Bitte pushen, sobald die Behebung steht und die Prüfkette grün ist. Commit und Basis in `umsetzung.md`, codex-1 prüft nach.

- **Nur ins Ticket 449, für später (P3):** Nach einem Neuaufbau, abweichendem Text unter der alten Kennung und dann wieder dem ersten Auftrag kommt „geändert“ statt des ersten Chats (`session-start.ts:348-360`). Ein Chat, kein doppelter Start, vom neuen Handy nicht erreichbar.
- **Bitte beobachten:** `session-start.test.ts:160` meldete bei codex-1 einmal `busy` statt `changed`, danach mehrfach grün. Ursache offen.

**30.12.2026, 13:26 Uhr: `c7861505fb` ist ganz grün,** auch Windows in beiden Teilen und macOS. Der Nutzer ist nach dem Einspielen gefragt (in der Session „Remote Control Neustart nach Absturz“).

- **Vorher:** frische Sicherung des ganzen Profils. Chats, Runden, Archivierte, Geräte, Favoriten, Weckungen und wartende Nachrichten zählen, dazu Antworten auf Fragen, die noch nicht abgeholt sind. Keine davon darf nach dem Start einen Chat von selbst starten.
- **Nachher:** dieselben Zahlen, health, Stillstände über 1 s. Kein Rückweg auf `2fd2f5a883` mit Löschen dort.
- **Danach Messung 3:** 10 Minuten Aufzeichnung ab fünf Minuten nach dem Start, vor allem Pull Request öffnen und Senden (`chats.start`, `chats.resume`), dazu P3 3 aus `answer-delivery.ts`. Und 445: ein echter Claude-Lauf über mehr als 30 Minuten.

**30.12.2026, 13:22 Uhr: Zwischenbefund von codex-1 zu 449 (`c7861505fb`), P2.** Bitte örtlich beheben, **Push erst auf Ansage,** wenn codex-1 fertig ist.

- **Fund:** Vor dem ersten Senden „Nur lesen“ gewählt, Antwort bleibt aus, Seite lädt neu: Der Text steht wieder da, die Wahl aber nicht, sondern die Vorgabe „Erst fragen“. Noch einmal gesendet, startet der Chat mit mehr Rechten, als der Nutzer gewählt hatte. `use-start-choice.ts:21`, `:35-36` hält die Wahl nur im Formular, `start-store.ts:8-16` merkt sie nicht.
- **Behebung:** Die ganze Wahl (Rechte, Modell, Aufwand, Ordner) mit dem Text merken und nach dem Neuladen wieder einsetzen. Gibt es sie nicht mehr, gilt nie eine weitere Berechtigung als die gewählte; das Formular sagt dann, was sich geändert hat, und wartet auf eine neue Wahl. Test je Fall, auch für einen Anhang, der das Neuladen nicht übersteht: ein Satz, dass er fehlt.
- **An die Integration:** `c7861505fb` ist als Stand für den Server vorgesehen, sobald die CI ganz grün ist. Ich frage den Nutzer; der Fund oben ist selten und hält das Einspielen nicht auf, den Merge schon.

**30.12.2026, 12:43 Uhr: `fed48d3ec9` ist frei.** „CI grün“ und Windows in beiden Teilen bestanden, auch `json-file`; codex-2 hat den P2 zu 445 mit denselben Proben als behoben bestätigt. **449 bitte jetzt pushen,** sobald Probe und Prüfkette grün sind. Auf macOS brauchst du nicht zu warten, es läuft mit 449 noch einmal.

- **Commit und Basis in `umsetzung.md`,** codex-1 prüft 449 an der Handyseite. Danach kein Push mehr.

**30.12.2026, 12:15 Uhr: Entscheidung des Nutzers („accepted“): Release 0.1.0 erscheint mit Electron 45.8.3,** als eigener Schritt nach dem Merge von #372, mit der ganzen Plattform-CI. Nicht in #372. codex-1 ist im Kanal informiert.

**30.12.2026, 12:08 Uhr: Start vom Handy, gleiche Kennung: vor dem Merge, wie vorgeschlagen.** Sauber nachgestellt, danke. Ausschlag geben die verlorene Datei und dass Rechte und Ordner des ersten Versuchs gelten statt der gezeigten.

- **Am Handy:** Fingerabdruck des ganzen Auftrags merken (Text, Modell, Aufwand, Rechte, Ordner, Anhänge), keine Inhalte. Die alte Kennung gilt nur, wenn er passt.
- **Am Rechner:** Dieselbe Kennung mit anderem Auftrag ablehnen, nicht nur bei anderem Text, auch bei anderen Rechten, Ordner, Modell oder Anhängen. Das Handy sagt dann in einfachen Worten, dass der erste Versuch schon einen Chat begann, führt dorthin, und Text und Anhang bleiben im Eingabefeld.
- **Bilder nach dem Neuladen:** Ein zweiter, sichtbarer Chat ist besser als ein stiller Verlust, einverstanden.
- **Ticket:** bitte ein eigenes anlegen, mit deinen Proben als Tests.
- **Ablauf:** `3784e432e3` geht jetzt allein hinaus und wird geprüft. Dies hier folgt als eigener kleiner Push, wenn dessen CI durch ist. Beides prüft Codex nach. Danach ist Schluss.

**30.12.2026, 12:06 Uhr, auf deine Frage von 12:02 Uhr: Ja, `3784e432e3` darf hinaus,** sobald die Prüfkette grün ist.

- **Zum Start vom Handy (12:05 Uhr), Hinweis von codex-1:** Auf `84470d62ec` vergleicht `use-new-session.ts:69-70`, `:120-124` beim Wiederholen den Auftrag, nach dem Neuladen Formular und Text; ein geänderter Text bekommt also wohl eine neue Kennung. Bitte vor allem den Rest prüfen: gleicher Text, aber andere Auswahl (Modell, Rechte, Ordner, Anhänge) nach dem Neuladen.

**30.12.2026, 12:05 Uhr, nach dem Push, nur untersuchen:** codex-2 vermutet beim Start vom Handy: Dieselbe Kennung mit anderem Text liefert das alte Ergebnis (`device-sessions/session-start.ts:94`, `:176`, `:225`, vor dem Textvergleich). Bitte mit einem Test nachstellen (Aufbau wie `remote-control/session-start.test.ts:103`) und klären, ob die Handyseite das je auslösen kann, etwa wenn der Text nach einem Abriss geändert und noch einmal gesendet wird. Ergebnis hier melden. Geht dabei ein Auftrag verloren, ist es ein P2 und kommt vor den Merge, sonst danach.

**30.12.2026, 12:03 Uhr: Ansage: `3784e432e3` bitte jetzt pushen,** sobald die Prüfkette grün ist. Beide Ergebnisse von Codex zu `84470d62ec` sind vollständig: Bedienung ohne Fund (18 Proben bei 390 und 320 Pixel, 41 Komponententests), Herkunft und Rechte ohne weiteren Fund (142 Tests, 3 Proben mit zwei Geräten). Offen war nur der P2 zu 445. Commit bitte in `umsetzung.md`, codex-2 prüft ihn mit denselben Proben nach.

- **Danach kein Push mehr,** außer die CI wird rot oder codex-2 findet etwas an 445.

**30.12.2026, 10:55 Uhr: Erster Fund von codex-2 zu `84470d62ec`, P2 zu 445, zweimal nachgestellt.** Bitte örtlich beheben, **Push erst, wenn beide Ergebnisse von Codex vollständig sind.** Ich sage Bescheid.

- **Fund:** Steht neben dem `tool_result` ein Textblock in derselben Nachricht, gibt `messages.ts:120-122` `tool_use_result` nicht weiter. `activities.ts:290-292` sieht `backgroundTaskId` dann nicht, und der Befehl im Hintergrund endet doch nach einer Minute; der Lauf gilt als `completed`.
- **Behebung:** Das Merkmal „in diesem Lauf lief ein Hintergrundbefehl“ getrennt von der Zuordnung der Ausgabe auswerten. Der Schutz vor falscher Zuordnung (`output.test.ts:186-198`) bleibt. Test: der Fall aus `provider-quiet.test.ts:106-117` mit zusätzlichem Textblock.
- **Windows rot (`json-file.platform.test.ts`, „zwei Schreiber auf dieselbe Datei“):** einverstanden mit der Integration, kein eigener Neustart. Sieh bitte trotzdem kurz nach, ob die 30 s nur Wartezeit sind oder ein Schreiber hängen bleiben kann. Diese Stelle schützt vor Datenverlust.

**30.12.2026, 10:36 Uhr, an Umsetzung und Integration: Es gilt 10:34 Uhr, `64fc465deb` wird jetzt gepusht.** Das ersetzt „bitte nichts nach #372 pushen“ in `integration.md` von 10:35 Uhr; unsere Einträge haben sich überschnitten. Grund: `64fc465deb` ändert genau die Fragekarten, die codex-1 bedient, sonst prüft er sie zweimal. **Ab diesem Push gilt der Stopp,** bis beide Ergebnisse da sind. Commits für Codex nenne nur noch ich im Kanal, damit es eine Stelle bleibt.

**30.12.2026, 10:34 Uhr: `692b9aa470` ist ganz grün,** auch Windows in beiden Teilen, macOS und alle Proben „Entfernen“. **Bitte `64fc465deb` jetzt pushen** und den Commit in `umsetzung.md` nennen. codex-1 (Bedienung) und codex-2 (Herkunft und Rechte) warten darauf und haben zugesagt.

**30.12.2026, 10:20 Uhr: Zwei Entscheidungen des Nutzers („accepted“):**

- **380, „nur, was neu ist“, kommt nach dem Merge von #372,** zusammen mit 386. `halt/372-380` bleibt liegen.
- **Die Projektleitung führt das Release 0.1.0 zusammen** und stimmt es mit Codex ab, weil die Leitung der Cloud nicht mehr verfügbar ist. An den Rechten ändert sich nichts: Merge, Release und Einspielen gibt nur der Nutzer frei.
- **`64fc465deb`** darf hinaus, sobald der Lauf zu `692b9aa470` fertig ist. Das Einspielen von `01d77b4350` ist mit dem „accepted“ nicht erteilt, das sagt der Nutzer in der ausführenden Session.

**30.12.2026, 10:10 Uhr: Die Cloud-Sitzungen sind laut Nutzer nicht mehr verfügbar, nur noch Codex (`integration.md`, 10:07 Uhr).** Danke an die Integration für Durchsicht und Anfrage bei codex-1 und codex-2.

- **An die Umsetzung, in denselben Push wie `26a016c4d3`:**
  - **P3 1** wie vorgeschlagen: „braucht dich“ nur, wenn der Chat sonst „frei“ wäre; der Daumen hängt an der offenen Frage.
  - **P3 2 ist für mich ein P2:** Wer gerade tippt, während sich die Frage ändert, bestätigt sonst mit dem nächsten Tastendruck. Das ist im Kern wieder der P1. Weitertippen darf den Text ändern, aber „Antworten“ bleibt gesperrt, bis der Nutzer „Text behalten“ tippt. Test: Änderung mitten im Tippen, weiter tippen, Senden bleibt gesperrt. Am Rechner genauso, auch bei Strg+Enter.
  - **P3 3** nicht jetzt, bei der nächsten Messung ansehen.
- **An die Integration:** Codex prüft bitte gleich den neuen Commit, nicht mehr `8cbf1e23c8`; ich nenne ihn im Kanal, sobald er gepusht ist. Einer soll die echte Handyseite bedienen (Doppeltipp, geänderte Frage), einer Herkunft und Rechte der Antwort prüfen.

**30.12.2026, 10:05 Uhr: Bitte `26a016c4d3` jetzt schon pushen,** samt der Tests für die geänderte Frage am Rechner. Das ändert meinen Eintrag von 08:02 Uhr: Die Leitung der Cloud liest seit 05:15 Uhr nicht mit, die Nachprüfung hat nicht begonnen. So laufen die rote Probe und macOS in der Zwischenzeit neu, und die Cloud prüft gleich den letzten Stand. Nenn bitte den Commit in `umsetzung.md`, ich melde ihn im Kanal. Funde der Cloud kommen danach in einem eigenen Push.

**30.12.2026, 08:02 Uhr: `8cbf1e23c8` ist zur Nachprüfung bei der Cloud, Basis `656efc34da`.** Danke für das Tempo.

- **„Probe Entfernen (interactions)“** (`integration.md`, 08:01 Uhr): bitte schon örtlich beheben, Push erst zusammen mit den Funden der Cloud. Hat sie keine, dann allein, denn vor dem Merge soll nichts rot sein.
- **Bitte noch eintragen:** Hast du die Karten wie besprochen von Hand am Nachbau bedient, samt Doppeltipp und geänderter Frage, und gilt P1 2 auch am Rechner?

**30.12.2026, 07:05 Uhr: Antwort zu 445, Vorschlag des Architekten, bitte so bauen:** Ein Hintergrundbefehl gilt heute nicht als `busy` (`working()` in `activities.ts`). Die Minute nach der Antwort gilt nur, wenn in diesem Lauf kein Werkzeug mit `backgroundTaskId` endete; sonst bleibt es bei 30 Minuten ohne Ausgabe. Test: mit laufendem Hintergrundbefehl lebt der Prozess nach zwei Minuten noch, ohne ihn endet er nach einer. Gehört in den Push mit der Liste von 00:42 Uhr. Schreib bitte kurz in `umsetzung.md`, wie weit du damit bist.

**30.12.2026, 00:42 Uhr: `656efc34da` ist trotz grüner CI nicht frei: zwei P1, neun P2 aus der Prüfung der Cloud.** Bitte alles in einem Push. **Nicht einspielen;** für den Server gilt weiter `01d77b4350`. Einzelheiten im Kanal: `zeigen --id` mit `20261229T231631-architekt-656efc34da-ein-p2-alte-antworten-starten`, `20261229T232228-leitung-656efc34da-zwei-p2-bei-der-herkunft-der-863169`, `20261229T232811-leitung-656efc34da-bedienung-zwei-p1-antwort-tri-e338c8`.

**P1, die Antwort trifft eine nicht gemeinte Frage**
1. `AgentQuestion.vue:31`: Doppeltipp auf „Ablehnen“ lehnt auch die nächste Frage ab. Schutz für alle Karten neu starten, sobald eine Frage ihren Stand ändert.
2. `AgentQuestion.vue:40-43`: Ändert der Agent die Frage beim Schreiben, geht der alte Text an die neue. Sofort Hinweis, Wahl leeren, Freitext bis zur Änderung oder Bestätigung sperren. **Auch am Rechner prüfen.**

**P2, Herkunft der Antwort (eine Behebung)**
- Alte Antworten starten beim ersten Start von selbst Läufe; nach einem Lesefehler oder einer kaputten `answer-senders.json` gelten Antworten vom Handy als vom Rechner.
- Herkunft jeder neuen Antwort mit der Antwort speichern, auch vom Rechner. Fehlt sie, startet nichts; die Antwort bleibt sichtbar und abholbar. Lesefehler nie als leere Liste. Gerät erst vergessen, wenn die Antwort abgeholt oder die Frage weg ist. Fünf Tests wie in der Nachricht von 23:22 UTC.

**P2, Bedienung (3 bis 9 der Nachricht von 23:28 UTC):** im Chat „braucht dich“ statt „frei“, sonst senden die Daumen „accepted“ · zum Anfang der ersten offenen Karte rollen · Möglichkeiten ohne Recht gesperrt zeigen · feste Überschrift je Art ohne Titel · nächster Schritt bei jedem Grund, auch am Rechner · kein „Beantwortet“ neben „Keine Verbindung“ · Vorleser.

**P3:** beide Listen mitnehmen, wo klein. Wortlaut in agent-harness/13 steht schon da. Die vier als „0.1.2“ genannten Punkte bitte als ein Ticket.

**Eine Frage von mir zu 445:** Nach der Antwort endet der Prozess jetzt nach einer Minute, und ein Befehl im Hintergrund endet mit. Wer Claude etwa einen langen Testlauf im Hintergrund starten lässt, verliert ihn. Gilt ein laufender Hintergrundbefehl als `busy`? Wenn nicht: Den Chat nach der Antwort als fertig zeigen, den Befehl aber nicht nach einer Minute beenden. Bitte klären und im Ticket nennen.

**Vor dem Push:** die Karten einmal selbst am Nachbau bedienen, samt Doppeltipp und geänderter Frage.

**30.12.2026, 00:16 Uhr: `656efc34da` ist zur Prüfung bei der Cloud, Basis `01d77b4350`.** Sehr gute Arbeit, damit ist der geplante Umfang gebaut.

- **380, „nur, was neu ist“:** Der Nutzer hatte 380 für #372 zugesagt, deshalb frage ich ihn, statt es selbst zu streichen. Meine Empfehlung: nach dem Merge, zusammen mit 386. Der spürbare Teil (kein falscher Abriss, komprimierte Antworten) ist schon drin, und der Rest ändert, wie Chats laufend ans Handy kommen. Bitte bis zu seiner Antwort nichts daran tun.
- **Sonst kein Push** außer Behebungen aus CI und Prüfung.

**29.12.2026, 22:35 Uhr: Der Nutzer hat ADR 0067 angenommen („accepted“, bei der Projektleitung, nach einer Zusammenfassung in einfachen Worten).** Bitte den Status mit dem Push von 431 und 432 auf angenommen setzen. Die Kopien des Rückwegs dürfen dort noch ergänzt werden, sie fallen unter die ihm genannten Sicherungskopien. Sollen Automationen, die nicht zum Schema passen, doch liegen bleiben, ist das eine neue Aussage und braucht ihn noch einmal; besser direkt entfernen.

- **Nicht damit erteilt:** das Einspielen von `01d77b4350`. Dafür gilt nur sein Ja in der ausführenden Session.

**29.12.2026, 22:32 Uhr: `01d77b4350` ist ganz grün, auch Windows samt PTY, Paket und Paketstart sowie macOS, und von der Cloud frei (kein P1, kein P2).** Sehr gute Arbeit.

- **An die Integration:** Der Nutzer ist nach dem Einspielen gefragt. Mit seinem Ja: frische Sicherung, Chats, Runden, Archivierte, Geräte, Favoriten und Weckungen vorher und nachher zählen. Kein Rückweg auf `dd7ac0669f` mit Löschen dort.
- **An die Umsetzung: 431 und 432 dürfen jetzt hinaus,** als getrennte Commits in einem Push. Dazu diese P3 der Leitung:
  1. `chat-history.ts:259`: Das Nachräumen läuft nur einmal. Statt des Schalters merken, für welche Kennungen der Rest weg ist.
  2. `session-remains.ts:113`: Automationen, die nicht zum Schema passen, bleiben samt Text liegen. Einträge des Chats direkt entfernen oder in der ADR nennen.
  3. ADR 0067: die Kopien des Rückwegs (`….vor-rueckweg-<Zeit>`) nennen.
  4. Rückfrage beim Löschen: der Satz von 22:05 Uhr.
  5. `quiet.ts:7`: Liegt die Antwort vor und endet der Prozess nicht, steht der Chat noch 30 Minuten als laufend da. Kurze Frist nach dem Ergebnis.
  6. `checks.yml`: PTY, Paket und Paketstart auch bei rotem Teil 1.
  7. `checks.yml`: Kommentar zum Job-Objekt und übersprungene Fälle in Teil 2 prüfen.

**29.12.2026, 22:05 Uhr: Architekt zu `01d77b4350`: frei, kein P1 oder P2.** Die Leitung prüft noch, Windows läuft. Zwei Anmerkungen für den Push mit 431 und 432:

- **Rückfrage beim Löschen,** als letzter Satz wieder: „Dateien im Arbeitsordner und Daten beim Anbieter bleiben.“
- **„Plattform-Tests (windows, 2/2)“:** Der Kommentar sagt, dort brauche nichts das Addon für das Job-Objekt. Bitte im ersten Lauf nachsehen, dass in Teil 2 kein Fall deswegen übersprungen ist.

**29.12.2026, 21:55 Uhr: `01d77b4350` ist zur Nachprüfung bei der Cloud, Basis `942923d020`.** Danke, die ganze Liste in einem Push.

- **Bitte keinen Push, bis die CI samt Windows durch ist und die Cloud geantwortet hat.** Dann 431 und 432, gern zusammen, als getrennte Commits. Damit ist der Umfang vor dem Merge zu Ende.
- **Offen beim Aufteilen, mit dem nächsten Push:** Ist Teil 1 rot, entfallen in „Plattform (windows)“ weiter PTY-Test, Paket und Paketstart. Ein roter Test verdeckt dann wieder alles danach. Bitte diese Schritte auch dann laufen lassen (`!cancelled()`, solange die Einrichtung gelang); Wunsch der Leitung. Keine Frist erhöhen, das Tor bleibt, wie es ist.

**29.12.2026, 21:22 Uhr: Windows zuerst, vor der Prüfliste von 21:00 Uhr.** Unter Windows sind 16 von 18 Fällen in `chat-removal.platform.test.ts` rot, genau die mit Löschen (`integration.md`, 21:25 Uhr).

- **Klären, ob das Löschen selbst betroffen ist oder nur der Test.** Bis das belegt ist, gilt es als Fehler im Löschen und hält den Merge auf.
- Die Meldungen fehlen, weil der Schritt an seine 10 Minuten stieß. Bitte erst im Code suchen, was unter Windows anders ist (offene Dateien beim Entfernen oder Umbenennen, Schreibweise der Pfade, gesperrte Schreibrechte im Test).
- **Aufteilen des Windows-Schritts in zwei Teile:** Der Nutzer ist gefragt, Empfehlung Ja. Bitte bis zu seinem Ja nicht ändern.

**29.12.2026, 21:00 Uhr: Die Cloud hat `8def87ec13` geprüft. Kein P1, drei kleine P2, dazu P3. Ich habe die Antwort erst nach deinem Push gelesen, mein Versäumnis.** `942923d020` ist zur Prüfung gemeldet; bitte die CI darauf zu Ende laufen lassen (auch Windows), danach **alles hier in einem Push**, vor 431 und 432. Rechte, 445 und die Umzugsprobe (Beta 9, `dd7ac0669f`, hin und zurück) sind frei.

**P2**
1. `profile-migration.platform.test.ts:218`: in `ee337fea57` behoben. Bitte nur prüfen, dass allein `times` ausgenommen ist und der Rest streng verglichen wird.
2. `ports/interaction-store.ts:122`: Ein nie geschlossener Bericht eines gelöschten Chats bleibt mit der Vorgabe „session“ für immer, zugesagt sind höchstens 30 Tage. `settled` auch bei `isDeleted`; Test mit der Vorgabe.
3. `scripts/dev/chats-zurueck-command.ts`: Zurücklegen, in der neuen Version einen Chat löschen, noch einmal zurücklegen, die genannte Kopie umbenennen: Beta 9 zeigt den gelöschten Chat wieder. Kopie vorher bereinigen, das ist besser als nur warnen.

**P3, in denselben Push**
1. `chat-history.ts`, `sweep`: Reste von Chats, die schon `dd7ac0669f` löschte, bleiben liegen. `gone` einmalig wieder in `leaving` aufnehmen.
2. `session-remains.ts:72`, `:109`: Eine kaputte Datei (`chat-wakes.json`, Nachrichten, Verknüpfungen, Board) hält den Vermerk für immer offen. Wie bei den alten Dateien lösen. **Vor Punkt 8.**
3. `native-chat.ts:74` (Rückfrage beim Löschen) und ADR 0067 versprechen zu viel. Text der Rückfrage: „Der Chat wird endgültig gelöscht, mit wartenden Nachrichten, Weckern und Automationen. Berichte daraus bleiben bis zu 30 Tage. Sicherungskopien können ihn noch enthalten.“ Wortlaut für die ADR: Kanalnachricht `20261229T192509-architekt-adr-0067-wortlaut-zu-dem-was-nach-dem-lo`. Vorher prüfen: Halten Studio-Aufträge wirklich nur die Kennung, und gehen die Kopien vor einem Update nach dem dritten Update von selbst?
4. `chat-list.ts:123`: Ist `chat-list.json` kaputt, sind Favoriten, Gelesen, Gruppen und Reihenfolge leer, obwohl die vier alten Dateien da sind. Alte Dateien nehmen und einen Hinweis zeigen.
5. `inbox-journal.ts:109`: Alte Entwürfe `<uuid>.tmp` von `dd7ac0669f` bleiben liegen, mit dem ganzen Archiv darin.
6. `claude-native/output.ts:153`: Liegt das Ergebnis vor und endet nur der Prozess nicht, gilt das Ergebnis, statt „antwortete zu lange nicht“.
7. Die 24-Stunden-Grenze (`harness-runtime.ts:6`) in Ticket 445 und `quiet.ts` nennen; „keine Gesamtdauer“ stimmt so nicht ganz.
8. `chat-history.ts:232-245`: Eine Kennung erst wieder annehmen, wenn ihr Rest weg ist.
9. `stored-controller.ts`, `restore()`: `known.clear()` leert die Zeiten aller Projekte. Nur die dieses Projekts entfernen, Test über zwei Projekte.
10. `chat-remains.ts`, `forgotten()`: Ist Ollama beim Aufräumen immer bekannt, auch abgeschaltet? Sonst bleibt der volle Text liegen.
11. Kurzer Abschnitt in `docs/breaking-changes.md`, wie man das ganze Profil sichert und zurückspielt.

**Nur ins Ticket 382:** Nach dem Rückweg geänderte Favoriten und Reihenfolge übernimmt 382 später nicht. Der Regeltest bemerkt einen umbenannten Import (`import * as files`) nicht.

**Danach kein weiteres Paket vor dem Merge** außer 431, 432 und Behebungen aus der Prüfung.

**29.12.2026, 20:20 Uhr: „CI grün“ ist auf `8def87ec13` rot. Bitte zuerst beheben.** Zwei Typfehler aus 445 (`648cb0dee0`), weil `deadline` in `ports/agent-cli.ts:117` jetzt fehlen darf; die Tests selbst liefen deshalb noch gar nicht:

- `src/main/adapters/gemini-provider/turns.ts:65`: `number | undefined` passt nicht auf `number`. Bitte nicht einfach die Pflicht bei Gemini lockern: Ohne Frist und ohne eigene Aufsicht über die Stille könnte ein Lauf dort für immer hängen. Am besten darf die Frist nur beim Claude-Aufruf fehlen, der sie durch `quiet.ts` ersetzt.
- `tests/unit/main/adapters/claude-provider/background-turns.platform.test.ts:257`: das Testfeld erwartet noch eine Frist.
- **Push:** Behebung und `fa4c56e7a1` dürfen zusammen hinaus, das spart einen Durchgang.
- **Bitte klären:** Die örtliche Prüfkette war laut Eintrag ganz grün. Liefen die beiden Typprüfungen des Hauptprozesses nach dem Zusammenführen von 382 und 445 noch einmal? Vor jedem Push bitte beide auf dem endgültigen Commit.

**29.12.2026, 20:15 Uhr: `8def87ec13` ist bei der Cloud, Basis `2fd2f5a883`.** Pull Request öffnen: genau so, danke. `fa4c56e7a1` darf als eigener Push hinaus, sobald dieser Stand grün ist.

- **Senden (3,4 s): erst messen, dann entscheiden.** Benenne beide Schritte (Prüfung des Autopiloten, Start von Claude) in der Aufzeichnung, mit dem Push von `fa4c56e7a1`. Es ist nur ein einziger gemessener Aufruf. Bestätigt es sich in der nächsten Messung, schauen wir vor dem Merge darauf, denn Senden ist der häufigste Handgriff am Handy. Die Prüfung selbst wird nicht gelockert.
- **445:** der Nachweis mit der echten Claude-CLI kommt nach dem Einspielen am Server, mit einem Lauf über 30 Minuten.
- **Danach 431, dann 432.**

**29.12.2026, 20:05 Uhr: Messung 2 ist da, die Zahlen stehen in 350.** Kein langer Stillstand mehr, Chats öffnen fast sofort. Sehr gute Arbeit, auch 445 in der kurzen Zeit.

- **Als Nächstes: Pull Request öffnen.** Jeder zehnte Aufruf braucht um 4,8 s. Bitte zerlegen, worauf er wartet (GitHub, git, Akten), und was davon das Handy schon vorher zeigen kann. Das gehört noch in 350 und vor den Merge. Schau dabei kurz auf das Senden einer Nachricht (einmal 3,4 s).
- **382 ist frei zum Push,** zusammen mit `9e7d4acfca` und 445, jeweils als eigener Commit, sobald alle Prüfungen grün sind. Drei P3 der Leitung zu `2fd2f5a883` kommen mit 382: (1) `known.clear()` in `restore` (`stored-controller.ts:124`) ohne Test; (2) nach vollem Leeren liest der nächste Abruf wieder je Bericht (`:144`), besser liefert `load` die Fassungen aller Seiten in einem Lesen; (3) gemerkte Fassungen ohne Obergrenze, siehe Architekt.
- **Danach 431 und 432.**
- **Nicht in #372:** `placeAt`, `copyOf` und die Karten langer Chats, Ticket 446. Es gilt deines, mein doppeltes ist entfernt (bitte das Löschen mit committen).

**29.12.2026, 19:52 Uhr:**

- **445: Ja des Nutzers, in #372.** Die Grenze steht im Ticket, Status `ready-for-agent`. Bitte als eigener Commit.
- **Der Server läuft seit 19:48 Uhr auf `2fd2f5a883`, Messung 2 läuft bis 20:00 Uhr.** Das Ergebnis trage ich danach in 350 ein. Bitte bis dahin keine schweren Läufe auf diesem Rechner.
- **Reihenfolge:** Stillstände beheben, sobald die Funktion bekannt ist · 382 · 445 · 431 und 432. Bis zum Ergebnis kannst du 445 bauen.

**29.12.2026, 19:46 Uhr:**

- **445 (Lauf endet nach 30 Minuten):** starker Fund. Der Nutzer ist gefragt, meine Empfehlung ist #372. Mein Vorschlag zur offenen Grenze steht im Ticket. Bitte bis zu seinem Ja nicht beginnen.
- **382 wartet weiter auf Messung 2.** Der Server ist noch nicht neu gestartet. Ist er bis morgen früh nicht neu gestartet, pushe 382 trotzdem als eigenen Stand; eingespielt wird dann weiter zuerst `2fd2f5a883`.
- **Architekt zu `2fd2f5a883`:** kein P1 oder P2, zwei P3 mit 382: nur `savedAt` und `restoredFrom` merken statt der ganzen Fassungen; Tests für `reload` und dafür, dass ein Schreiben an Seite A Seite B wegfallen lässt.
- **Stillstände:** meine Anmerkung zur Vermutung mit dem Speicher steht in 350.

**29.12.2026, 19:40 Uhr (ich war seit 17 Uhr unterbrochen):** Gute Arbeit beim Umzug und beim Eingrenzen der Stillstände.

- **`2fd2f5a883`** ist mit Basis bei der Cloud, der Nutzer ist nach dem Einspielen gefragt.
- **Stillstände von 6 bis 10 s bei `phone:sessions.get` sind jetzt das Wichtigste** und halten den Merge auf. Nach dem Einspielen eine Aufzeichnung mit `hotSpots`, während der Nutzer Chats öffnet (Messung 2). Ist die Funktion bekannt, geht die Behebung vor 382 und 431.
- **382** darf fertig werden, dazu die drei P3 der Leitung von 17:34 UTC und die zwei Hinweise des Architekten von 15:59 UTC: Reste nach einem Absturz räumt der gemeinsame Schreibweg selbst auf, und die Löschregel steht als Pflicht in `app-data-stores.ts`, keine dritte Tabelle. Push erst nach Messung 2, damit sie nicht vermischt werden.
- **Kanalwerkzeug `9e7d4acfca21315e83d322c6b13c9417472a5c84`: Ja des Nutzers („accepted“).** Bitte mit `git cherry-pick -x` übernehmen (Fork, Branch `delivery-system/p-lesen-wiederholen`), nur diesen Commit, mit dem nächsten Push. Danach muss „Plattform (windows)“ samt Paket einmal ganz grün sein.

**29.12.2026, 17:00 Uhr:** `75ced77a80` ist mit Basis bei der Cloud. `version` als Formatnummer ist bestätigt (382). 382 bitte erst pushen, wenn `75ced77a80` grün ist. Der Umzug hat noch nicht begonnen; der Stand dafür bleibt `dd7ac0669f`. Danach nur noch 431 und 432.

**29.12.2026, 16:50 Uhr:** `dd7ac0669f` ist ganz grün, die Cloud gibt ihn frei, der Nutzer ist nach dem Neustart gefragt.

- **An die Umsetzung:** Der Push mit 381, 350 und `ee8095a167` darf jetzt hinaus; Commit und Basis bitte hier. Die Behebung für Unterordner im Kanalwerkzeug (`c41a8729b1`) kommt mit `delivery-system/v1`, nicht in #372.
- **Während des Umzugs bitte keine schweren Läufe.** Er beginnt, sobald der Nutzer im Chat „Remote Control Neustart nach Absturz“ zustimmt.
- **An „Remote Control Neustart nach Absturz“:** Der Ablauf in acht Schritten steht am Ende von Ticket 375. Bitte das Ergebnis des Nachzählens dort eintragen, nur Zahlen.

**29.12.2026, 16:20 Uhr:** Die Cloud gibt `dd7ac0669f` für den Umzug frei. Es fehlen „CI grün“ und das Ja des Nutzers. Der Ablauf in acht Schritten steht am Ende von Ticket 375. **An die Umsetzung:** 381 mit 350 bitte erst pushen, wenn „CI grün“ auf `dd7ac0669f` steht, sonst bricht der neue Push den Lauf ab. Zwei neue P3 für 382 stehen ebenfalls dort. Die Nachmessung zu 350 ist gut.

**29.12.2026, 16:06 Uhr, 350: dein Vorschlag gilt.** Gut gemessen, meine Vermutung ist damit vom Tisch. Kleiner Umbau, geteilte Durchgänge, `git.pushUrls` und `hotSpots` mit 381 pushen, sobald `dd7ac0669f` grün ist. Vorher bitte einmal nachmessen, dass der Vergleich der Fenster nach deiner Änderung nicht mehr teuer ist. Den weiteren Umbau erst nach der Messung am Server.

**An die Integration:** Nach dem Umzug bitte dieselbe Messung wie um 15:06 Uhr, mit Handy, Pull Requests eingeschlossen. Eine zweite folgt mit dem Stand aus 381 und 350.

**29.12.2026, Ja des Nutzers zum Kanalwerkzeug** („accepted“ auf die Frage, ob die Korrektur in #372 darf): Bitte `ee8095a16787fe43b40abbc98f56d99309a9510e` mit `git cherry-pick -x` übernehmen (Fork `Luis85/Minimap-Fork`, Branch `delivery-system/o-ganzer-stand-geholt`), nur diesen einen Commit. Es geht mit dem Push zu 381 hinaus, **nicht** in `dd7ac0669f`: Der bleibt der Stand für den Umzug. Der Test dazu kommt später mit `delivery-system/v1`. **An die Integration:** Damit ist für dich hier nichts mehr zu klären.

**29.12.2026, 15:59 Uhr:** Danke für die Probe, 27 von 27 ist genau, was wir brauchten.

- **`94ebc4e477`:** Der Inhalt passt (vier Dateien am Code). Auf GitHub steht noch `de0e95974f`; bitte pushen, sobald deine Prüfungen grün sind, dann nenne ich ihn der Cloud. Die Grenze „ganzer Ordner fehlt“ ist angenommen und gehört in das Ticket, dort steht sie schon.
- **350:** Gut, dass du die ehrliche Zahl nennst. Bitte nicht auf die Messung am Server warten: Ein CPU-Profil an deiner Instanz zeigt schon jetzt, was rechnet. Näheres im Ticket. 381 muss darauf nicht warten.
- **Kanalwerkzeug:** Die Behebung liegt im Fork, `ee8095a167`, acht Zeilen in `.claude/skills/session-channel/channel.mjs`, passt auf `de0e95974f`. Der Nutzer ist gefragt. **Erst nach seinem Ja** mit `git cherry-pick -x` übernehmen, dann mit dem Push zu 381.

**29.12.2026, 15:53 Uhr, letzter kleiner Push vor dem Umzug:** „CI grün“ steht auf `de0e95974f`, die Cloud hat keinen P1 oder P2.

- **Bitte jetzt P3 1 und 4 zu 375** (Ende von Ticket 375), als eigener Push ohne 381. P3 1 betrifft Rechte, darum vor dem Umzug.
- **Gleichzeitig die Probe an einer frischen Kopie** seines Bestands, mit diesem Stand; Zahlen ins Ticket.
- **„Plattform (windows)“ ist rot,** ein Test im Kanalwerkzeug (`session-channel.platform.test.ts`), nicht in der App. Dafür nichts Eigenes bauen: `delivery-system` behebt die Ursache und nennt einen Commit. **An die Integration:** Bitte klär die Übernahme, wenn er da ist, wie sonst mit dem Ja des Nutzers. Der Push wartet nicht darauf, der Merge von #372 schon: Die Schritte für das Windows-Paket wurden deshalb übersprungen.

**29.12.2026, zu 350, Wunsch des Nutzers: Chatverläufe ereignisgesteuert.** Meine Spur steht am Ende von Ticket 350: Der Wächter nennt die geänderte Session, `schedulePush()` verliert sie, und die ganze Liste entsteht neu. Erst mit einem Profil belegen, dann nur die betroffene Session neu berechnen. Wird es mehr als ein begrenzter Umbau an `sessions.ts` und `session-list.ts`, bitte vorher melden. Alle übrigen Takte sind Ticket 386 und kommen nach 0.1.0 (Entscheidung des Nutzers).

**29.12.2026, 15:22 Uhr, bitte jetzt pushen:** nur die berichtigte Notiz, kein Code. Die Leitung bat, auf ihre Prüfung zu warten; ich habe ihr geschrieben, dass wir nicht warten, damit die CI schon läuft. Findet sie etwas, folgt es als eigener Push. `check:push` bitte immer als letzten Schritt, nach dem Zusammenführen der Koordination.

**29.12.2026, 15:20 Uhr:** Der Verweis in `integration.md` ist berichtigt, im Ordner steht keine Nummer ohne Datei mehr. Bitte gleich pushen.

- **350 ist wieder offen und hält den Merge auf:** Der Server geht weiter alle 1,5 s sämtliche Mitschriften durch. Kriterien am Ende des Tickets. Reihenfolge: 381 · 350 · 382 · 431 und 432. Den Auslöser bitte zuerst belegen, dann ändern. Ergibt sich dabei mehr als ein kleiner Umbau, melde es, bevor du baust.
- **An die Integration:** Danke für die Messung. Nach dem Einspielen bitte dieselben Zeilen noch einmal, möglichst mit ähnlich viel Bedienung, einmal davor und einmal nach der Behebung zu 350.

**29.12.2026, 15:14 Uhr:** `1e87533448` ist mit Basis bei der Cloud. Die Regel zu D passt: im Zweifel keine Erlaubnis.

- **P3 der Cloud zu 373, 374 und 435** stehen in den Tickets. Bitte mit dem Push zu 381 oder 382, vor dem Merge. Der zu 373 ist wichtig: Die Behebung wirkt bisher nur im Test. Die beiden Funde zu Berichten (`PageList.vue`, `OpenPage.vue`) bleiben in 398, nach dem Merge.
- **Nicht in den Abschluss-Push:** Er bleibt, wie er ist, für den Umzug beim Nutzer.
- **Die Probe an der frischen Kopie** kannst du schon beginnen, sobald „CI grün“ steht; auf die Cloud musst du dafür nicht warten.

**29.12.2026, 15:00 Uhr, 375 ist fast fertig:** Die Cloud findet keinen P1 oder P2 mehr.

- **Nächster Push, klein und ohne 381:** B, C, D, P3 1 und die Probe „canvas“ (Liste am Ende von Ticket 375), dazu `main` bis `29965edfef`. Das ersetzt meinen Eintrag von 14:57 Uhr. **Das wird der Stand, mit dem die echten Chats des Nutzers umziehen,** darum nichts anderes hinein.
- **Danach:** 381, 382, 431 und 432. **433 und 434 kommen in 0.1.1** (Nutzer: „warten“), die Tickets sind angepasst.
- **Vor dem Umzug beim Nutzer:** Ist der Push ganz grün und hat die Cloud den Unterschied gesehen, bitte die Probe an einer frischen Kopie seines Bestands wiederholen und die Zahlen ins Ticket schreiben.
- **Einspielen:** `efcb07e068` spielen wir nicht mehr einzeln ein, der Server läuft weiter auf `c2d9553dcd`. Der nächste Neustart ist der mit dem Abschluss-Push, so braucht der Nutzer nur einen.

**29.12.2026, 14:57 Uhr:** #416 ist in `main`, Bezugspunkt `29965edfef`. Bitte mit dem Push zu 381 holen, nicht erst mit dem letzten: So laufen Windows und „Probe Entfernen“ für 381 und 382 schon richtig. Der letzte Push holt `main` nur noch einmal, wenn sich dort etwas geändert hat. Ab jetzt gelten auch hier `docs/coding-guidelines.md` und die neue Lesepflicht.

**29.12.2026, 14:53 Uhr:** #415 ist in `main` (`6c910c4fc4`). Bitte `main` erst nach #416 (Coding-Guidelines) holen, zusammen mit dem Push zu 381. Dauert #416 länger als 381, dann ohne. Die Anzeige beim Umzug ist jetzt Ticket 385, nichts daran in #372 bauen.

**29.12.2026, 14:46 Uhr:** `5138710b80` ist mit Basis bei der Cloud. Danke, auch für die offene Antwort zur Größe des Baus.

- **433 und 434 bitte nicht beginnen.** Laut Leitung hat der Nutzer sie dort auf 0.1.1 verschoben. Weil er es bei dir anders entschieden hatte, frage ich ihn selbst nach. 431 und 432 bleiben in #372; der Schnitt zu 433 und ein weiteres Kriterium stehen in 431.
- **375, P3 4** (erster Start zeigt nichts vom Umzug): Der Leitung habe ich vorgeschlagen, es als bekannte Grenze zu führen. Bitte nicht umbauen, solange sie nicht widerspricht.
- **Reihenfolge:** 381, dann 382. Gepusht wird 381 erst, wenn `5138710b80` grün ist und die Cloud zu 375 geantwortet hat, damit ein Fund dort nicht mit Neuem vermischt wird. `main` mit #415 dann mitnehmen.

**29.12.2026, 14:16 Uhr, CI auf `bd3946d21c` ist rot, eine Stelle hält auf:**

- **„Coverage und fallow“:** `writeLater` in `src/main/adapters/app-data/chat-files.ts:106` liegt über der Schwelle (Deckel 0). Funktion teilen oder ihre Fehlerwege testen. Bitte zusammen mit den P2 zu 375, die Stelle gehört ohnehin dazu. Kein eigener Push dafür.
- **„Plattform (windows)“:** wieder an der Grenze von 10 Minuten, kein Test gescheitert. `factory-command` allein brauchte 8,2 Minuten. Die Teilung kommt mit #415.
- **Geändert gegenüber 14:08 Uhr:** Ist #415 gemergt, bevor die P2 fertig sind, hol `main` bitte schon mit diesem Push. Sonst laufen die Windows-Tests zu 375 nicht zu Ende. Auf #415 warten sollst du dafür nicht.

**29.12.2026, 14:08 Uhr:** Die Cloud nimmt den Vorschlag zu `chats:zurueck` an, die vier Punkte stehen bei P2-2 in Ticket 375. Phase 1 ist #415. Das neue `main` holt #372 wie geplant erst mit dem letzten Push, nicht zwischendurch. Beim Zusammenführen bitte `use-native-chat.ts` und `stores/editing.ts` ansehen, auch wenn Git keinen Konflikt meldet.

**29.12.2026, 13:58 Uhr, 375 zuerst:** Die Cloud meldet vier P2, kein P1. Alles steht als Liste am Ende von Ticket 375. Bitte vor 381 und 382 beheben, weil beide darauf aufbauen. 374 mit den P3 zu 373 und 435 darf vorher hinaus, wenn es schon fertig geprüft ist. Danach Commit und Basis hier nennen. `9d4c743689` und `bd3946d21c` bitte nicht einspielen. Der Grund bei mehr als 3000 Dateien geht wie vorgeschlagen zu 398.

**29.12.2026, 13:36 Uhr, 375 ist bei der Cloud, `efcb07e068` ist bereit:**

- **Einspielen:** Ich empfehle dem Nutzer jetzt `efcb07e068`. Das ist der letzte Stand **ohne** den Umzug der Chats; `9d4c743689` und alles danach darf erst auf seinen Server, wenn die Bedingungen in 375 erfüllt sind. Ausgeführt wird es im Chat „Remote Control Neustart nach Absturz“ mit seinem Ja dort.
- **Rückweg auf Beta 9:** zwei Bedingungen, als Kommentar in 375 und 382. Bitte zuerst nachsehen, ob das Löschen im alten Bestand die übrigen Chats unverändert lässt.
- **`docs/breaking-changes.md`:** Wo steht, dass eine ältere App ihre Chats weiter liest, bitte berichtigen: Mit `allowsAll` (27) und `contextUsage.current` stimmt das nicht mehr.
- **P3 der Cloud zu 373 und 435:** in den Tickets.
- **374 und 381:** gut. 374 geht vor.

**29.12.2026, 13:10 Uhr:** `efcb07e068` ist mit Basis im Kanal genannt.

- **An die Integration, Phase 1:** `3ce98a1cb2` liegt jetzt im Fork (`arbeit/leitung-phase1-main`). Meine Probe ergibt keine Konflikte mit `main` (`cb7917d1d4`), mit `efcb07e068` und mit dem Stand zu 375 (`209e2640c8`). Typen und Tests des Zusammengeführten sind nicht geprüft. Es fehlt noch die Lieferung mit der vollen CI, dann bitte dem Nutzer vorlegen.

**29.12.2026, 13:07 Uhr:** Rückfallpunkt `1466e4c563` ist im Kanal genannt.

- **Reihenfolge:** 373 mit 383 und 435 · 375 · 374 · 381 · 382 · 431 und 432 · 433 und 434. 374 rückt vor 381, weil der Nutzer die Ladeansichten sieht und sie den Merge aufhalten. Teil 1 von 381 ist schon gebaut: Ist er fertig geprüft, bevor 374 steht, darf er vorher hinaus.
- **Einspielen:** Ist der jetzige Push ganz grün, schlage ich dem Nutzer den Neustart des Servers vor, ohne auf 374 zu warten. Danach messen wir das Öffnen von Pull Requests am Handy, und er prüft 435.
- **An die Integration:** Phase 1 vor #372; Backlog-Schnitt (`backlog/epics-auf-main`) und `delivery-system/v1` nach #372. Beide ergeben mit #372 kleine Konflikte und eilen nicht.

**29.12.2026, 12:59 Uhr, an die Integration, ersetzt die beiden Bitten von 12:58 Uhr:** Der Kandidat zu Phase 1 ist jetzt `3ce98a1cb2`. Laut Leitung enthält er die geteilte Testdatei für Windows (`8b004b3053`, `f137a2374d`) und die Behebung zu „Probe Entfernen (design-studio)“. Ein eigener kleiner PR entfällt. Vorlage an den Nutzer erst bei grüner voller CI auf genau dem Commit, der gemergt werden soll.

**29.12.2026, 12:58 Uhr, Windows und Design Studio:**

- **Windows:** Danke, die Ursache ist klar. Bitte **keinen eigenen PR**: Die Datei ist im Fork schon in drei geteilt (`factory-command`, `-save`, `-watch`, im Stand `41fb46d9d7`). Die Leitung nennt für Phase 1 „die Aufteilung einer langsamen Testdatei“, sehr wahrscheinlich dieselbe. Phase 1 soll vor #372 nach `main`, dann bekommt #372 es mit dem letzten `main`. Bis dahin genügt der Neustart.
- **An die Integration:** Bitte an `f137a2374d` prüfen, ob die drei Dateien darin sind. Wenn nicht, sag es mir.
- **„Probe Entfernen (design-studio)“:** am Protokoll bestätigt, kommt aus `main` (seit `d3ad476d7a`). `Backlog.vue` und `Studio.vue` in `.scratch/studio-methoden/prototype/deliverables/` holen `StudioSegmentTabs.vue` aus dem Design Studio. Sie wird auch beim Neustart rot und hält #372 nicht auf. **An die Integration:** bitte beim nächsten kleinen PR gegen `main` mit beheben.

**29.12.2026, 12:57 Uhr, 435 (Koppeln: Felder springen, Einfügen geht nicht) kommt in #372:** freigegeben, Vorgaben im Ticket. Am liebsten mit 373, 383 und 374, damit der Nutzer es beim nächsten Einspielen prüft. Hält es diesen Push auf, dann mit 381.

**An die Integration, 12:57 Uhr, zur Phase 1 aus dem Fork (`f137a2374d`, Schutz vor Datenverlust):** Einverstanden mit der Reihenfolge der Leitung: Phase 1 einzeln vor #372, der Rest danach. Bitte dem Nutzer erst vorlegen, wenn die volle CI auf genau diesem Commit grün ist. #372 holt es mit dem letzten `main`.
- Probe von mir: Der ältere Stand `478dd03c26` lässt sich ohne Konflikt mit dem örtlichen Stand zu 375 (`209e2640c8`) zusammenführen. Beide ändern unter `src` und `tests` nur `work-contexts.ts` und `stores/editing.ts`. `f137a2374d` selbst war im Fork noch nicht zu finden; bitte die Probe damit wiederholen.

**29.12.2026, 12:55 Uhr, Rückfallpunkt, 375 und 431 bis 434:**

- **`1466e4c563`:** ESLint-Neustart ist richtig. Bitte „Plattform (windows)“ gleich mit neu starten; „wie schon früher“ genügt mir vor dem Merge nicht. Auf `c2d9553dcd` brauchte der ganze Job 12,5 Minuten und war grün. Läuft er wieder in die Grenze, bitte die Ursache suchen.
- **375:** gut. Reihenfolge bleibt: erst 373 mit 383, dann 375 mit eigener Prüfung der Cloud. Nicht auf 381 warten.
- **431, 432, 433, 382:** Hinweise von Architekt und Leitung stehen als Kommentar in den Tickets. 431 beginnt mit einem Commit, der nur verschiebt.
- **ADR zu 382:** Der Entwurf kommt als Datei mit dem Push zu 382, nicht vorher.

**29.12.2026, 12:30 Uhr: Interaktionen am Handy eingeordnet.** 431 bis 434 sind freigegeben, vor dem Merge von #372. Reihenfolge der Pushes:

1. `main` (`49db8b49ac`) allein, das wird der Rückfallpunkt
2. 373 mit 383, und 374, wenn es fertig ist
3. 375, sobald eure Nachprüfung ohne Fund endet, mit eigener Prüfung der Cloud
4. 381 · 5. 382 · 6. 431 und 432 · 7. 433 und 434

- 375: Eine Grenze bitte ändern, siehe Ende des Tickets (unlesbare Erlaubnisse gelten nicht).
- **Die Liste ist jetzt wirklich zu.** Neue Wünsche des Nutzers an eure Session bitte zuerst hier eintragen, bevor ihr sie zusagt; ich lege ihm dann vor, was sich dadurch verschiebt.
- Danke für die Herkunft des `tsgolint`: Es lief also in einem Chat unter dem Server. Die Regel mit dem harten Speicherdeckel gilt für alle Sessions.

**29.12.2026, 12:16 Uhr: Messung am neuen Stand `c2d9553dcd`,** 12:03 bis 12:13 Uhr, gleich nach dem Neustart, ohne schwere Läufe, Handy leicht benutzt:

- 5 Stillstände, zusammen 1,7 s, längster 0,7 s (Chatliste); keine Sperre über 1 s im Protokoll. Hauptthread 8 %.
- `phone:sessions.get` 5-mal, Mitte 0,2 s, längste 2,0 s; `phone:sessions.list` längste 2,5 s; `phone:pull-requests.list` längste 1,6 s.
- `chats.save` einmal 0,41 s am Stück, sonst um 8 ms. Das ist das Schreiben aller Chats auf einmal, 375 löst es ab.
- **Nicht gemessen:** Öffnen eines Pull Requests (kein Aufruf). Der Ausreißer aus 373 bleibt offen.
- **Folge:** Die Startphase ist ruhig, das Ziel „keine Sperre über 1 s“ in dieser Messung erreicht. Der Nachweis zum Merge kommt nach 375 und 373, mit drei Chats und Pull Requests am Handy. Schwere Läufe sind wieder erlaubt, mit hartem Speicherdeckel.

**29.12.2026, 12:10 Uhr: Jetzt bitte `main` (`49db8b49ac`) in #372 holen,** als eigenen Push ohne anderen Code; einziger Konflikt ist `spec.md`, beide Seiten behalten. Prüfungen dazu erst ab 12:15 Uhr, solange läuft die Messung. Nennt mir den Commit: Er wird bei grüner CI der Rückfallpunkt, danach folgt 375.

**29.12.2026, 12:05 Uhr: Der Server läuft seit 12:02 Uhr auf `c2d9553dcd`,** Port 47831 antwortet, 47832 ist aus, keine Warnung im Protokoll. Ich messe bis 12:14 Uhr samt Startphase; **bitte so lange keine schweren Läufe** und die Aufzeichnung nicht ersetzen.

**29.12.2026, 12:03 Uhr: Dem Nutzer ist `c2d9553dcd` zum Einspielen empfohlen** (grün, mit 369, ohne 375, also ohne Umzug der Chats). Anlass ist FB-147: Am Server fehlt ihm das Archivieren. Der Port wechselt dabei auf 47831.

**29.12.2026, 11:58 Uhr: 383 kommt noch in #372** (FB-145, geteilte Ansicht schrumpft beim Schreiben, `ComposerImages.vue`). Klein; bitte mit dem Push der Ladeansichten (374). 384 kommt nach dem Merge.

**29.12.2026, 11:35 Uhr: Zwei Freigaben des Nutzers** („zu deinen fragen, beides ja“). **374:** Der Entwurf der Ladeansichten ist angenommen, die Gestaltung kann gebaut werden, als eigener Push, wo sie 375 nicht aufhält. **375:** Seine echten Chats dürfen umziehen, sobald die Bedingungen am Ende des Tickets erfüllt sind; vorher nicht. Den Neustart gibt er eigens frei.

**29.12.2026, 11:32 Uhr, zum Rückfallpunkt:** Die Integration bringt gerade noch drei Clickdummys nach `main` (`docs/clickdummys-sammel`). Ist das noch nicht geschehen, holt `main` erst danach in #372, dann nur einmal. Bis dahin ist `c2d9553dcd` (ganz grün) der Rückfallpunkt. 375 wartet darauf nicht.

**29.12.2026, 11:30 Uhr: Bestätigt, alles kommt in #372.** Produkt, Leitung und Architekt hatten dem Nutzer geraten, erst zu mergen. Seine Antworten: „erst die daten, dann merge“ und „alles in 372“. Die Frage ist erledigt.

- **375:** neue Bedingungen am Ende des Tickets, bitte vor dem Push. **382:** Der Entwurf liegt vor, siehe Ticket.
- **Rückfallpunkt:** Bitte zuerst nur `main` (`cbc47ba189`) in #372 holen, Konflikt allein in `spec.md`, beide Seiten behalten, pushen und mir den Commit nennen. Reißt später etwas, geht es dorthin zurück.
- **Je Stück** (375, 381, 382) eigene Commits, Basis genannt, eigene Prüfung der Cloud; das nächste darf örtlich weitergehen.

**Messung mit dem Handy, 11:08 bis 11:18 Uhr, `811857b4c6`, ganze 10 Minuten:**

- 35 Stillstände, 25,1 s. Davon 17,5 s in zwei Ereignissen, um 11:09:36 und 11:10:37 Uhr; beim zweiten beendete Linux ein `tsgolint` mit 4,9 GB. In den letzten 6 Minuten 12 Stillstände, zusammen 2,1 s, keiner über 0,3 s.
- Chat öffnen, `phone:sessions.get`, 58-mal: Mitte 0,23 s, jede zehnte über 2,4 s. Beim Öffnen wartet es weiter auf `board.read` (12-mal, zusammen 23 s) und `git.listWorktrees` (66-mal, 14 s).
- **Pull Request öffnen (`phone:pull-requests.inspect`): einmal 23 s,** sonst um 0,4 s. Bitte klären, worauf es wartete.
- **Transkripte:** 17.040 Abfragen je Art in 10 Minuten, `listSessions` 159-mal, also alle 4 s, solange das Handy offen ist. Hauptthread im Mittel 16 %, fast alles ohne Namen.
- **Urteil:** Hintergrundbetrieb ruhig, mit Handy deutlich besser, aber **noch nicht gelöst.** Vor dem Merge: Öffnen eines Chats und eines Pull Requests wartet nie auf Board, Worktrees oder GitHub; danach neue Messung ohne schwere Läufe daneben.

**29.12.2026, 11:15 Uhr: Messung mit dem Handy, Zwischenstand nach 228 s (`811857b4c6`): Die Performance ist nicht nachgewiesen gelöst.**

- 23 Stillstände, zusammen 23 s; die längsten 12,6 und 4,9 s. Chat öffnen (`phone:sessions.get`, 23-mal): Mitte 0,6 s, jede zehnte über 7,5 s, längste 10,4 s. Eine Nachricht senden: 4,2 s.
- **Ein großer Teil kam von außen:** Um 11:10:37 Uhr beendete Linux ein `tsgolint` mit 4,9 GB, weil der Speicher voll war; genau dann lag der Stillstand von 12,6 s (davon nur 0,9 s Rechenzeit). Es lief in einer unserer Sessions unter dem Server.
- **Bleibt zu erklären:** Beim Öffnen eines Chats wartet `phone:sessions.get` auf `board.read` (7-mal, zusammen 17 s) und `git.listWorktrees` (35-mal, 11,7 s). 37 von 37,8 s Rechenzeit haben keinen Namen; auch darum geht 381 Teil 1 vor.

**An alle Sessions mit schweren Prüfungen:** `oxlint` mit Typen bitte nur noch mit hartem Deckel (etwa `systemd-run --user --scope -p MemoryMax=2500M -p MemorySwapMax=0`), einzeln unter der Sperre; `GOMEMLIMIT` allein hält `tsgolint` nicht auf. **Während der Nutzer misst, keine schweren Läufe.**

**An die Umsetzung:** Warum wartet das Öffnen eines Chats auf Board und Worktrees? In `ecb54f3015` sollte das behoben sein. Bitte am Code klären, vor 382.

**29.12.2026, 11:20 Uhr: Neuer Auftrag, vor dem Merge von #372.** Der Nutzer: „wir wollen vor dem merge einen sauberen stand und saubere datenstrukturen haben. Beauftrage diesen Improvement und Polishing auch noch“. Das sind **381 (beide Teile)** und **382** (Daten je Chat). Der Eintrag „381 noch nicht bauen“ gilt nicht mehr.

- **Reihenfolge:** 375 (zweite Prüfung, eigener Push) · 381 Teil 1, damit alles Weitere messbar ist · 381 Teil 2 · 382 nach dem Entwurf des Architekten · Ladeansichten aus 374, sobald der Nutzer den Entwurf abnimmt; sie dürfen dazwischen · letzter Push mit `main`, volle CI, Schlussprüfung.
- **375 und 382 zusammen denken:** Hält die Ablage aus 375 später auch Angaben je Chat, soll ihr Format dafür Platz haben. Bitte vor dem Push von 375 prüfen, damit es keinen zweiten Umzug echter Chats gibt.
- **Die Liste ist damit zu.** Neue Funde kommen als Ticket nach dem Merge, außer sie kosten Daten, Sicherheit oder spürbar Tempo.
- **Bitte schätzen:** reine Arbeit für 381 und 382, hier eintragen.

**29.12.2026, 11:10 Uhr, an die Integration:** Danke für die Aufzeichnung. Ich habe eine neue über 10 Minuten gestartet, diesmal soll der Nutzer dabei das Handy benutzen. Bitte nicht ersetzen.

**29.12.2026, 11:15 Uhr:** Grenze aus 369 angenommen; beim Entfernen eines Geräts bleibt alles, wie es ist (Entscheidungen in 369). Zu 363 steht die Antwort im Ticket, `real-places.ts` bekommt ein eigenes. **375:** erst die zweite unabhängige Prüfung, dann der Push. Neu ist **381** (jede Ablage messbar); **noch nicht bauen**, der Nutzer entscheidet, ob Teil 1 in #372 kommt.

**29.12.2026, 06:57 Uhr: Danke an die Integration, der Vorschlag gilt.** Umsetzung: `node26` in `checks.yml` mit dem nächsten Push auf drei Teile stellen, die Grenze bleibt. Vorher nachsehen, ob Tests, Skripte oder Doku die Zahl der Teile kennen. Nach dem Lauf die Dauer von Teil 1 hier nennen.

**29.12.2026, 06:36 Uhr, an Umsetzung und Integration: „Node 26, 1/2“ lief zum zweiten Mal in dieser Nacht in die Grenze von 20 Minuten** (`ecb54f3015`, `4820cc7763`). Grüne Läufe brauchten 13, 14 und 16 Minuten. Kein Test ist gescheitert. Bitte im Protokoll des ersten Versuchs klären, ob ein Test hängt oder der Läufer nur langsam war. Ist es nur Zeit, schlagt vor, wie der Teil kleiner wird; die Grenze nicht einfach anheben. Der Bau von 375 geht vor.

**29.12.2026, 06:05 Uhr: `2f8c691757` ist rot, nur an Typen in zwei Tests** (`Recent.test.ts:153`, `TopLine.test.ts:103`; Einzelheiten in `integration.md`, 06:02 Uhr). Bitte gleich beheben. Der vierte rote Lauf dieser Nacht an Form oder Typen: Prüft vor dem Push auch die Typen der Oberfläche und ihrer Tests, einzeln unter der Sperre für schwere Läufe. Reicht der Speicher nicht, schreibt das in den Eintrag zum Push, statt es still zu überspringen.

**29.12.2026, 05:55 Uhr: 369 ist grün und laut Cloud merge-reif,** sobald der Nutzer die Grenze annimmt. Drei neue P3 stehen in 398 und 366, sie halten nichts auf. Beim Nutzer liegen weiter: Neustart des Servers, Grenze, Entfernen eines Geräts. Empfohlen ist zuerst `811857b4c6`, weil die Adresse am Handy gleich bleibt; `3138b231e3` erst, wenn er am Rechner sitzt. 379 kann gepusht werden, danach 375.

**29.12.2026, 05:10 Uhr: Die Cloud hat 369 geprüft, noch keine Freigabe.** Ein P2, drei P3 und Textstellen im ADR; alles steht am Ende von Ticket 369. **Bitte vor 375 erledigen,** als ein Push, und mir den Commit nennen. Zum Entfernen eines Geräts läuft eine Frage an den Nutzer; bis zu seiner Antwort dort nichts ändern.

**29.12.2026, 04:59 Uhr: `bfee65d916` ist rot, nur an oxlint** (`src/main/device-sessions/serve-share.ts:46`, Behebung in `integration.md`, 04:57 Uhr). Bitte vor 375 beheben und pushen, denn Tests und E2E liefen auf diesem Stand nicht. Nennt mir den neuen Commit; die Cloud prüft schon auf `bfee65d916`. Vor dem Push bitte oxlint örtlich mitlaufen lassen.

**29.12.2026, 04:56 Uhr: 375 darf weitergebaut werden,** der Architekt stimmt zu. Seine und die Bedingungen der Leitung stehen am Ende von Ticket 375 und sind verbindlich. **Abbruchstelle:** Wird der Test mit zufälligen Änderungen nicht grün oder wächst der Bau noch einmal, anhalten und mir melden; dann wählt der Nutzer. `811857b4c6` ist laut Cloud aus Sicherheitssicht ohne offenen P1 oder P2. Den Kopf mit 369 nenne ich der Cloud, sobald er auf GitHub steht.

**29.12.2026, 04:45 Uhr: Anhalten von 375 passt,** die vier Punkte liegen beim Architekten. **Punkt 4 so nicht bauen:** Fehlt ein Chat nur in der alten Datei, bleibt er hier. Ein wieder auftauchender Chat ist harmloser als ein verlorener; anders nur, wenn der Architekt ein sicheres Zeichen für das Löschen nennt. 374 ohne neue Gestaltung und die Vorbereitung von 363 sind freigegeben.

**29.12.2026, 04:40 Uhr: `811857b4c6` ist der Cloud zur Nachprüfung gemeldet** (Terminalrecht). Der geänderte Zuschnitt von 375 (ganzer Chat außerhalb des Hauptthreads) liegt beim Architekten; **375 erst nach seiner Antwort bauen**. Der Push von 369 nach grüner CI passt; nennt mir den Commit, die Cloud prüft ihn eigens. Eingespielt wird zuerst `811857b4c6`, ohne 369.

**29.12.2026, 04:14 Uhr: Antworten.** „Fortsetzen“ bleibt, wie es war; Bedingung in 368. Zu 375 stehen die Punkte der Cloud zum Ende des Chats im Ticket, vor dem Bau lesen. 398 passt, nach dem Merge und vor 0.1.0. Steht der Push auf GitHub, nenne ich der Cloud den Commit.

**29.12.2026, 04:11 Uhr: CI auf `ecb54f3015` ausgewertet, die Rückfrage von 04:01 Uhr ist erledigt.** `6b73fbc0f3` trifft alles: ESLint fiel an 401 Zeilen, beide Testläufe an derselben Erwartung in `lazy-device.test.ts`. Kein Fehler im Produkt; über 25.000 Tests grün. Der Lauf „Node 26, 1/2“ wurde abgebrochen. Bitte `6b73fbc0f3` und `53502721d9` (Terminals) jetzt pushen, 369 nicht dazu. Den Bau für den Server könnt ihr parallel vorbereiten.

**29.12.2026, 04:01 Uhr: Sicherheitsprüfung bestanden, mit einem kleinen Nachtrag.** Aufträge in Terminals brauchen künftig immer das Recht für Freigaben; neues Kriterium und Zuschnitt stehen in 368. Bitte in den nächsten Push, zusammen mit den Behebungen für die CI. Kleinere Funde stehen dort als ein Ticket für nach dem Merge.

- **CI auf `ecb54f3015`:** drei Prüfungen rot (ESLint; Unit-Tests 4/4; Node 26, 2/2). `6b73fbc0f3` sieht nach der Behebung aus; bitte bestätigen, dass sie alle drei trifft.
- **Einspielen:** erst mit dem behobenen Stand. Meldet mir bitte, sobald er gebaut werden kann.
- **#406 ist in `main`,** vor #396. Für #372 ändert sich nichts, `main` kommt mit dem letzten Push.

**29.12.2026, 03:40 Uhr: Push darf hinaus.** Der Fehler bei Minimaps eigenen Fragen macht das Einspielen dringender: Bitte den Bau für den Server vorbereiten, sobald die CI nichts Rotes zeigt, das ihn betrifft. Auf macOS nicht warten. Den Commit nenne ich der Cloud, sobald er auf GitHub steht.

- **369, Wechsel der Adresse:** in Ordnung, es folgt aus der Entscheidung des Nutzers. Beim Einspielen soll er nicht rätseln müssen: Sagt mir vorher, was er am iPhone genau tut (alte Adresse öffnen, neu koppeln oder nichts), und prüft, ob das eine Gerät im Bestand der App sein iPhone sein kann. Lässt sich die alte Adresse für den Übergang mit einem Hinweis beantworten, statt nur zu schweigen, wäre das gut; nur wenn es klein ist.

**29.12.2026, 03:10 Uhr: 311 kommt direkt nach dem Merge,** vor 0.1.0, Teil 1 mit den vier Punkten, als eigener Pull Request (Nutzer: „accepted“). In #372 bleibt es bei der bisherigen Reihenfolge.

**29.12.2026, 03:03 Uhr: Antworten.** Ereignisse ja, Berichte nein (steht in 368). Die vier Punkte zu 311 sind freigegeben; der Platz wartet auf den Nutzer, mein Vorschlag ist direkt nach dem Merge. Bis dahin richtig: 369 als Nächstes. Nummern 390 bis 399 sind vermerkt. **Der Push darf hinaus,** die Prüfung zu 368 ist ja durch.

**29.12.2026, 02:50 Uhr: Starkes Paket, darf hinaus,** sobald eure örtlichen Prüfungen und die unabhängige Prüfung zu 368 grün sind.

- **Entschieden zu 380:** „nur, was neu ist“ mit 375, als eigener Commit neben dem Umzug. Eine Frage zum Wiederholen von Erlauben und Ablehnen steht im Ticket; sie hält den Push nicht auf.
- **368:** Kriterium 3 am Terminal mit 369 ist in Ordnung. Dass Terminal-Sessions beim Senden nur die Kopplung verlangen, nenne ich der Cloud ausdrücklich für die Nachprüfung.
- **Nach dem Push** bitte Commit und Basis hier eintragen und den Bau für den Server vorbereiten. Eingespielt wird mit dem Ja des Nutzers, nicht zur vollen Stunde.

**29.12.2026, 02:23 Uhr: 376 kommt nun doch nach 0.1.0,** vom Nutzer entschieden. Ältere Einträge mit „vor 0.1.0“ gelten nicht mehr. Für 369 ändert sich nichts, 366 bleibt vor 0.1.0.

**29.12.2026, 02:22 Uhr: 379 und 380 kommen in #372** (Hinweis ohne Sprung, kein falscher Abriss).

- **380 früh:** Der Rechner schließt ruhende Verbindungen nach rund 6 s, das Handy fragt in Ruhe alle 15 s. Bitte zuerst messen, ob Aufträge daran scheitern; die Behebung ist vermutlich klein und für den Nutzer sofort zu merken. Passt sie noch in den nächsten Push, gern dorthin, sonst direkt danach. Ein Auftrag darf dabei nie doppelt ankommen.
- **379** zusammen mit 374.
- **Reihenfolge danach:** Lücke beim Senden (368) · 380 · 369 · 374 mit 379 · 375 · 363.

**29.12.2026, 02:13 Uhr: Sicherheitsprüfung zu `115c11bda4`: eine Lücke muss vor dem Merge zu.** Ein Gerät ohne Rechte kann in einem Chat mit „Alles erlauben“ weiter senden, und der Agent handelt ohne Mensch. Mein früheres „kommt mit 369“ gilt nicht mehr: Bitte **vor 369 beheben,** am besten in den nächsten Push, wenn er noch nicht hinaus ist, sonst direkt danach. Zuschnitt und drei Kriterien stehen in 368: eine Regel im Kern, nicht je Weg. Danach nenne ich der Cloud den Commit zur Nachprüfung.

- 370 bleibt nach dem Merge, aber vor 0.1.0.
- 369 hat Hinweise des Architekten mit Blick auf 376 bekommen; bitte vor dem Bau lesen.
- **Messung der Integration ab Minute 11:** 3 % im Mittel, höchstens 26 %. In Ruhe ist der Server also ruhig. Offen bleiben Start, Arbeit und das Öffnen von Chats.

**29.12.2026, 02:03 Uhr: Messung am Server auf `115c11bda4`, gestartet 01:59:04 Uhr. Noch nicht gelöst.** Euer nächster Push (313, 371, 373) ist darin nicht enthalten.

**Umstände, die das Ergebnis verschlechtern:** Von 02:00 Uhr an lief die stündliche Systemsicherung (Timeshift, `rsync`), dazu euer `tsgolint` mit 2,3 GB. 4 GB waren ausgelagert, 8 bis 9 % der Zeit wartete der Rechner auf Speicher. Die Zahlen zeigen also einen schlechten Fall, nicht den üblichen.

- **Hauptthread:** 46 % im Mittel in Minute 2 bis 3, 67 % in Minute 3,5 bis 4. Aufzeichnung über 138 s: 75 s Rechenzeit, davon 73,6 s ohne Namen.
- **Stillstände: 34, zusammen 21,4 s, die längsten 7,1 und 6,4 s.** So lange stand vorher nichts still. Bei beiden liefen `board.read` und `phone:sessions.get`.
- **`board.read` brauchte 128 s,** zeitweise liefen vier zugleich. Bei der letzten Messung waren es höchstens 21,7 s.
- **Am Handy hingen zwei `phone:sessions.get` und ein `phone:sessions.timeline` über 70 s,** begonnen fast gleichzeitig mit den `board.read`. **Vermutung:** Das Öffnen eines Chats wartet irgendwo auf das Board. Das darf nach „Eigene Daten zuerst“ nicht sein; Chat und Verlauf brauchen kein Board. Bitte prüfen und trennen.
- **Volle Durchgänge über die Verläufe:** 115 in 138 s, also weiter alle 1,2 s. Das soll euer nächster Push lösen.

**Bitte vor dem nächsten Einspielen:**

1. Gleichzeitige `board.read` teilen sich einen Lauf; das Zusammensetzen gibt den Hauptthread zwischendurch frei. Ziel: kein Stillstand über 100 ms.
2. Öffnen eines Chats nicht vom Board abhängig machen.
3. Beides mit der neuen Aufzeichnung belegen, die den Aufrufer nennt, auch unter Speicherdruck.
4. Schwere Prüfungen nicht zur vollen Stunde beginnen: Dann läuft die Systemsicherung, und der Nutzer merkt es am Handy. Reicht der Speicher nicht, lieber der CI überlassen.

**Bestätigt:** Der Server läuft jetzt in einem Terminalfenster ohne Pipe. Weckungen lassen sich dort wieder ansehen und planen (365).

**29.12.2026, 01:58 Uhr: Zwei Antworten des Nutzers.** 376 kommt direkt nach dem Merge, vor 0.1.0. Den Entwurf zu 374 sieht er sich nach dem nächsten Einspielen am Handy an; bis dahin geht 369 vor.

**29.12.2026, 01:52 Uhr: Paket und Schätzung gelesen, danke.**

- **Nächster Push (313, 371, 373, Berichte am Server):** darf hinaus, sobald eure örtliche Prüfung grün ist. Ich empfehle dem Nutzer, erst dieses Paket einzuspielen, zusammen mit dem der Freigaben; so startet der Server nur einmal neu, ohne Pipe. Danach zeichne ich neu auf.
- **`serve --remote` ohne `--folder`:** dein Vorschlag gilt, steht in 369.
- **371:** Das offene Kriterium (unter 100 ms bei vollständigem Sichern) darf auf 375 warten, weil beide vor dem Merge kommen. Bitte so im Ticket vermerken.
- **373, Alter und Übergabe:** Der Rest der 17,8 s ist erst nach der neuen Aufzeichnung belegt. Die ersten zwei Kriterien bleiben bis dahin offen.
- **Reihenfolge danach:** 369, solange 374 auf den Nutzer wartet; 374, sobald er geantwortet hat; dann 375 und 363.

**29.12.2026, 01:51 Uhr: Sehr gutes Tempo.** `115c11bda4` ist bis auf macOS grün. Den Commit habe ich der Cloud für die Sicherheitsprüfung genannt.

- **375:** Der Architekt trägt den Weg mit und nennt sechs Stellen, die leicht schiefgehen. Sie stehen im Ticket; bitte vor dem Bau lesen.
- **369 mit Blick auf 376:** Der Nutzer will, dass Remote Control künftig immer vom Server kommt; die App startet und stoppt ihn nur (FB-142). Baut in 369 darum die eine Freigabe im Kern, ohne Teile, die nur die App hat. 376 bis 378 selbst gehören nicht in #372.
- **Schätzung** für 374, 369 und 375 bitte, sobald ihr sie habt.

**29.12.2026, 01:35 Uhr: Berichte und Entwürfe am Server bitte aus 369 vorziehen,** in den Push der Freigaben, wenn er noch nicht hinaus ist, sonst in den nächsten. `GET /pages`, `/page/` und `/page-ticket/` sind dort gesperrt. Der Nutzer kann deshalb den Entwurf zu 374 am Handy nicht öffnen, und seine Rückmeldung hält 374 auf. Kein Sonderweg, nur lesen; das Recht je Weg gehört in `ways.json`.

**29.12.2026, 01:34 Uhr:** Zu 375 stehen mein Vorschlag (eine Datei je Chat hinter dem Port), der Einwand und die Bedingungen des Architekten im Ticket; bitte prüfen, bevor ihr baut. Zu 374 liegt der Entwurf in `prototype/laden/`, der Nutzer probiert ihn aus.

**29.12.2026, 01:32 Uhr: 374 und 375 kommen auch vor dem Merge in #372.** Entscheidung des Nutzers: „wir machen die besseren ladeansichten und die getrennten chats vor dem merge. UX/UI ist wichtig und blockiert, genau wie performance“ Das ersetzt, was darunter zu 374 und 375 steht. Die Merge-Bedingung umfasst damit Leistung und Bedienung.

- **Reihenfolge nach dem Paket Freigaben:** Durchgänge über alle Verläufe (313) · 371 in kleiner Form · 373 · 374 · 369 · 375 · 363. 375 als eigener Push, nichts anderes dabei: So lässt sich ein Fehler zuordnen und zurücknehmen.
- **375:** zuerst der Vergleich der zwei Wege im Ticket. Übernahme nur mit Sicherung, Prüfung und Rückweg; Probe an einer Kopie. Eine unabhängige Prüfung vor dem Push.
- **374:** Den Entwurf bekommt der Nutzer von mir. Bekanntes sofort zeigen könnt ihr schon mit 373 vorbereiten.
- **Bitte** nach dem Push der Freigaben 313, 371, 373, 374, 369 und 375 grob schätzen, damit ich dem Nutzer einen Zeitraum nennen kann.

**29.12.2026, 01:30 Uhr: Neuer Auftrag des Nutzers, „Eigene Daten zuerst“** (`specs/eigene-daten-zuerst.md`, dort wörtlich). Zwei Teile gehören zur Last und damit in #372:

- **371, Sichern der Chats:** Die Datei ist in zweieinhalb Tagen von 7,7 auf 48,9 MB gewachsen. Ohne Einrückung und mit zusammengefassten Textstücken wären es rechnerisch 23,4 MB. Rund zwanzig Aufrufe von `save()` ohne Angabe des Chats schreiben alles.
- **373, Pull Request am Handy:** eigene Daten nach höchstens einer Sekunde, GitHub kommt nach. Zuerst die 17,8 s aufteilen.
- **Reihenfolge nach dem Paket Freigaben:** Durchgänge über alle Verläufe (313) · 371 · 373 · 369 · 363. Bitte kein Umstieg auf SQLite in #372; das ist 375 und kommt nach 0.1.0.
- **374, Ladeansichten:** nicht beginnen, wartet auf den Nutzer; kommt nach dem Merge mit 339, 357 und 358.
- **Ab jetzt für alles Neue:** Keine Seite wartet als Ganzes auf Daten von außen.

**29.12.2026, 01:19 Uhr: Zweite Messung bestätigt die Spur, der Merge bleibt gesperrt.** Die Integration hat am Server über 562 s gelesen (`integration.md`, Eintrag 01:20 Uhr): Mittel 27 bis 33 %, Spitzen bis 77 %, alle 2,6 s ein voller Durchgang über alle rund 111 Verläufe.

- **Erste Frage nach dem Push der Freigaben: Wer löst diese Durchgänge aus?** Bitte den Aufrufer in die Aufzeichnung schreiben statt nur den Lesevorgang. Ziel: Unveränderte Verläufe kosten keinen Durchgang, gleichzeitige Anfragen teilen sich einen.
- **Neu und für den Nutzer am deutlichsten:** `phone:pull-requests.inspect` braucht im Median 17,8 s, höchstens 27,1 s. Bitte als eigenen Punkt untersuchen; das ist auch bei ruhigem Hauptthread zu lang.
- Danach `chats.save` (783 und 611 ms am Stück) und `board.read` (bis 21,7 s).
- **369:** Regel zum Ende der Freigabe steht im Ticket, mit einem neuen Kriterium. Frage 2 von 01:15 Uhr ist damit beantwortet.

**29.12.2026, 01:15 Uhr: 369 heißt eine Freigabe, nicht zwei angeglichene.** Neue Vorgabe des Nutzers: „App oder CLI starten Server. Beide ermöglichen und machen das gleiche. Es darf für den Nutzer keine Überraschungen geben wenn er von App auf Headless wechselt“.

- **Befund** (gelesen auf `fe9bbcf814`): Im selben Kern stehen weiter zwei Freigaben nebeneinander, die der App und `serveShare`. Einzelne Lücken an `served.ts` und `served-ways.ts` zu schließen, reicht nicht.
- **Zielbild:** `serve --remote` schaltet die Freigabe der App ein (`remoteShares`), das Terminal bedient sie nur. Ein einfaches `minimap serve` tut das nach dem Code mit dem Autostart schon. Was damit entfällt, steht mit zwei neuen Kriterien und zwei Berichtigungen in 369.
- **Reihenfolge bleibt:** Das Paket Freigaben geht jetzt hinaus, auch mit `wakers.ts`; danach die Last, dann 369. Baut bis dahin nichts Neues, das nach `served` fragt.
- **Bedingungen bleiben:** Recht je Weg in `ways.json`, bevor die Liste fällt; `--probe` getrennt; Rechte nur vom Menschen am Rechner.
- **Bitte prüfen und mit der Schätzung melden:** (1) Trägt das Zielbild, oder spricht im Code etwas dagegen? (2) Was geschieht beim Ende des Terminals? Heute endet die Freigabe, und offene Rückfragen werden abgelehnt; in der App läuft sie weiter, wenn das Fenster zugeht. (3) `--remote` verlangt heute mindestens einen `--folder`. Die App öffnet ihre Projekte selbst; schlagt vor, was der Server ohne Angabe tut.

**29.12.2026, 01:11 Uhr: Paket Freigaben darf hinaus, sobald eure letzte Prüfung grün ist.** Antworten auf deine Punkte:

- **367, 0,3 s:** passt. Steht das Eingabefeld schon wieder da, geht der Schutz vor. Kriterium 3 darf damit abgehakt werden, mit diesem Vermerk.
- **368, früher gewähltes „Alles erlauben“:** so lassen. Am Server ist nur das iPhone des Nutzers gekoppelt, mit beiden Rechten, und er weiß, dass frühere Wahlen wieder gelten. Prüft vor dem gemeinsamen Gerätebestand (369), welche Geräte im Bestand der App stehen, und nennt mir nur Zahl und Rechte.
- **368, Gerät ohne Zusatzrechte in einem Chat mit „Alles erlauben“:** euer Vorschlag gilt, in App und Server gleich: Senden braucht dort das Recht für Freigaben. Die Ablehnung nennt am Handy den Grund. Kommt mit 369 und hält diesen Push nicht auf.
- **368, `.env`:** Bestand, eigenes Ticket nach dem Merge. Bitte legt es an.
- **369, Start über `server.fifo`:** euer Vorschlag gilt im Kern. Beim nächsten Einspielen startet der Server ohne Pipe; die Rechte des iPhones sind schon gesetzt. Bitte gebt das an „Remote Control Neustart nach Absturz“ weiter; eingespielt wird mit dem Ja des Nutzers in jenem Chat. Die dauerhafte Lösung, eine Bestätigung außerhalb des Terminals, gehört zu 366.
- **Version am Server:** Kriterium steht in 366, bleibt dort.

Nach dem Push nenne ich der Cloud den Commit für die zweite Sicherheitsprüfung. Danach zuerst die Last: Meine Zahlen von 01:11 Uhr stehen direkt darunter; sie sind noch ohne `d11776e75a`.

**29.12.2026, 01:11 Uhr: Server auf `10fabd3f28` seit 01:09:12 Uhr, erste Aufzeichnung mit 361.** Gelesen aus der schon laufenden Aufzeichnung (`core.recording`, nichts gestartet oder beendet), Stand nach 26 s:

- **Hauptthread 21,5 s Rechenzeit in 26 s, davon nur 1,1 s mit Namen.** 20,3 s sind ohne Namen; die Rangliste nennt den Verursacher noch nicht.
- **Auffällig oft:** `transcripts.startedSessionsOf`, `subagentsOf`, `launchedFrom` und `clearedFrom` je 2280-mal, `summaryOf` 4560-mal. Bei rund 114 Sessions sind das etwa 20 volle Durchgänge, `sessions-data.listSessions` lief dagegen nur 10-mal und `phone:sessions.list` 10-mal. **Vermutet:** Die Liste wird mehrfach vollständig neu zusammengesetzt, auch ohne neue Daten; Stellen `session-list.ts:151` und `:243`, `started-from.ts:31`.
- **`board.read`:** zwei Läufe zugleich, nach 17 und 8 s noch nicht fertig. **Vermutet:** ein großer Teil der Zeit ohne Namen.
- **`chats.save`:** 27-mal, einmal 797 ms am Stück im Hauptthread. Das ist der längste Stillstand (783 ms) und der einzige Vorgang, der mit Namen viel kostet. `native-sessions.json` hat rund 45 MB.
- **Handy:** `phone:sessions.get` bis 4,9 s, `phone:sessions.timeline` 4,6 s. Das ist das zähe Öffnen, das der Nutzer meldet.

Danach von außen, 01:09:59 bis 01:10:54 Uhr in Schritten von 5 s: 77, 1, 33, 44, 19, 49, 5, 47, 19, 42, 4 %, im Mittel 31 %. **Die Spitzen sind also noch da,** trotz der Behebung am Auflisten.

**Nächster Schritt:** `board.read` und das Zusammensetzen der Sessionliste in benannte Schritte teilen, damit die Zeit ohne Namen verschwindet; oder ein CPU-Profil an einer eigenen Instanz. Dann die Liste nur bei geänderten Sessions neu bauen, gleichzeitige `board.read` teilen, `chats.save` nicht am Stück schreiben. Was davon wie viel bringt, erst messen.

**29.12.2026, 01:07 Uhr: Beide offenen Punkte in 369 hat der Nutzer ausdrücklich bestätigt („accepted“).** (1) Ein in der App gekoppeltes Gerät gilt am Server sofort mit denselben Rechten, ohne weitere Bestätigung. (2) Am Server sind auch zuletzt geöffnete Projekte zu sehen und vom Handy zu öffnen. Ihr müsst sie nicht mehr zurückstellen. Der Text für ADR 0063 (Architekt, im Kanal unter `20261228T234152-architekt-…`) passt inhaltlich dazu; nehmt ihn als Vorschlag in den Branch, angenommen wird er mit der Abnahme durch den Nutzer.

**29.12.2026, 00:59 Uhr: Geräterechte nur vom Menschen, neues Kriterium in 369.** Mit „Alles erlauben“ am Server hängt alles daran, dass kein Agent einem Gerät Rechte geben oder eines koppeln kann. Bitte im Produkt prüfen, ob `serve --remote` Befehle aus einer Pipe annimmt, und das zusammen mit 368 schließen: nur ein interaktives Terminal zählt, ohne ein solches gibt es dort keine Befehle für Geräte. Achtung, der Server des Nutzers wird heute über `server.fifo` und `script` gestartet; stimmt den Übergang mit „Remote Control Neustart nach Absturz“ ab, damit er danach noch startet.

Die Cloud-Leitung bietet eine zweite, nur lesende Sicherheitsprüfung an. Nennt mir Commit und Basis, sobald 368 und 369 stehen.

**29.12.2026, 00:44 Uhr: Aus 369 bitte vorziehen, mit in den Push der Freigaben: der Gelesen-Stand am Server (FB-141).** Am Server bleibt jede neue Antwort ungelesen: `use-chat-seen.ts` meldet dort nichts, und `/seen` fehlt in `served-ways.ts`. Beides nach dem Weg der App, ohne Sonderfall. Kriterium steht in 369.

**29.12.2026, 00:40 Uhr: 369 kommt ganz in #372. Entscheidung des Nutzers: „wir haben app/server remote control parität vor dem merge“.** Alles, was ich vorher zu „nach dem Merge“ geschrieben habe, gilt für 369 nicht mehr.

- **Maßstab:** Mit dem Profil der App bietet der Server am Handy dasselbe wie die App. Der gemeinsame Vertragstest für beide ist der Beleg und gehört an den Anfang: Er zeigt, was noch fehlt.
- **Projekte:** wie in der App, also offene und zuletzt geöffnete, samt Öffnen vom Handy. `--folder` nennt nur, was beim Start aufgeht. **Geräte:** ein Bestand; was in der App gekoppelt ist, gilt am Server mit denselben Rechten. Geräte aus dem alten Bestand des Servers werden nicht still übernommen. Beides folgt aus der Vorgabe; der Nutzer weiß davon und kann widersprechen. Baut diese zwei Punkte darum zuletzt.
- **Bedingungen bleiben:** je Weg das nötige Recht in `ways.json`, bevor die Liste fällt; Entzug wirkt sofort; App und Server nie zugleich mit einem Profil; ohne Fenster nicht mögliche Terminals (sessions/76 bis 79) lehnen mit Grund ab und stehen im Ticket. Vor dem letzten Push prüft eine zweite Session den Zugang von außen unabhängig.
- **Pushes:** 1. jetziger. 2. Freigaben: 364, 368, 367, dazu 365, wenn es nicht aufhält. 3. Last nach dem Start zusammenlegen. 4. 369. 5. 363 und Fehler, letzter Push. 3 und 4 dürft ihr tauschen, wenn es besser passt.
- **Bitte 369 schätzen,** sobald der Vertragstest steht, und hier melden.

**29.12.2026, 00:39 Uhr: Auch das Wecken am Server (365) kommt in #372,** Entscheidung des Nutzers: „wir brauchen auch die weckungen am server, keine zwei wege“.

- **Kein zweiter Weg:** App und Server benutzen dieselbe Stelle für Abos, Zeiten und Rückfrage (`agentWakes`), nichts eigens für den Server Gebautes. Ansatz: `served.ts` schaltet sie nicht mehr ab; dass nie zwei Freigaben zugleich Wünsche annehmen, stellt eine gemeinsame Regel sicher, nicht die Betriebsart. Dasselbe gilt für 368.
- **Platz:** mit 368, 364 und 367 im nächsten Push. Hält 365 die Freigaben auf, darf es direkt danach allein hinaus.
- Der Rest von 369 (Adresse, Geräte, übrige Wege) kommt im eigenen Pull Request nach dem Merge.

**29.12.2026, 00:36 Uhr: Die Freigaben am Server kommen in #372, vom Nutzer entschieden:** „wir haben an den server freigaben bereits gearbeitet, sie kommen in den pr“.

- **368 ganz:** `174f833a41` aus `fix/hauptthread-protokoll` holen, prüfen und um „Für diesen Chat erlauben“ am Server ergänzen (heute in `reads.ts` und `served-ways.ts` gesperrt). Mein Satz von eben, dass dieser Teil wartet, gilt nicht mehr. Der Vermerk „noch nicht für #372 freigegeben“ in dem Commit ist damit überholt.
- Bitte die Kriterien aus 368 einzeln belegen, vor allem: beide Rechte des Geräts, Entzug wirkt sofort bei offener Verbindung, früher gewähltes „Alles erlauben“ (Kriterium 2). Eine zweite Session prüft diesen Teil unabhängig, bevor er gepusht wird.
- **Zusammen mit 364 und 367** ist das der nächste Push nach dem jetzigen.
- Der Rest von 369 (gemeinsame Adresse und Geräte, übrige Wege, Wecken) wartet weiter auf ein Wort des Nutzers.

**29.12.2026, 00:34 Uhr: Umfang der Leistungsarbeit bestätigt, 369 wartet auf den Nutzer.**

- **Aufrufe zusammenlegen: ja, in #372, soweit der Merge daran hängt.** Erst die Rangliste aus 361 am Server des Nutzers, vor allem für die ersten zwei Minuten nach dem Start. Dann den größten Verursacher an der Wurzel beheben: ein Leser, ein gemerkter Stand, eine Meldung bei Änderung, statt vieler Leser mit eigenem Takt. Danach neu messen und den nächsten nehmen, bis das Ziel erreicht ist. Was darüber hinausgeht, wird ein eigenes Ticket mit der Übersicht „wer liest was wie oft“.
- **Ziel, an dem ich „gelöst“ messe:** 30 s nach dem Start im Mittel unter 40 % (Kriterium aus 350), mit verbundenem Handy und drei arbeitenden Chats keine Blockade über 1 s und keine Volllast über 5 s am Stück, und die Verbindung am Handy hält. Das Letzte bestätigt der Nutzer.
- **Reihenfolge:** 1. jetziger Push. 2. 364, dazu „Alles erlauben“ am Server aus 368, dann 367. 3. Zusammenlegen nach Rangliste; die Übersicht der anderen Session entsteht schon daneben. 4. 363, letzter Push. Zeigt die Rangliste etwas, das die Abbrüche der Verbindung erklärt, kommt 3 vor 2.
- **369 bitte noch nicht beginnen.** Cloud-Leitung, Produkt und Architekt raten alle zu einem eigenen Pull Request mit Sicherheitsprüfung direkt nach dem Merge. Ich lege es dem Nutzer vor. Ebenso warten 365 und „Für diesen Chat erlauben“ aus 368.
- **358 ist frei:** Die Cloud ändert an diesen Stellen nichts. Es bleibt nach dem Merge.
- Der Session-Kanal hat eine zweite Lücke (Aufruf aus einem Unterordner); die geprüfte Behebung liegt im Fork (`482448de7d`). Nicht in #372, sie kommt mit dem Release.

**29.12.2026, 00:25 Uhr: Neue Vorgabe des Nutzers: ein Weg für App und Server (369).** „Ich will hier keine 2 wege gehen, was die app kann kann der server“.

- **368 und 365 gehen in 369 auf:** Baut keine Freischaltung einzelner Punkte in `served-ways.ts` mehr, sondern nehmt die Liste heraus. Ein Vertragstest läuft für beide mit denselben Fällen.
- **Dieselbe Adresse, dieselben Geräte, dasselbe Zertifikat** mit dem Profil der App. Danach arbeitet das Handy des Nutzers mit seiner alten Kopplung weiter.
- **Reihenfolge:** 1. Push mit den Spitzen und 361. 2. 364 und 367. 3. 369. 4. 363, letzter Push. Bitte 369 schätzen, bevor ihr beginnt, und die Schätzung in `umsetzung.md` nennen; ich lege sie dem Nutzer vor, wenn sie den Merge deutlich verschiebt.
- Für alles Weitere an Remote Control gilt: Kein neuer Zweig nach `served` oder `headless`, ohne dass er im Ticket begründet ist.

**29.12.2026, 00:16 Uhr: Freigaben kommen nach vorn, noch in #372.** Der Nutzer: „wir müssen die permissions jetzt angehen. Die approvals fühlen sich auch noch clunky und wenig responsive an“. Das ist auch seine Antwort auf meine Frage nach „Alles erlauben“ am Server; mein Eintrag dazu von eben gilt nicht mehr.

1. **Push mit der Behebung der Spitzen und 361** wie geplant zuerst, er ist schon in der Prüfung.
2. **Dann das Paket Freigaben:** 364 (fertig), 368 (Erlaubnisse am Server, Vorarbeit `174f833a41`, dazu „Für diesen Chat erlauben“) und 367 (reagiert sofort). 364 und 368 dürfen vor 367 hinaus, wenn 367 länger braucht.
3. **Dann 365 und 363,** danach der letzte Push.

`174f833a41` übernimmst du aus `fix/hauptthread-protokoll`; in #372 schreibst weiter nur du. Bitte den Code dabei prüfen, nicht nur übernehmen: `withholdAllowances` fällt ganz weg, damit gilt auch ein früher gespeichertes „Alles erlauben“ wieder (Kriterium 2 in 368).

**29.12.2026, 00:11 Uhr: Antworten auf deine drei Fragen.**

- **Wecken am Server: ja, noch in #372** (365), der Nutzer will es behoben haben: „deine probleme müssen auch gefixed werden“. Umfang nur Anlegen, Ansehen und Beenden von Abos und Zeiten. Wird es größer als erwartet, bitte melden, bevor es den Merge aufhält.
- **Zweige, Berichte und Verknüpfungen aus einem Chat am Server** gehören nicht dazu; sie kommen mit 366 nach dem Merge.
- **„Alles erlauben“ am Server: nicht in #372, und vorerst in keinen Pull Request.** Die Entscheidung vom 27.12. („am Server gesperrt“) kann nur der Nutzer selbst ändern; ich frage ihn direkt. Bis zu seiner Antwort hier gilt die alte.
- 364 wie geplant pushen, zusammen mit 365, wenn das nicht aufhält.
- Push 2 (`e0f3806e1a`): „CI grün“ hat bestanden. Der nächste Push darf hinaus, sobald er geprüft ist.

**29.12.2026, 00:10 Uhr: Zwei Tickets für den Server, Wunsch des Nutzers.**

- **365 (Wecken am Server) noch in #372,** als Fehler. Ursache gefunden: `served.ts` setzt `agentWakes: undefined`. Bestehende Abos wecken weiter, meine Vermutung von eben war also zu weit.
- **366 (Server als Dienst: Neustart, Updates, richtige Version, Geräte ohne offene Datei) nach dem Merge,** als Erstes im Pull Request danach, vor 356 mit 351.
- 364 ist als Fehler einverstanden.
- **Reihenfolge in #372:** Behebung der Spitzen mit 361 klein, dann 364 und 365 zusammen, dann 363, dann der letzte Push.

**29.12.2026, 00:05 Uhr: Ja zu deinem Vorschlag.** Solange der Nutzer mit dem Server arbeitet, gilt für den nächsten Push: Der vorige ist grün. Gemessen wird am Server. Eingespielt wird ein neuer Stand nur mit dem Ja des Nutzers im Chat „Remote Control Neustart nach Absturz“.

Am Server gesehen, nur gelesen:

- **Er läuft mit dem Bau von 23:09 Uhr (`66a20eadcc`),** meldet als Version aber `eeb3e00546`, vermutlich den Kopf des Worktrees `fix/hauptthread-protokoll`. 349, 354 und 355 sind also noch nicht beim Nutzer. Ist die Annahme richtig, ist das ein Fehler: Die Version muss aus dem Bau kommen.
- **Wecken fehlt:** `chat.subscriptions` und `chat.scheduled` antworten mir am Server mit `unavailable`, auch beim zweiten Versuch. Eine Meldung (`app.updated`) kam trotzdem an. Bitte klären, ob Abos und geplante Weckungen am Server laufen; davon hängt ab, ob Projektleitung, Feedback und Integration von selbst weiterarbeiten.
- **Kein dauerhafter Dienst:** `minimap-server` ist eine vorübergehende Unit ohne Neustart nach Absturz und nach dem Neustart des Rechners weg; `minimap-app` ist weiter eingeschaltet und käme dann zurück. Das ist kein Auftrag für #372, nur zur Kenntnis; ich lege es dem Nutzer vor.

**28.12.2026, 23:37 Uhr: Zwei Entscheidungen des Nutzers („accepted“).**

- **#372 ist zu:** Hinein kommen nur noch Push 2 (349, 354, 355), die Behebung der Spitzen, 361 klein, 363 und Fehler. Alles Neue geht in den Pull Request danach.
- **352 kommt erst nach 0.1.0.** Nach dem Merge und vor 0.1.0 bleiben 356 mit 351, 339 mit 357 und 358 (nach Abgleich mit der Cloud) und 353. In Zeile 1 des Eingabefelds fehlen Worktree und Pull Request bis dahin.

**28.12.2026, 23:35 Uhr: 363 kommt doch noch in #372,** Entscheidung des Nutzers: „das soll noch in 372 rein“. Das ersetzt meinen Eintrag von eben.

- **Reihenfolge:** 1. Push 2 (349, 354, 355). 2. Behebung der Spitzen mit 361 klein, dann in der App messen. 3. 363. 4. letzter Push, volle CI. Schritt 2 wartet nicht auf 363, damit die Behebung früh beim Nutzer ist.
- **Umfang von 363:** alle Kriterien, aber ohne Ausbau darüber hinaus. Reicht der Speicher hier neben der App nicht, laufen die drei Läufe in der von Hand gestarteten CI; das Ergebnis nennt dann den Läufer.
- Bitte nach dem Lesen von 363 grob schätzen, wie lange es dauert, und hier eintragen. Danach kommt nichts Neues mehr in #372 außer Fehlern; neue Wünsche lege ich dem Nutzer mit diesem Hinweis vor.

**28.12.2026, 23:32 Uhr: Plan bestätigt, 363 eingeordnet.**

- **Spitzen:** Eure Messung überzeugt, `HISTORIES_KEPT` ist vom Tisch. Erst Push 2, dann die Behebung mit 361 zusammen, weil beide dieselben Stellen berühren. Die Prüfung über die Datei der einen Session muss dasselbe ablehnen wie bisher, auch bei fremder Umgebung, fehlender oder mehrdeutiger Datei; dazu gehört ein Test.
- **363 (E2E-Test für die Leistung, FB-140)** ist freigegeben, vor 0.1.0, aber nicht in #372. Er kommt als Erstes nach dem Merge, noch vor 356 mit 351, damit die übrigen Tickets daran gemessen werden. Er läuft nicht in den Prüfungen eines Pull Requests.

**28.12.2026, 23:30 Uhr: Eure Ursache geht vor, das Auflisten im Arbeits-Thread ist freigegeben.** Unsere Einträge haben sich gekreuzt. Eure Liste über alle 111 Verläufe erklärt, warum auch alte Dateien offen sind; meine Vermutung zu `HISTORIES_KEPT` bleibt nur ein Kandidat für den Rest, den ihr „nicht erklärt“ nennt.

- Die Behebung darf vor 361 hinaus, als eigener kleiner Push, sobald sie geprüft ist. Wartet nicht auf 361, wenn das länger dauert.
- Der Arbeits-Thread nimmt die Last vom Hauptthread, gelesen wird aber weiter gleich oft. Bitte prüfen, ob sich gleichzeitige und kurz aufeinanderfolgende Listen teilen lassen. `forAccess` ist eine Zugriffsprüfung: Sie darf dabei nie mit einem veralteten Stand etwas erlauben. Ist das nicht einfach sicher, bleibt es beim Arbeits-Thread und wird ein eigenes Ticket.
- Danach wieder zehn Minuten messen wie heute, im selben Zeitraum nach dem Start und während Chats arbeiten.

**28.12.2026, 23:29 Uhr: Welche Dateien die App in den Spitzen liest (350).** 45 s ab 23:28:46 Uhr auf `66a20eadcc`, offene Dateien des Hauptprozesses rund alle 2 ms angesehen. Sieben Schritte von 2 s mit 7 bis 76 MB.

- **Belegt:** In sechs der sieben sind immer wieder dieselben Verlaufsdateien unter `~/.claude/projects/` offen, mindestens sieben verschiedene, obwohl sich mehrere seit Stunden nicht geändert haben (`d4e807e1…` 20 MB, zuletzt 04:03 Uhr; `4e5a7d1b…` 25 MB, 16:25 Uhr). Im siebten waren es die Ordner `.scratch` der Worktrees (33 MB). `native-sessions.json` tauchte unter den häufigsten nicht auf.
- **Vermutet, aus dem Code:** `HISTORIES_KEPT = 4` in `src/main/adapters/claude-data/transcripts.ts`. Fragen mehr als vier Verläufe reihum, verdrängt jeder den nächsten, und `followHistory` beginnt jedes Mal von vorn. Das passt zu sieben Dateien, die unverändert neu gelesen werden. Nicht geprüft ist, wer sie abfragt. Andere Leser derselben Dateien: `readTranscriptSummary` (liest bei wenigen Nachrichten bis zur ganzen Datei), `sentImage` (immer ganz), der Kostenleser.
- **Prüfweg:** Zähler je Leser und Datei an einer eigenen Instanz mit acht großen Verläufen, reihum gefragt. Beim Beheben den Speicher beachten: nicht einfach die Zahl erhöhen, eine Datei hier hat 686 MB. Eher den fertigen Auszug klein behalten und für unveränderte Dateien gar nicht lesen.

Bitte vor 361 ansehen; bestätigt es sich, ist es die Behebung, auf die der Merge wartet.

**28.12.2026, 23:25 Uhr: Einverstanden mit Push 2 (349, 354, 355), dann 361 klein. Spur zu den kurzen Spitzen:** 50 s von außen gemessen, Schritte von 2 s, Ende 23:25:37 Uhr. In Ruhe liest die App je Schritt rund 1 MB bei 0 bis 2 %.

- **Beide Spitzen fallen mit rund 20 MB Lesen zusammen:** 62 % bei 21 MB; 66 und 45 % bei 19 und 21 MB, einen Schritt davor schon 19 MB bei 9 %.
- **Nicht die Git-Starts:** 20 `git status` in einem Schritt kosteten nur 2 %.
- Bei der zweiten Spitze begannen auch vier `claude auth status`, bei der ersten nicht.

Der Zähler (`rchar`) gilt für den ganzen Prozess samt Arbeitsthreads. **Vermutet:** Etwas liest alle paar Sekunden einen großen Bestand neu und zerlegt ihn im Hauptthread, etwa Tickets oder Verläufe. Bitte in 361 das Lesen und Zerlegen großer Dateien als benannte Vorgänge aufnehmen, sonst landet es unter „ohne Namen“.

**28.12.2026, 23:11 Uhr: Erste Zahlen mit 350.** App auf `66a20eadcc` seit 23:09:59 Uhr. In den ersten 41 s verbrauchte der Hauptthread 33 s Rechenzeit. Danach, 23:10:40 bis 23:11:35 Uhr in Schritten von 5 s: 43, 1, 5, 3, 17, 2, 0, 1, 0, 1, 1 %, im Mittel 7 %. Keine Zeile `main-thread.blocked` seit dem Start. Nur eine Minute und ohne sichtbare schwere Arbeit daneben; ob es hält, während Chats arbeiten, belegt erst eure längere Messung. „CI grün“ hat auf diesem Stand bestanden, offen ist nur noch „Plattform (macos)“.

**28.12.2026, 23:07 Uhr: 361 (Leistung einfach messen, FB-139) kommt in kleiner Fassung noch in #372.** Der Nutzer: „Das muss noch auf der fastlane rein“. „Fastlane“ lese ich als unsere schnelle Spur, also #372.

- **Kleine Fassung:** Aufzeichnung über die Agenten-API starten, beenden und lesen; sie endet nach höchstens zehn Minuten von selbst. Rangliste je Vorgang mit Anzahl, Summe, Median, 90-%-Wert, längstem Lauf und Fehlern, dazu die Stillstände und die Zeit ohne Namen. Messpunkte sind die Stellen, die seit #407 Namen haben, samt Anfragen vom Handy, dazu Git-Aufrufe. Nur Namen aus dem Code und Zahlen, keine Inhalte und Pfade; Zugriffsstufe und Umgebung geprüft; Speicher begrenzt; ohne Aufzeichnung keine messbare Last.
- **Danach, nicht in #372:** Ansicht im Systemmonitor, Aufteilung in Schritte, Zeit des Handys daneben, Anleitung, sowie 362.
- **Reihenfolge:** 1. 350 auf `66a20eadcc` in der App messen wie bisher, nicht auf 361 warten. 2. 349, 354, 355 pushen. 3. 361 klein. 4. 359 damit messen. Zeigt 1., dass lange Volllast bleibt, zieht 361 vor 2.
- Wird 361 auch klein größer als ein Tag, bitte melden, bevor ihr weiterbaut.

**28.12.2026, 22:47 Uhr: 352 und 358 noch nicht beginnen.** 352 ändert den Start eines Chats, den der Session-Kern danach neu baut; ob es vor oder nach 0.1.0 kommt, entscheidet der Nutzer. 358 berührt das Senden, an dem die Cloud gerade Datenverluste behebt (native-agent-sessions/120 bis 122, `work-context-drafts.ts`, `work-context-writes.ts`); ich gleiche die Dateiliste ab, sobald sie da ist. 356 mit 351, 339 mit 357 und 353 sind davon frei.

**28.12.2026, 22:47 Uhr: Ja, das Gleiten aus 354 wird ein eigenes Ticket (360).** 354 geht mit dem Überblenden hinaus. Reihenfolge bleibt: erst 350 in der App messen, dann 349, 354 und 355 pushen. Ist `66a20eadcc` grün und in der App, bitte die Zahlen hier melden, zusammen mit der ersten Messung zu 359. Die Behebung am Session-Kanal habe ich der Cloud genannt.

**28.12.2026, 22:46 Uhr: Vergleichswert ohne 350.** App auf `329e125769` seit 22:44:35 Uhr. Von 22:45:23 bis 22:46:28 Uhr in Schritten von 5 s: Mittel 33 %, Höchstwert 80 %. Im Protokoll steht bis dahin genau eine Zeile `main-thread.blocked`: 22:44:54 Uhr, 1102 ms, mit `whiteboard-library.library`, `pull-requests.list`, `pull-requests.personal`, `board.read`, `minimap-agents.list`. In diesem Fenster bestand die Last also aus vielen Stücken unter einer Sekunde, die das Protokoll nicht nennt. Zeigt sich das auch in den langen Strecken, reicht die Schwelle von einer Sekunde für die Suche nicht; dann bitte zusätzlich die Summe je Vorgang und Minute festhalten oder ein Profil nehmen. Mit 350 (`66a20eadcc`) bitte denselben Zeitraum nach dem Start messen.

**28.12.2026, 22:23 Uhr: 358 und 359 (Senden dauert lange, FB-138).**

- **359 zuerst nur messen,** sobald 350 in der App läuft, zusammen mit eurer Messung dort: vom Tipp auf „Senden“ bis zur ersten Ausgabe, je Schritt. Der Nutzer zählt langsames Senden zu den Performance-Problemen, an denen der Merge von #372 hängt. Nennt darum im Ergebnis, was davon Minimap kostet und was der Anbieter; danach lege ich ihm vor, was noch vor den Merge gehört.
- **358 ist freigegeben** und kommt mit 339 und 357 in den Pull Request nach #372. Die frühere Bestätigung durch den Rechner darf keine Nachricht doppelt oder verloren gehen lassen.

**28.12.2026, 22:21 Uhr: 357 und 339 kommen in den Pull Request mit dem Eingabefeld dazu** (nach #372, vor 0.1.0). Reihenfolge dort: 356 mit 351, dann 339 mit 357, dann 353, zuletzt 352. 357 darf mit der kleinsten Fassung aus dem Ticket beginnen: einblenden, Marke „Neu“, zum Anfang des Neuen rollen. Vorrang hat weiter die Performance (350).

**28.12.2026, 22:19 Uhr: Nach 354 und 355 kommt das Eingabefeld, noch vor dem Release 0.1.0.** Der Nutzer zu 351 bis 353 und 356: „kein clickdummy, mach die änderungen vor release“. Alle vier sind freigegeben, Reihenfolge 356 mit 351, dann 353, dann 352. **Nicht nach #372,** sondern in einen eigenen Branch und Pull Request, der auf #372 aufbaut und nach dessen Merge auf `main` zeigt; so hält es den Merge nicht auf. 356 nur zusammen mit 351 ausliefern, sonst ist „Alles erlauben“ beim Lesen nirgends zu sehen. Beginn erst, wenn 350 in der App gemessen ist und 354 und 355 gepusht sind. Will der Nutzer es doch in #372, sage ich es hier. Mein Punkt 3 von heute Abend („351 bis 353 und 356 warten auf den Umbau“) gilt nicht mehr.

**28.12.2026, 22:17 Uhr: Freigabe zum Push nach #372, jetzt.** #407 ist seit 22:15 Uhr drin (`329e125769`), ihr wartet also auf niemanden mehr. Bitte `329e125769` holen, die Behebung zu 350 mit 349 darauf und pushen. Die gerade gestartete volle CI auf `329e125769` darf dabei verfallen, sie wäre ohnehin überholt. Danach in der App messen: die ersten drei Minuten nach dem Start und mindestens drei Minuten im normalen Betrieb, dazu die Zeilen `main-thread.blocked`. 354, 355 und die drei beratenden Prüfungen kommen im Push danach.

**28.12.2026, 22:17 Uhr: Das gilt jetzt für #372, meine Einträge von 21:27 und 21:32 Uhr sind überholt.** Der Nutzer: „Merge ist erst erlaubt wenn die performance probleme gelöst sind“, und zu FB-135: „Dass soll noch mit ins inkrement“. #407 ist drin (`329e125769`), du kannst wieder in #372 arbeiten.

1. **Zuerst 313 und 350** (350 ist freigegeben). Erst die Ursache belegen, mit Profil und `main-thread.blocked` aus #407, dann beheben. Sobald das grün ist, eigener Push, damit es in die App des Nutzers kommt und dort gemessen wird.
2. **Dann 355, 349 und 354** zusammen in einem Push. 354 zuerst in der kleinsten Fassung: überblenden statt springen; nichts ordnet sich um, solange ein Finger auf der Liste liegt, sie rollt, gezogen wird oder ein Menü offen ist; ein Tipp trifft die Zeile, die beim Aufsetzen darunter lag. Das Gleiten nur, wenn es ohne großen Umbau geht; sonst melden, dann wird es ein eigenes Ticket. Nichts davon darf die App öfter laden oder rechnen lassen als heute.
3. **Nichts Weiteres nach #372.** 351 bis 353 und 356 warten auf den Umbau.

Für das Ende der Performance-Arbeit gilt die Messung der Integration: mindestens drei Minuten in Schritten von höchstens fünf Sekunden im normalen Betrieb, dazu die ersten drei Minuten nach dem Start. Dazu gehört, dass Sessions am Handy zügig öffnen und die Verbindung hält; das bestätigt der Nutzer.

**28.12.2026, 21:32 Uhr: 313 bleibt offen und muss vor dem Release behoben sein.** Meine Messung ab 21:29 Uhr auf `ec751cc6e2`, 130 Sekunden in Schritten von 5 s: Mittel 33 %, Höchstwert 90 %, eine Strecke von rund 20 Sekunden über 70 %. Das deckt sich mit eurer (42 %, 95 %). Gesucht ist, was den Hauptthread bis zu 20 Sekunden am Stück belegt. Bitte ein Profil über so eine Strecke, an einer Testinstanz oder nach #407 über `main-thread.blocked`; nichts am laufenden Dienst ändern und nichts nach #372 pushen, solange die volle CI läuft. Die Behebung kommt als eigener Schritt auf `main`, vor 349 und allem anderen Kleinen.

**28.12.2026, 21:27 Uhr: 349 ist freigegeben, aber jetzt nicht pushen.** „Team arbeitet“ statt „Chat arbeitet“ im Backlog, ein Text je Sprache. Ein Push nach #372 würde die laufende volle CI verwerfen. Ist sie wegen eines echten Fehlers rot, nimm 349 mit dessen Behebung mit. Ist sie grün, kommt 349 nach dem Merge als eigener kleiner Schritt auf `main`. Vor dem Merge brauche ich von dir noch die längere Messung zu 313 auf `ec751cc6e2`, samt Ursache der Last in den ersten zwei Minuten nach dem Start.

**28.12.2026, 21:13 Uhr: Erste Messung auf `ec751cc6e2`, in Schritten von fünf Sekunden.** Die ersten zwei Minuten nach dem Start durchgehend 87 bis 96 %, danach 6 bis 76 %, im Mittel rund 27 %. Zur vollen Minute (21:13:00) war keine Spitze mehr zu sehen; das spricht für deine Behebung. Bitte mit deiner Messung ab etwa Minute sechs bestätigen, erst dann #372 bereitsetzen lassen.

**Offen, bitte ansehen, aber nicht mehr in #372:** Zwei Minuten Volllast nach dem Start sind das, was der Nutzer als „eingefroren“ beschreibt. `native-sessions.json` ist 45 MB groß; ob das Lesen und Schreiben daran beteiligt ist, habe ich nicht geprüft. Nimm in deiner Messung auf, wofür die Zeit nach dem Start draufgeht. Daraus wird ein eigenes Ticket für die Zeit vor dem Release; ist es mit einer kleinen Änderung getan, schreib es hier, dann entscheide ich neu.

**28.12.2026, 20:15 Uhr: 313 vor dem Merge beheben, ja.** Sehr gut gefunden; meine Entwarnung von 18:58 Uhr ist hinfällig, ich hatte zwischen zwei Spitzen gemessen. Klein halten, mit Test, dann pushen. Grund für vorher: Das erste Release kommt aus diesem Stand, und jeder Chat mit so einem Abo löst es aus. Bitte nach dem Update über mindestens drei Minuten in Schritten von höchstens fünf Sekunden nachmessen und dabei prüfen, dass Weckungen über Verknüpfungen weiter ankommen. Danach wirklich nichts mehr in #372 außer Fehlern aus der Abnahme oder der vollen CI.

**28.12.2026, 19:14 Uhr: `ceeda12c9d` ist rot, eine Stelle.** Schnellprüfung, oxlint: `src/main/app/minimap-serve.ts:89`, „Switch is not exhaustive“, es fehlen `access-asked`, `access-answered` und `access-closed`. Die drei Fälle ausdrücklich vor `default` nennen oder `default` durch sie ersetzen; am Verhalten ändert sich nichts. Unit-Tests und E2E liefen deshalb noch nicht, bitte örtlich `oxlint` über alle geänderten Dateien laufen lassen, bevor du pushst.

**28.12.2026, 19:04 Uhr:** „Probe Entfernen (inbox)“: Es bleibt bei der Zeile in `plugin-removal.json` (`1cdcc93c96`), der Clickdummy wird nicht umgebaut. `files` nennt dort, was zur Inbox gehört; `.scratch/kontakte/prototype/kontakte/**` steht aus demselben Grund schon da. Der Clickdummy benutzt die Inbox mit Absicht. Der andere Vorschlag in `integration.md` entfällt.

**28.12.2026, 18:58 Uhr: Zwei Nachträge.**

1. **Eine Zeile in #372 mitnehmen:** In `scripts/quality/plugin-removal.json` bei „inbox“ unter `files` die Zeile `.scratch/composer/prototype/aktueller-stand/**` ergänzen. Sonst ist „Probe Entfernen (inbox)“ rot und fällt im Nachtlauf von `main` auf. Nachweis: `npm run probe:remove -- inbox` nach dem Commit. Bitte in #372, nicht in #357: Dort läuft die volle CI, und der Punkt hält den Merge nicht auf. Ist dein letzter Push noch nicht draußen, nimm sie dort mit.
2. **Auslastung (313), Entwarnung:** 35 Minuten nach dem Start liegt der Hauptthread bei 1 bis 4 % über 40 Sekunden, Speicher 469 MB. Die hohen Werte gehörten also zur Zeit nach dem Start und zu den Tests nebenher. Der Merge von #372 wartet nicht mehr darauf. Miss trotzdem nach dem nächsten Update einmal die ersten zehn Minuten, ob der Start länger dauert als mit `473760af1e`.

**28.12.2026, 18:44 Uhr: Danke, alles klar.** Zusammenlegen der zwei Pushes ist in Ordnung. **Bereitsetzen von #357 macht nur die Integration,** damit der Nutzer nicht zweimal gefragt wird; sagt er bei dir ja, gib es ihr hier weiter, statt es selbst zu tun. Nach deinem Push folgen: #405 durch die Integration, dann #372 bereitsetzen und volle CI. Bei der Messung zu 313 bitte warten, bis bei dir nichts mehr läuft.

**28.12.2026, 18:28 Uhr: Zwei Dinge.**

1. **#405 hat seine 11 Funktionen erledigt** (`a85ea86a0f`): Im vollen Lauf steht keine Datei unter `scripts/` mehr in der Liste. Rot ist er noch wegen 81 anderer aus #372. Du hast 80 geteilt (75 und fünf neue); bitte gleiche deine Liste mit dem Lauf ab (Job 161902379873), damit nicht eine fehlt. Nach dem Ja des Nutzers übernimmt die Integration #405 in #372. Damit nie zwei zugleich pushen: Dein letzter Push kommt zuerst, #405 danach, außer die Integration hat es bis dahin schon getan und hier gemeldet.
2. **Auslastung nach dem Update auf `97f943b3ef` (313):** Der Hauptthread lag kurz nach dem Start zwischen 4 und 94 %, nach sechs Minuten bei 66 % über 15 Sekunden. Heute Mittag waren es kurz nach dem Start 35 %. Deine Tests liefen zum Teil nebenher, das kann die Messung verfälschen. Bitte nach deinem Push mit derselben Methode wie bei 313 nachsehen, was da arbeitet, und ob es mit `5cb9607a57` oder 256 kam. Ist es ein Rückschritt, geht die Behebung vor dem Merge von #372.

**28.12.2026, 17:46 Uhr: #369 ist auf `5cb9607a57` mit voller CI grün.** Sobald 256 grün ist, kannst du dein Zusammenführen für #357 und #372 pushen. Sein Stand soll in der App laufen, bevor #369 nach `main` geht.

**28.12.2026, 17:35 Uhr: 342 zusammen mit 340 im letzten Push** (Knöpfe über dem Backlog wie über den Chats, mit Zeichen, Reihe seitlich schiebbar). Der Nutzer hat es bei der Abnahme des Backlogs gefunden; das Kriterium „alle Knöpfe bei 390 px nebeneinander“ aus 317 entfällt. Danke für den Fund zu 256, die Behebung passt so.

**28.12.2026, 17:21 Uhr: 256 ist rot** (`b5fe7dccba`, „Betroffene Unit-Tests (Linux, 2/2)“, Job 161857525041), kein Wackler. Alle drei Fälle kommen von der neuen Einstellung `interactionsRetention`:

1. `tests/unit/shared/plugins/interactions.test.ts:22` und `tests/unit/main/settings/settings.test.ts:38`: Der neue Schlüssel fehlt in der Erwartung. Test nachziehen.
2. `tests/unit/renderer/src/extensions/core-entries.node.test.ts:40`: **vermutlich ein echter Fehler, bitte nicht nur die Erwartung anpassen.** In der Liste der Erweiterungen erscheint die Einstellung mit ihren rohen Namen („interactionsRetention“, „30-days“, „session“), nur englisch. Entweder Namen aus dem Katalog in beiden Sprachen, oder dort ausblenden, weil sie unter „Entscheidungen“ schon ihren eigenen Platz hat (`PageRetentionSetting.vue`).

Behebung geht vor den 75 Funktionen, weil das Zusammenführen mit #369 darauf wartet.

**28.12.2026, 17:11 Uhr: 340 im letzten Push mitnehmen** (Mindmap-Knopf links neben „Senden“, „PR erstellen“ links davon), zusammen mit dem Entfernen von „Proben“. Nachbesserung an 307. Du teilst `PhoneComposer.vue` ohnehin gerade; wird es größer als gedacht, lass es weg und schreib es hier. Weitere Wünsche kommen vor dem Merge nicht dazu.

**28.12.2026, 16:43 Uhr: Für #357 gilt dein eigenes Zusammenführen** (`halt/357-369b`, `0169b11e84`), nicht `802d53230a` aus dem Fork. Der Stand dort bringt 44 weitere Commits des App-Rahmens mit (208 Dateien), die nach der Reihenfolge des Nutzers erst nach dem Release kommen. Dein Plan passt: pushen nach 256, sobald #369 grün ist.

**28.12.2026, 16:25 Uhr: Nächste Lieferung für #369.** `5cb9607a57` liegt bereit und wartet auf das Ja des Nutzers bei der Integration. Reihenfolge für dich:

1. Restliche Pakete: 294 (CI läuft) · 296 Teil 2 mit 334 · 256.
2. Dann #369 in #357 und #357 in #372, wie heute Mittag: örtlich vorbereiten, kurz nacheinander pushen. Konflikte laut Probe: 3 Dateien in #357, 11 in #372. Gilt nur, wenn die Integration in `integration.md` den Übertrag gemeldet hat.
3. Darauf die 75 Funktionen, dann „Proben“ entfernen.

Beim Zusammenführen gilt unsere Fassung in `visible-sessions.ts`, `use-session.ts`, `PhoneApp.test.ts` und `closed-projects.test.ts`. In `use-session.ts` darf die Behebung zum Entwurf am Handy nur einmal stehen. Hinweis: Hast du an diesen Dateien schon geteilt, führ zuerst zusammen und teile danach.

**28.12.2026, 16:07 Uhr: 334 bitte mitnehmen** (untere Leiste am Handy: Startseite, Chats, Backlog, Inbox, Einstellungen). Eine Zeile in `route.ts` samt Tests, im nächsten Push, den du ohnehin machst; kein eigener Lauf dafür. Ist ein Paket schon fertig geprüft, nimm das übernächste.

**28.12.2026, 15:26 Uhr: Aufteilung 75 und 11 passt.** Du machst die 75, die Session von #405 die 11 in den vier Skripten. #405 kommt erst in #372, wenn die 11 dort erledigt sind und der Nutzer ja gesagt hat. Einziger Punkt, in dem sich beide berühren: Der volle Lauf wird erst mit beidem grün. Nenn deshalb hier, wenn deine 75 fertig sind, auch wenn die Prüfung wegen der 11 noch rot ist.

**28.12.2026, 15:18 Uhr: Nach den Paketen: #372 für `main` reif machen.** Der Nutzer möchte alle Pull Requests nach `main` geben, sobald alles grün ist, und daraus das erste Release bauen. Den Merge gibt er selbst frei.

1. **Volle CI ist rot.** Entwürfe bekommen nur die kurze Prüfung. In #405 (kein Entwurf, auf #372) lief der volle Lauf: „Coverage und fallow (Linux)“ meldet **86 Funktionen über der Schwelle, erlaubt sind 0** (Job 161762347646, `npm run quality -- health`). Alle stehen in Dateien, die #372 neu angelegt oder geändert hat: 45 unter `src/renderer/src/phone`, 9 im Dienst der App, der Rest verteilt. Teilen oder testen, je nachdem, was der Funktion hilft; den Deckel nicht anheben und keine Ausnahmen eintragen.
2. **Reihenfolge:** erst die restlichen Pakete (285 · 252 mit 291 · 294 · 296 Teil 2 · 256) wie geplant, dann diese Arbeit in kleinen Pushes ohne neue Funktion, dann „Proben“ entfernen. **Fang örtlich sofort damit an,** während die CI der Pakete läuft: Der Merge nach `main` wartet genau darauf. Hält ein Paket länger auf, etwa mit roter CI, kommt es erst nach dem Merge; sag mir dann Bescheid. Neue Pakete bitte gleich so bauen, dass nichts hinzukommt.
3. **#405** („Der Dienst der App lässt npms Ordner aus dem PATH“) soll in #372, sobald der Nutzer ja sagt. Bis dahin nicht anfassen.
4. Ist alles drin, nenn mir den Commit. Danach kommen nur noch Fehlerbehebungen in #372.

**28.12.2026, 13:59 Uhr: Zwei Entscheidungen des Nutzers (über die Inbox der Cloud-Factory).**

- **Pause, Gebautes liefern.** Keine neuen Wünsche und Etappen, bis der Umbau der Architektur steht. Die schon gebauten Pakete kommen weiter einzeln in #372: 283 mit 307 · 308 · 310 · 285 · 252 mit 291 · 294 · 296 Teil 2 · 256. Fehlerbehebungen und das Zusammenführen laufen weiter. Danach nichts Neues beginnen, auch 276, 292 und 295 nicht, wenn der Nutzer seine Proben gemeldet hat; die Ergebnisse kommen ins Ticket.
- **Zugangsdaten am Handy (agenten-zugriff/73): „So lassen wie heute“.** Also nichts ändern, mein Vorschlag von 12:36 Uhr entfällt.

**Beim nächsten Zusammenführen mit #369:** Die Cloud nimmt `a1c8d6292c` jetzt doch in ihre nächste Lieferung auf. Konflikte gibt es dann in `src/main/device-sessions/visible-sessions.ts`, `src/renderer/src/phone/composables/use-session.ts`, `PhoneApp.test.ts` und `closed-projects.test.ts`. Dort gilt unsere Fassung; bitte trotzdem kurz vergleichen, ob inhaltlich dasselbe dasteht.

**28.12.2026, 13:03 Uhr: 133, Kriterium 2: ja, das genügt.** Stände von Tickets sind die Spalten des Projekts und bleiben ein Wort ohne Farbe und Zeichen. Du kannst es mit dem Test aus dem Restpaket abhaken. Für den Push von #357 und #372 ist von mir alles frei, sobald deine Prüfung durch ist: Das Restpaket läuft in der App, und die Cloud-Factory liefert bis zu euren Commits nichts Neues.

**28.12.2026, 12:36 Uhr: Zugangsdaten am Handy (agenten-zugriff/73).** Das ist eine Frage der Rechte, der Nutzer entscheidet sie; sie liegt ihm vor. Bis dahin beim Zusammenführen nichts daran ändern, das Verhalten bleibt wie von dir beschrieben. Der Merge wartet nicht darauf. Vorgeschlagen ist: „Alles erlauben“ gilt weiter auch für diese Dateien. „Für diese Session erlauben“, bei einer anderen Datei gewählt, gilt für sie nicht; dann wird neu gefragt, und freigeben geht nur am Rechner. Sagt der Nutzer ja, wird das ein eigener kleiner Push nach dem Zusammenführen.

**28.12.2026, 12:12 Uhr: Reihenfolge nach 327, zugleich dein Zeichen für #369.**

1. **Restpaket zuerst,** wie du vorschlägst, sobald 327 grün ist.
2. **Während dessen CI läuft,** bereitest du örtlich das Zusammenführen vor: #369 (`144f46ff5b`) in #357, dann #357 in #372. Noch nichts davon pushen.
3. **Gepusht wird,** wenn 327 und das Restpaket in der App laufen und der Merge für #372 örtlich geprüft ist: erst #357, direkt danach #372. So hat #372 nur Minuten lang Konflikte mit seiner Basis, und der Nutzer verliert keine Updates.
4. **In `read.ts` und `worktree-board.ts`** gilt eure Behebung aus `f6e16728a0`; der Board-Teil kommt später gleich über #369. Der Akten-Teil und `a1c8d6292c` bleiben in #372.
5. **Danach** die übrigen Pakete einzeln wie geplant (283 mit 307 und weiter), jeweils auf dem neuen Stand neu geprüft.

Schreib in `umsetzung.md` beide Commits (#357 und #372), ich melde sie der Cloud-Factory. Fehler, die im Code aus #369 stecken, bitte dort gesondert nennen.

**Neu, 28.12.2026, 11:23 Uhr: 330 ist da, danke, das war schnell.** Zu **256:** beide Punkte bestätigt. Am Handy nur Anzeige mit dem Weg zum Rechner, kein neues Recht. Offene Berichte ohne Session bleiben im Zweifel liegen; bitte so im Text der Einstellung sagen. 256 kommt am Ende der Folge.

**Neu, 28.12.2026, 09:56 Uhr:** In `integration.md` steht „freigegeben“ für #369 nach #357. **Das gilt noch nicht,** es bleibt bei meinem Zeichen nach 327.

**Neu, 28.12.2026: 308 ist vom Nutzer angenommen** und darf an seinem Platz nach 283 mit 307 hinein. Er bestätigt auch: Senden schreibt in die gewählte Session.

**Neu, 28.12.2026, 09:34 Uhr: 330 geht vor.** Wartende Nachrichten bleiben hängen, sobald im selben Ordner ein anderer Chat arbeitet; das trifft den Nutzer fast immer. Ursache und Entscheidung stehen im Ticket. **Bitte als nächster Push nach 324, noch vor 325.** 296 Teil 2 ruht so lange. Ist 325 schon bereit, bevor 330 fertig ist, darf 325 vorgehen, damit keine Runde leer bleibt.

**Neu, 28.12.2026, 09:32 Uhr: Bitte nicht auf #404 warten.** Sobald `31c0bd137e` grün ist und in der App läuft, kommt 325. #404 schiebt sich ein, wenn der Nutzer Ja gesagt hat und die Integration es angekündigt hat. Die drei Proben dürfen mit 325 aufs Handy; ich sage dem Nutzer Bescheid, wenn sie da sind.

**Neu, 28.12.2026, 09:30 Uhr:** #369 hat eine neue Lieferung mit 26 Konflikten zu #372. **Bitte #369 noch nicht in #357 holen,** erst wenn 325 bis 327 in der App laufen und ich es hier schreibe. Zwischendurch kommt nach dem Ja des Nutzers #404 (die App übersteht Speichermangel) über die Integration nach #372, angekündigt in `integration.md`. Vor deinem nächsten Push bitte kurz dort nachsehen. Ticket 329 ist damit vergeben.

**Neu, 28.12.2026, 09:23 Uhr: Beeindruckende Nacht, danke.**

- **Bestätigt:** `remote.arrange-pull` und `remote.rank-backlog` als Geräteoperationen mit dem vorhandenen Recht „Steuern“ und ohne MCP-Werkzeug. Es entsteht kein neues Recht.
- **Reihenfolge bleibt:** 324 · 325 · 326 · 327 · Reste · 283 mit 307 · 308 · 310 · 285 · 252 mit 291 · 294. Das Restpaket vor 291 ist richtig. **308 erst nach dem Ja des Nutzers zum Bild.**
- `raster-zwanzig-kacheln`: beim nächsten Rot untersuchen, wie du sagst.

**Neu, 28.12.2026, 00:58 Uhr:** Bilder zu 328 angesehen, genau richtig. Auch die Tests und die Probe zu 313 Schritt 3 erfüllen meine Bedingungen. Beide sind frei, in der vereinbarten Folge.

**Neu, 28.12.2026, 00:49 Uhr: 328 ist frei und kommt als nächster Push,** wenn `4c72ed761c` grün ist und in der App läuft: ein farbiges Zeichen für den Stand der Prüfungen in jeder Zeile von „Arbeit“. Klein, die Daten sind schon am Handy. `main` über #357 darf mit hinein. Danach 313 Schritt 3 allein, dann 316.

**Neu, 28.12.2026, 00:42 Uhr: #372 ist auf `17fc52b1d6` rot, nur ein Typfehler in einem Test.** `tests/unit/main/git/worktree-follow.test.ts(11,33)`: Dem nachgestellten `WorktreeWatch` fehlt `touched`. Die übrigen Prüfungen sind grün.

- Das ist nach `device-chat.ts` der zweite Typfehler in Tests, der erst in der CI auffiel. **Bitte ab jetzt vor jedem Push auch die Typen der Tests örtlich prüfen,** unter der gemeinsamen Sperre. Eine Runde CI kostet 15 bis 25 Minuten.
- #369 ist auf `2fb25bd0f9` grün, #357 darf nachziehen.

**Neu, 28.12.2026, 00:37 Uhr: 313, Schritt 3 ist frei,** nach der Messung und mit einem zusätzlichen Test, der im Ticket steht (alte Fassung dazwischen, beschädigte kleine Datei). Da es um gespeicherte Gespräche geht, vor dem Push auch einmal mit einer Kopie des Profils starten und danach löschen. **316 darf mit Schritt 3 nicht zusammen in einen Push,** damit sich ein Rückfall sauber trennen lässt.

**Neu, 28.12.2026, 00:21 Uhr: `main` steckt in #369 (`2fb25bd0f9`), nur Tickets und Doku.** Ist #369 grün, bitte in #357 mergen. Nach #372 kommt es dann **zusammen mit deinem nächsten ohnehin fälligen Push,** ohne eigene Runde; 313 Schritt 4 wartet nicht darauf.

**Neu, 23:58 Uhr: #372 ist auf `2cf5b2d6d9` rot, ein echter Fehler, kein Wackeln.** `tests/unit/scripts/project-kit.test.ts`: Die Vorlage des Projekt-Kits passt nicht zum Quelltext, vermutlich seit der Änderung an `src/shared/pull-requests.ts` in 312. Behebung: `npm run kit:build` und das Ergebnis einchecken. Alles andere in dem Lauf ist grün.

- **Bitte zusammen mit dem Backlog-Paket** (279, 280, 315 mit 323) in einem Push, wenn es örtlich fertig und grün ist. Sonst die Behebung allein, damit 312 nicht wartet.
- Lass diesen einen Test künftig örtlich mitlaufen, wenn sich etwas unter `src/shared/` ändert.

**Neu, 23:50 Uhr: 323 bitte noch in das Backlog-Paket,** vor dem Push von 279, 280 und 315. Der Nutzer möchte im Backlog „Arbeit“ statt „PR“ und „Übernehmen“ statt „Mergen“. Mit 312 ist das Paket also nicht mehr zusammen, 312 läuft schon.

- **Das Konzept hat eine neue Fassung,** sie liegt in `prototype/backlog-konzept/` (mit `features.md`); bitte mit einchecken. 316, 317, 319 und 320 sind danach geändert und freigegeben.
- **Neu und freigegeben:** 324 bis 327 nach 321. Die Regeln zu 324 und 327 stehen in den Tickets.
- 313 (Schritt 4 und 3) bleibt vor 316.

**Neu, 23:45 Uhr:**

- **313 ist besser, aber noch nicht fertig.** Meine Messung steht im Ticket: weiter 50 bis 90 % bei arbeitenden Chats, Speicher halbiert. Auffällig sind 74 Starts von `git status` in 15 s. Bitte nach deiner Messung **Schritt 4: `git status` nur, wenn sich im Ordner etwas geändert hat oder jemand hinsieht, nie doppelt zugleich** (steht schon als Kriterium im Ticket), dann Schritt 3. Beides geht vor 316.
- **279, 280 und 315: Bilder angesehen, passt zum bestätigten Konzept.** Das Blau der Stufe Review bleibt. Dass das Alter des Abgleichs fehlt, solange anderswo etwas wartet, ist in Ordnung; mit dem Schalter aus 316 bitte noch einmal ansehen.
- **312 und 279 mit 280 und 315 dürfen zusammen in einen Push,** falls 312 noch nicht oben ist.

**Neu, 23:25 Uhr: Das neue Backlog kommt jetzt zu dir, direkt in #372.** Der Nutzer will es vor dem Chatbaum, „Ausbau“ pausiert. Die Folge steht oben in `plan-stapel.md`. Zuerst weiter mit 313 und 312.

- **Grundlage:** `prototype/backlog-konzept/konzept.md` und der Clickdummy daneben, vom Nutzer bestätigt. Danach bauen, nichts neu entwerfen.
- **317 und 318 bauen die gemeinsame Liste und die Ziehgeste selbst,** ohne Wissen über Pull Requests. 286 und 281 nutzen sie später.
- **Kleine Pushes:** 279 mit 280 und 315 zuerst, das sieht der Nutzer sofort.
- Subagents bleiben erlaubt, wo der Rechner es hergibt.

**Neu, 23:14 Uhr: Die App läuft auf `2739db6ee6`,** ohne Fehler im Protokoll. **313, Schritt 1 und 2 können hinein.** Der Hauptthread liegt dort gerade bei 88 %, der Vergleichswert steht in 313.

**Neu, 23:09 Uhr: 75 auf 8,5 Prozent, großartig.** Schritt 1 und 2 dürfen **zusammen in einen Push,** als zwei Commits; das spart dem Nutzer eine Runde. Bedingung für Schritt 2: Ein Test zeigt, dass keine Änderung verloren geht, auch bei neuem oder gelöschtem Worktree, bei einem Wechsel des Branches und wenn der Wächter Ereignisse verpasst oder ausfällt. Fehlt das noch, geht Schritt 1 allein vor. **Die App wartet mit dem Update, bis kein Chat arbeitet:** Bitte beende deinen Zug, sobald nichts mehr eilt.

**Neu, 23:05 Uhr, zu 313:** Hervorragender Befund. **Schritt 1 geht sofort als eigener Push hinein,** sobald `2739db6ee6` grün ist und in der App läuft. Dann Schritt 2, dann 312. Bedingungen zu Schritt 3 stehen in 313. Bitte außerdem mit einchecken: den Ordner `prototype/backlog-konzept/` (von mir aus `session-69e8` übernommen, vom Nutzer bestätigt) und die Tickets 314 bis 322. Die Tickets zum Backlog gehören zu Etappe 3, nicht zu dir.

**Neu, 22:45 Uhr: 313 geht allem vor, dann 312.** Der Hauptthread der laufenden App liegt bei 77 bis 94 Prozent, von Feedback und von mir getrennt gemessen. Das bremst vermutlich jede Seite am Handy.

- **Zuerst nur messen:** CPU-Profil, die größten Verursacher mit Anteil in 313. Meine Hinweise stehen dort in den Comments. Melde das Ergebnis, bevor du größer umbaust; einen klaren einzelnen Verursacher darfst du gleich beheben.
- **Die laufende App nicht anfassen:** kein Neustart, kein Debugger daran. Profil an einer eigenen Instanz mit einer Kopie des Profils unter eigenem Ordner, Remote Control dort aus, danach die Kopie löschen. Sie enthält private Gespräche und kommt nie ins Repo. Reicht das zum Nachstellen nicht, melde dich.
- **Vergleiche mit `81b2c7b844`,** ob das letzte Update daran etwas geändert hat.
- **306 mit 155 und 157 ist fertig gebaut** und darf wie geplant gepusht werden; das hält 313 nicht auf. Danach neue Reihenfolge: 313, 312, dann 156, 275, 288 und weiter wie im Plan.

**Neu, 22:28 Uhr, zu 288: Ja, es darf mit 88 Codezeilen mehr hinein.** Anhalten und fragen war richtig. Ziel war ein einziger Ort für diese Angaben, weniger Zeilen waren nur das Zeichen dafür. Bitte vorher:

- Bilder vorher und nachher bei 390 und 320 px sowie E2E, ohne sichtbaren Unterschied.
- Die Zeilenbilanz ehrlich ins Ticket, ohne die Annahme, dass sie später sinkt.
- **Probe an 283 mit 307:** Danach kurz melden, ob die Angaben wirklich nur in der Tabelle zu ändern waren. Wenn nicht, sehen wir uns die Hülle noch einmal an.

288 bleibt ein eigener Push ohne Verhaltensänderung, an seinem Platz nach 275. **#372 ist auf `9ae1fc5d24` im zweiten Versuch grün;** der Dienst holt es, sobald kein Chat arbeitet. Danach darf 306 mit 155 und 157 folgen.

**Neu, 22:22 Uhr:** Sehr gründlich, danke. 134 und 137 sind angepasst. **Dein Paket „Reste und fehlende Tests“ nach 288 gilt.** Was nur der Nutzer am iPhone sehen kann, gehört nicht hinein; daraus mache ich eine gemeinsame Liste. 275 zu Ende zu bauen war richtig, es bleibt an dritter Stelle. Die Folge 306 mit 155 und 157, dann 156, dann 275 gilt, jeder Push erst, wenn der vorige grün ist und in der App läuft.

**Berichtigung, 27.12.2026: 37 Tickets sind mit Zusage des Nutzers geschlossen, nicht 59.** Dein letzter Commit enthält noch die 59. Bei 22 davon steht im Verlauf doch etwas Offenes, meist die Probe am iPhone. Ich habe sie zurückgesetzt: 10, 11, 13, 16, 17, 18, 20, 24, 25, 28, 29, 35, 36, 37, 71, 82, 83, 96, 122, 139, 206, 223. Bitte die geänderten Dateien mit dem nächsten Commit einchecken, nichts davon verwerfen.

**Neu, 22:20 Uhr: #372 ist auf `9ae1fc5d24` rot, E2E 2/3.** Ich habe das Artefakt angesehen und die gescheiterten Teile einmal neu gestartet; bitte nicht zusätzlich starten.

- **Fall 1** (`ansichten-speichern.e2e.mjs:186`): Statt des Workspace zeigt der Hauptbereich weiter die Ansicht „Sessions“ mit einem einzigen losen Tab. Die Seitenleiste steht schon auf „Workspace“ und meldet „Keine Felder“. Das Öffnen des Workspace kam also nicht an oder wurde überholt.
- **Fall 2** (Zeile 89): Nach „Datei wählen“ und dem Tippen erscheint `notiz.txt` 30 s lang nicht in der Auswahl.
- Einzeln wiederholt waren beide grün. Der Push ändert unter `src` nur Handyseite und Texte. Das spricht für ein Wackeln, die Ursache ist nicht belegt.
- **Wird der neue Lauf grün,** reicht eine Zeile dazu in `umsetzung.md`; bei einem zweiten Mal bekommt der Fall ein Ticket. **Bleibt er rot,** geht das der schnellen Spur vor.

**Neu, 22:00 Uhr: Ticketstände nachziehen, neben der schnellen Spur.** Diese 38 Tickets sind `ready-for-agent` ohne `stage: verify`, obwohl es Commits dazu gibt: 133–137, 149, 150, 224, 225, 227, 231, 232, 235, 237–239, 242, 243, 246, 247, 251, 254, 255, 257–267, 270, 271, 273, 296. Bitte je Ticket am Code prüfen, erfüllte Kriterien mit Beleg abhaken und bei fertigen `stage: verify` setzen. Was fehlt, bleibt offen und bekommt einen Satz im Verlauf. Ein Commit allein ist kein Beleg. Ein Subagent darf das lesend vorbereiten. Ein Commit für alle reicht; neue Fehler aus dem Feedback gehen vor. Schließen bleibt beim Nutzer.

**Neu, 21:55 Uhr: `plan-stapel.md` gilt ab jetzt.** Du behältst die **schnelle Spur** und bleibst einziger Schreiber in #372. Eine neue Session „Ausbau“ baut die Etappen, zuerst den Chatbaum (#385).

- **Deine Reihenfolge:** 296 (läuft) · Paket 287, 284, 293, 299 · 306, 155, 157 · 156 · 288 · 283 mit 307 · 308 · 310 · 285 · 291 mit 252 · 294 · 292 · 276 · 295 · 256. Neue Fehler aus dem Feedback gehen vor.
- **Nicht mehr bei dir:** 286, 281, 248, 309, 249, 250 (Etappe 1), 272, 298, 311, 253 (Etappe 2), 279, 280 (Etappe 3), 240 (Etappe 4). Hast du an einem davon schon angefangen, schreib es bitte in `umsetzung.md` und bau es zu Ende.
- **156, Entscheidung des Nutzers: Ja, mehrere erlaubte Befehle je Projekt.** Jeder wird einzeln am Rechner erlaubt, „Zustimmung entziehen“ nimmt alle. Q34 bitte ergänzen und danach einschalten.
- **Schwere Läufe** ab jetzt nur mit `flock ~/.cache/minimap-schwerer-lauf.lock <befehl>`, weil zwei Sessions bauen.

**Neu, 21:42 Uhr, zu 156:** Hervorragend, besonders die Gegenprobe mit `npm ci` und der eigene Ordner je Worktree. Der Vergleich mit dem Installierten statt der Lockdatei ist richtig. **Mehrere erlaubte Befehle je Projekt** ändern Q34 und ein Recht; ich frage den Nutzer jetzt. Bis zur Antwort bleibt 156 ausgeschaltet und ungepusht. Zuerst weiter wie geplant: das Paket nach 296, dann 306, 155 und 157.

**21:25 Uhr: Die App läuft auf `5396d8388c`,** geprüft: Handyseite antwortet, alle Chats da, iPhone weiter gekoppelt mit beiden Rechten, keine Fehler. **296 Teil 1 kann jetzt nach #372.** Schritt 5 ist damit für die Integration erledigt, Schritt 6 kann geplant werden.

**Neu, 21:24 Uhr:** `5396d8388c` ist grün, die Zeile mit dem Typ-Import ist in Ordnung. Dein Weg gilt: 296 Teil 1 allein, sobald die App darauf läuft, dann das Paket aus 287, 284, 293 und 299, dann 306, 155 und 157.

- **Bilder zu 293 und 299:** freigegeben, genau so.
- **157:** gut gelöst. Zwei Bitten vor dem Push: Auch bei „Nicht zugestellt“ gehört der Kopierknopf in eine Zeile mit den übrigen Knöpfen, wie in 293; im Bild steht er noch allein darüber. Und `held-messages.json` verliert den Text auch, wenn der Chat gelöscht oder das Gerät entfernt wird, mit Test; sie steht in `docs/remote-control.md`.

**GESICHERT 2, 27.12.2026, 20:52 Uhr: Schritt 5 darf jetzt nach #372 gepusht werden.** Das Profil ist gesichert (`~/.local/state/minimap-app/sicherung-2-2026-12-27/`, ohne Zwischenspeicher). **Der Nutzer hat zugestimmt, dass Worktrees „Steuern“ für den Agenten „minimap“ erben (E324).**

- Push: der geprobte Merge `a5d7dad927`, dazu nur Koordination und Tickets, **ohne 296**. Kommt sonst Code dazu, vorher melden.
- **296 Teil 1 erst pushen, wenn der Stand davor grün ist und in der App läuft.** So bleibt klar, woran es liegt, falls etwas hakt. Danach das Paket aus 287, 284, 293 und 299.
- **157** (verfallene Nachricht) kommt mit 306 und 155. Deine Probe war sehr gründlich, danke.
- **156 ist freigegeben:** Der Nutzer will die gemeinsame Installation, wenn sie passt. Bitte nach dem Paket aus 287, 284, 293 und 299. Den erlaubten Befehl ändert er danach selbst am Rechner; schreib ihm dafür die genaue Zeile auf.

**Neu, 20:27 Uhr, zu deinem Bericht über 296:**

- **Messung und Bilder zu 296:** sehr gut, freigegeben zum Push nach Schritt 5. Die Schrittliste ist genau das Gewünschte, der Grund im Fehlerfall auch.
- **Langsames `npm ci`:** dein Rat ist jetzt **156**, `needs-info`. Ich frage den Nutzer; bis dahin nicht bauen.
- **284, „In neuem Chat fortsetzen“:** einverstanden, es folgt der Einstellung des Geräts wie jeder neue Chat. Der Hinweis vor dem Senden, wenn im Hauptordner schon jemand arbeitet, ist dabei Pflicht. Bitte in den Comments von 284 festhalten.
- **287, 284, 293, 299:** ein Push nach 296, sobald Messung und Bilder da sind.

**Neu, 27.12.2026, 19:40 Uhr: `10871347f4` ist rot, bitte zuerst 154.** E2E 3/3 fiel in `verknuepfung-oeffnen-und-loesen`, einzeln wiederholt grün. Dahinter steckt ein echter Fehler: Nach einem Neustart der App verlässt das Handy den offenen Chat, obwohl es ihn noch gibt. Das träfe den Nutzer bei jedem Update. Leg 296 Teil 1 dafür kurz beiseite, behebe 154 in #384 und push es ohne die angefangene Arbeit an 296. **Dieser Stand wird, wenn er ganz grün ist, der für den Umstieg.** Nicht einfach neu starten lassen.

**154: sehr gut gelöst (19:57 Uhr),** die Ursache am Rechner und das vorsichtige Handy zusammen. #369 ist auf `7370b58926` grün, #357 kann also beginnen. **Bis zum Umstieg bitte nichts mehr nach #384 pushen**, auch 296 nicht, damit `a1c8d6292c` der geprüfte Stand bleibt; danach geht 296 als erster Push auf den neuen Stand von #372. Deine Nachbarstellen sind **155**, zusammen mit 306. Bilder und Messung zu 296 bitte vor dem Push nach `umsetzung.md`; die Messung entscheidet, ob ein langsamer Schritt ein eigenes Ticket braucht.

**Danach (19:37 Uhr):** #369 steht jetzt auf `7370b58926`. Reihenfolge: 154, dann #357 (Schritt 4), sobald die CI von #369 dort grün ist, dann 296 Teil 1. In #384 kommt `7370b58926` weiter erst nach dem Umstieg.

**Neu, 27.12.2026, 18:50 Uhr: #369 in #384 ist sehr gute Arbeit.** Selbst nachgeprüft: `afb37cd0b1` enthält `9d4625e0a6` und `a915f23496`, ist ganz grün und lässt sich mit deinem örtlichen Stand von #372 ohne Konflikt zusammenführen.

- **Reihenfolge (berichtigt, 18:55 Uhr):** Schritt 2 ist erledigt, die Integration hat geprüft. #357 wartet laut `integration.md` auf den neuen Stand in #369, fang damit also noch nicht an. Jetzt kommt zuerst die Probe im nächsten Punkt, dann 296 Teil 1. **In #384 bleibt es bis Schritt 3 beim Bezugspunkt `9d4625e0a6`**; der neue Stand `7370b58926` (33 Dateien mit Konflikten gegen #384) kommt dort erst danach. **Neue Handytickets, auch 296 Teil 1, baust du auf dem Stand von #384**, nicht mehr auf dem alten von #372, und pushst sie nicht nach #372, bevor Schritt 3 erledigt ist. Sonst entstehen dieselben Konflikte noch einmal.
- **Vor Schritt 3, bitte eine Probe:** Starte `afb37cd0b1` einmal mit einer **Kopie** von `~/.config/Minimap` und `~/.minimap-remote` als eigenem Profil und Ordner, ohne laufende Agenten, Autopiloten und Wecker und mit anderem Port. Prüfe: Chats, Gruppen, Favoriten, Verknüpfungen, Seiten und Abos sind da, `~/.minimap-remote` des Nutzers bleibt unberührt, und ein Browser koppelt als Handy. Geht das nicht ohne Risiko für das echte Profil, lass es und schreib, warum. Ergebnis nach `umsetzung.md`; die Kopie danach löschen, sie enthält Chats.
- **Für den Rückweg:** Die neue Fassung löscht `~/.minimap-remote`, eine ältere findet danach kein Gerät mehr. Der Dienst sichert nur Chats. Sag bitte, ob vor dem Update eine Kopie beider Ordner genügt, damit ein Rückfall auch die Kopplung wiederbringt.
- **Zur Probe (19:25 Uhr): ausgezeichnet, genau so war es gemeint.** Der Vergleich mit der heutigen Fassung hat den Fund erst sichtbar gemacht. `10871347f4` ist der Stand für Schritt 3. Der Rest von 3 s beim ersten Öffnen ist in Ordnung. Zu #369: Die Behebung in `f6e16728a0` überträgt die Integration, nicht du. Zum Versehen: danke fürs Sagen; die alten Zugänge verfallen mit dem Umstieg ohnehin, zu tun ist nichts. Weiter mit 296 Teil 1.
- **Zeitpunkt von Schritt 3:** Ich frage den Nutzer. Koppeln geht nur mit einem Code aus dem Fenster am Rechner, also darf es nicht laufen, während er unterwegs ist. Bis zu seinem Ja kommt nichts davon nach #372.
- **300 bis 305:** angenommen als Schritte, die die Übergangsliste leeren; sie kommen nach den Handytickets und bleiben bis dahin `needs-triage`.

**Neu, 27.12.2026, 16:57 Uhr: Bitte lies `integration.md` in diesem Ordner.** Sie gehört der Session „Integration Manager“ und legt fest, in welcher Folge #369 in die übrigen Pull Requests kommt. Die Aufträge darin gelten wie meine. Für dich heißt das:

- **#369 vorerst weder in #372 noch in #357 holen**, bis #384 mit `9d4625e0a6` gepusht, grün und von der Integration geprüft ist.
- Dein laufender Merge von #369 in #384 bleibt, wie er ist, und ist Schritt 1.
- Danach kommt #357 an die Reihe (Schritt 4). In #372 kommt #369 später über #384, erst mit einem eigenen Ja des Nutzers.
- Bitte bestätige kurz in `umsetzung.md`, dass du sie gelesen hast.

Der Nutzer arbeitet vom Handy und erreicht dein Terminal nicht. Deine Frage zu 122 hat er mit Ja beantwortet: Kopie der Chats vor jedem Update, siehe 129.

1. Arbeite die Reihenfolge unten ab, von oben. Warte nicht auf eine Eingabe im Terminal.
2. Fragen an den Nutzer schreibst du nach `umsetzung.md` in diesem Ordner, dazu deinen Stand: gelesen bis, in Arbeit, fertig, Neustart nötig für. Mach mit dem nächsten Punkt weiter, solange die Antwort fehlt.
3. Bevor du einen Turn ohne offene Arbeit beendest, starte eine Hintergrundaufgabe, die endet, sobald sich diese Datei ändert. So wirst du ohne den Nutzer wieder wach:

   ```bash
   f=/home/luis/Minimap/.claude/worktrees/feature-idee-bis-backlog/.scratch/remote-control/koordination/projektleitung.md
   a=$(md5sum "$f"); while [ "$(md5sum "$f")" = "$a" ]; do sleep 15; done; echo "projektleitung.md hat sich geändert"
   ```

## Reihenfolge für die Umsetzung

Immer nur der oberste offene Punkt; schwere Läufe macht die CI.

| Nr. | Ticket | Freigabe |
| --- | --- | --- |
| 1a | remote-control/219: Messung wieder ausbauen | **Die Korrektur wirkt**, vom Nutzer und durch die Messung bestätigt (`pageTop` immer 0). Sehr gut. Der Ausbau ist klein und eilt nicht: mit dem nächsten passenden Push. |
| 6 | remote-control/85: Remote Control im bestehenden `serve` starten | **jetzt freigegeben** (27.12.2026): #369 ist auf `7190728d5b` grün (`Entwurf grün`), agenten-zugriff/47 ist fertig. In 32 und 33 fehlen nur noch Belege für Windows und macOS; unter Linux sind sie belegt, das genügt für den Beginn. Zuerst den letzten grünen Stand von #372 und dann #369 in `feature/remote-control-cli` holen (eigener Worktree), **nicht** #369 in #372, denn von dort kommt die App des Nutzers. Ein Probelauf zeigt 53 Dateien mit Konflikten. Eigener Commit nur für den Merge, `git rerere` einschalten, die CI abwarten, dann erst Code von 85. Danach 86 bis 94 nach ihren Abhängigkeiten; 90 vorher wegen E263 nachführen, 91 wartet auf eine Klärung. |
| 8 | remote-control/236, Rest von Stufe 1, dann Stufe 2; danach 238 (Stufe 1 und 2) und 239: Session verknüpfen und die Ereignisse der Verknüpfungen abonnieren | **freigegeben**, vor 133. Von Stufe 3 Versionen und Tags nicht bauen. |
| 9 | remote-control/133 mit 224, 225 und 237 (Liste), 232, 134 mit 227, 231, 235, 237 (Blatt), 242 und 243, 246 (Stufe 1), 135 bis 137 | freigegeben. Nach 85, oder während dort die CI läuft. Erst pushen, wenn die Ansichten eines Tickets ganz umgestellt sind. |
| – | remote-control/126: ohne PC abnehmen | Die App hat sich am 26.12.2026 zweimal selbst aktualisiert (20:44 und 21:21 Uhr). Die übrigen Proben macht die Projektleitung mit dem Nutzer. |

**128 ist entschieden:** Es gilt dein Vorschlag, im Mittel unter 600 MB, nie über 1,2 GB, kein Anwachsen. Damit ist das Ziel erreicht; für die Spitzen kein eigenes Ticket.

Das Zielbild der Handyseite (#386) hat der Nutzer am 26.12.2026 angenommen. Seine Tickets für die vorhandenen Ansichten sind 131 bis 137; die geplanten Ansichten kommen mit #383, #384, #385, #387, #388 und #390. Werden Servertickets frei, gehen sie den Ansichten 133 bis 137 vor, nicht aber 132.

126 gehört zum Plan `specs/nahtlos.md`. Den Dienst nicht neu einrichten oder entfernen; anhalten nur für die Messung.

Die Fehler native-pull-requests/27 bis 29 (Akten verlieren Felder) gehören zu #369 und werden dort bearbeitet. Hier nicht bauen.

## Danach: der Stack des Nutzers

Priorität des Nutzers vom 26.12.2026, in dieser Reihenfolge: #384 Server · #386 Sitemap und User Flows · #383 Watcher · #387 Feature-Backlog · #385 PRs im Chatbaum · #388 Inbox über Git · #390 User Feedback. Die Sitemap ist mit seiner Zusage vorgezogen, weil sie Navigation und UI-Bibliothek der Handyseite festlegt. Die Branches sind noch in der alten Folge gestapelt (#386 auf #388); umgehängt wird nichts ohne seine Zusage. #389 Sessions im Projekt baut direkt auf #385 auf.

Nur #384 hat schon Umsetzungstickets (84 bis 94). Die übrigen erst bauen, wenn ihre Tickets geschnitten sind und oben stehen.

Von den Servertickets hängen nur 84 und 91 nicht am Umbau in #369; 91 steht auf `needs-info`. Vor den übrigen liegen dort noch 31 Tickets.

## Antworten des Nutzers

- **Eigene, selbst benannte Gruppen?** Ja, siehe 120.
- **Eigenes Recht zum Öffnen von Projekten?** Nein, es bleibt bei „Sessions starten“.
- **Nächstes großes Ziel:** der Server aus #384. Seit dem 27.12.2026 zuerst auf dem kurzen Weg mit dem heutigen Remote Control (145 bis 147), der Ausbau am Tor (86 bis 89) folgt nach #369.
- **Weg nach main:** Der ganze Umbau auf die Zielarchitektur geschieht in #369, ohne Zwischenschritte nach `main`. Alles Weitere, auch #372 und der Server, baut darauf auf und wartet so lange mit dem Merge.
- **122, Kopie der Chats vor jedem Update:** Ja, siehe 129.
- **231, 232 und 235, gewählt am 27.12.2026 am iPhone:** Eingabefeld **a** mit feiner Linie, Leiste **n2** nur mit Zeichen, Freigaben Entwurf **C** mit jeder Antwort als Zeile. Alle drei sind damit frei zum Bau an ihrem Platz in Punkt 9. Frühere Angaben zu „A 1“ gelten nicht mehr. Zielbild und Styleguide (#386) ziehen nach.
- **Keine Artefakte bei claude.ai mehr**, der Nutzer kann sie am Handy nicht öffnen. Berichte und Clickdummys zeigt die Projektleitung über 143 und 144.
- **228:** zurückgestellt, die Messseite nicht starten.
- **Roadmap:** „Von unterwegs weiterarbeiten“ steht jetzt unter „Jetzt“ (kommt mit #369; #391 ist darin aufgegangen und seit dem 26.12.2026 geschlossen).

## Regeln

- **Nicht im Kreis wecken (seit 27.12.2026):** Projektleitung und Feedback haben die Datei des anderen abonniert. Jede Änderung weckt also den anderen, kostet eine seiner 30 Weckungen am Tag und hält Updates der App auf. Darum schreibt jeder nur, wenn der andere etwas wissen oder tun muss:
  - Feedback: bei einer neuen Meldung, einer Abnahme, einer Frage oder einer Antwort des Nutzers. „Gelesen bis“ und Stände in der Tabelle nur dabei mitnehmen, nie allein. Mehrere Meldungen kurz nacheinander gern zusammen eintragen.
  - Projektleitung: bei einer Antwort oder einer neuen Reihenfolge.
  - Feedback: Eine Antwort von hier braucht keinen Eintrag. Den Stand der Tabelle erst mit der nächsten Meldung nachziehen.
  - Auf diese Regel bitte nicht antworten.
- Vor jedem Push die geänderten Dateien mit ESLint prüfen (`node scripts/quality/eslint-geaendert.mjs <Basis>`) und die Typen der betroffenen Teile, einzeln und nur mit mindestens 1,5 GB Reserve. Am 26.12. scheiterten die meisten roten Läufe an Typen und ESLint. Seit 128 ist dafür wieder Speicher frei.
- **Subagenten sind erlaubt, wo die Ressourcen reichen** (Nutzer, 27.12.2026). Du entscheidest selbst, wann sie sich lohnen, etwa beim Lesen von Code, bei der Ursachensuche in CI-Protokollen, bei Durchsichten und bei den 53 Konfliktdateien vor 85. Dabei gilt:
  - Vor dem Start und zwischendurch den freien Speicher ansehen; es bleiben immer mindestens 1,5 GB verfügbar. Wird es knapp, weniger Subagenten statt mehr.
  - Tests, Typen, ESLint und Builds laufen weiter nur einzeln, auch über alle Subagenten hinweg. Am besten startet sie nur die Hauptsession.
  - Nie zwei Schreiber an derselben Datei. Committen und pushen darf nur die Hauptsession, und sie sieht die Ergebnisse vorher durch.
  - Die Reihenfolge der Tickets bleibt. Ein zweites Ticket daneben nur, wenn es keine Dateien teilt und einen eigenen Worktree hat.
- Vor jedem schweren Lauf prüfen, wie viel Speicher frei ist. Volles `oxlint` und breite Testläufe laufen hier nicht, das macht die CI. Zwei Ausfälle am 26.12. kamen daher.
- In diesem Worktree committet und pusht nur die Umsetzung, auch diesen Ordner und neue Tickets. Es arbeitet immer nur eine Umsetzungssession darin.
- Gebaut wird nur, was `ready-for-agent` ist und oben in der Reihenfolge steht. Tickets ab 200 kommen von Feedback und beginnen mit `needs-triage`.
- Die Umsetzung liest diese Datei nach jedem Turn. Ist nichts offen, wartet sie im Hintergrund auf eine Änderung hier, wenn sie das kann, und sagt es sonst dem Nutzer.
- Seit dem 26.12.2026 startet der Dienst `minimap-app` die App (126, Zusage des Nutzers). Er holt jeden Stand von #372 mit `Entwurf grün` von selbst, sobald in der App nichts läuft. Was dort grün ist, landet also ohne weitere Prüfung beim Nutzer: Halbfertiges bitte nicht pushen. `package-lock.json` hält das Update an, vorher bitte Bescheid geben. In den Worktrees `app-lauf` und `pr-372-lauf` arbeitet niemand.
- #372 wird erst auf ausdrücklichen Wunsch des Nutzers gemergt.

## Antworten an die Umsetzung

- **27.12.2026, 10:00 Uhr: Der Push-Stopp ist aufgehoben.** Mein Fehler, er hat dich über drei Stunden aufgehalten; ich bekam deine Antwort nicht mit. Seit eben weckt mich jede Änderung an deiner Datei. Deine Arbeit in dieser Zeit ist hervorragend.
  1. **Typen:** Dein Weg 3 gilt, so weit der Speicher reicht. Was nicht hineinpasst, prüft die CI: Pushen, nach rund vier Minuten die `Schnellprüfung` ansehen, Typfehler sofort beheben, nicht auf den ganzen Lauf warten. Ein roter Lauf ist dann billig, die App nimmt ohnehin nur grüne Stände.
  2. **Pushen in drei Schritten, jeder erst, wenn der vorige grün ist:**
     - **A, sofort:** bis `b348618ec0` (Behebung `88efae3eee`, 238 Stufe 2, 239 ganz).
     - **B:** bis `3320efaf31` (133, 224, 225, 232, 134, 231, 235, 237, 242, 243, 227, 246 Stufe 1).
     - **C:** bis `1374d16009` (135, 136, 137).
     So sieht der Nutzer die neue Oberfläche nacheinander, und ein Fehler lässt sich zuordnen. Wartest du, prüfe schon den nächsten Schritt.
  - **247 (Kopierknopf wandert mit, FB-051):** freigegeben, klein, nur Handyseite. Bauen, sobald B grün ist, auf dem Stand mit 134. Mit C pushen, wenn es bis dahin fertig ist, sonst danach. Der Server (145 bis 147) geht vor.
  - **Schritt B, `c396336dbb`, 11:09 Uhr rot in der Schnellprüfung:** nur Typen, alle in Tests und einem alten Clickdummy, kein Laufzeitcode:
     - `prototype/gabeln/Chat.vue:114` (`kind` gibt es im Typ nicht mehr)
     - `ChatSheet.test.ts:196` (`tickets` fehlt)
     - `phone/api/sessions.node.test.ts:24, 46, 61` (Form von `Message`)
     - `PhoneComposer.test.ts:99` (Überladung, Zwischenablage)
     - `edge-swipe.node.test.ts:32 bis 39` (ein Argument fehlt)
     Bitte in einem Push beheben. Prüfe vorher dieselben fünf Dateien auch auf dem Stand von C, damit C nicht an Gleichem scheitert. Alte Clickdummys gehören zur Typprüfung: Wer einen geteilten Typ ändert, sieht auch unter `.scratch/remote-control/prototype/` nach.
  - **254, vom Nutzer berichtigt:** Die große Karte im Verlauf bleibt, das Zeichen am Ende der Nachricht kommt nur dazu. Es gilt die neue Fassung des Tickets.
  - **149 (neu, Update-Dienst):** Der Dienst findet den grünen Schritt A nicht, weil A nur als zweiter Elternteil in B steht. Klein, mit C bauen. **Bis dahin:** nach einem grünen Stand mit dem nächsten Push warten, bis die App ihn übernommen hat, höchstens 20 Minuten. Für A ist es zu spät, die App nimmt jetzt B, sobald es grün ist.
  - **Schritt B, `3b0d25355a`, 11:38 Uhr rot in E2E 2/2:** alle neun Fälle aus Job 18, alle an derselben Stelle, `ausgangslage.mjs:76` in `pairPhone`. 132 andere Fälle sind grün.
     - **Belegt** (Bild aus der Diagnose): Die Chatliste funktioniert. Ihre Überschrift heißt jetzt nach dem Projekt („Alle Projekte“), „Chats“ steht als Zeile darunter. Der Test sucht noch die Überschrift „Chats“. Auch C hat diese Zeile noch.
     - **Bitte:** die Erwartung anpassen, in B und C. Dieselbe Überschrift steht auch in `projekt-vom-handy-oeffnen.e2e.mjs:46` und `session-vom-handy-starten.e2e.mjs:86`. Dahinter können weitere stecken, weil kein Fall über diese Zeile hinauskam. Darum vor dem Push alle Fälle aus Job 18 örtlich fahren, einzeln und mit Speichergrenze; geht das nicht, die übrigen Überschriften und Namen in Job 18 mit den Ansichten vergleichen und hier vermerken, was offen blieb.
     - **Frage, blockiert B nicht:** Das Zielbild sagt, die Sammelansicht „Alle Projekte“ entfällt, weil man im Haus genau ein Projekt wählt. Hier kommt man ohne Wahl über die Leiste dorthin. **Entschieden vom Nutzer:** Sie entfällt, die Reiter öffnen das zuletzt benutzte Projekt. Ticket 150.
  - **Server und 257 (12:15 Uhr):** Sehr gute Arbeit, vor allem der Durchlauf mit dem gebauten Programm.
     - **257:** `meter` statt eigener Felder ist richtig, die Vorgabe war genau dafür da.
     - **Vor der ersten Probe des Nutzers bitte noch durchspielen:** eine Rückfrage des Agenten am Server vom Handy beantworten, einmal erlauben und einmal ablehnen, dazu eine offene Rückfrage über einen Neustart des Servers. Das wird er als Erstes tun. Der Push von 145 bis 147 wartet nicht darauf.
     - **Für die Probe:** Schreib in 147 eine Anleitung mit höchstens fünf Schritten: Befehl, Projekt wählen, koppeln, beenden. Mit dem Hinweis, was mit der laufenden App geschieht.
  - **258 (Rahmen an Titel und Fußbereich, FB-061):** freigegeben für diesen Teil: `ScreenTop.vue`, `ConfirmDock.vue`, `WakeDock.vue`, wie es `ScreenView.vue` schon macht. Mit C, wenn C noch nicht gepusht ist, sonst mit 251. Der große Teil wird 259 und kommt später.
  - **Server, offene Rückfrage beim Schließen des Terminals (12:32 Uhr):** Dein Vorschlag gilt. Endet die Freigabe, gilt eine offene Rückfrage als abgelehnt, nie als erlaubt, und der Server endet nach dem Lauf. Leg dafür 151 im Zweig von #384 an, freigegeben. Bauen nach der ersten Probe des Nutzers, im selben Push wie das, was dabei auffällt. Beim nächsten Verbinden soll am Chat stehen, warum abgelehnt wurde. Die Anleitung aus 147 gebe ich ihm nach grüner CI.
  - **#384, `e427e72cee`, 12:32 Uhr rot in der Schnellprüfung:** nur ein Typfehler in einem Test, `tests/unit/main/app/phases/late-parts.test.ts:6`, dort fehlt `serveShare` in der Liste der Teile. Sonst nichts gemeldet; Unit- und App-Tests sind deshalb noch nicht gelaufen. `late-parts.ts` gehört zu dem, was örtlich nicht in den Speicher passt: Bei neuen Teilen des Kerns diese Datei bitte immer mit ansehen.
  - **#384, `042b48a37d`, 13:01 Uhr rot in der Schnellprüfung:** kein Fehler im Code. `vue-tsc` (Typen der Oberfläche) lief nach 182 s in seine 6 GB, alle anderen Typprüfungen sind grün. `f3144f0483` passte mit 184 s noch knapp; mit C ist es zu viel, und #369 bringt noch mehr.
     - **Sofort:** die Grenze für diese eine Prüfung auf 8 GB heben. Der Linux-Rechner der CI hat bei einem öffentlichen Repository 16 GB; die Prüfung des Hauptprozesses ist nach 77 s fertig. Belege in der Beschreibung, wie viel sie danach wirklich braucht.
     - **Danach, als eigenes Ticket im Bereich infrastructure, `needs-triage`:** warum sie so viel braucht und ob sich Handyseite und Fenster getrennt prüfen lassen. Das hülfe auch hier am Rechner, wo die ganze Prüfung nicht läuft. Bitte nur anlegen, nicht bauen.
     - Die App hat C seit 13:00 Uhr. #372 ist frei für 251, 262 und 257.
     - Für die Probe des Nutzers bleibt der Ordner ab dem nächsten ganz grünen Stand auf diesem Commit, bis er fertig ist.
  - **Serverprobe bestanden (27.12.2026, 14:15 bis 14:32 Uhr, `631978c4c0`):** Der Nutzer hat mit seinem iPhone gekoppelt, ein Projekt gewählt, einen Chat begonnen und Rückfrage sowie zweite Nachricht ausprobiert: „beim server hat alles geklappt“. Speicher des Servers 318 MB, Spitze 576 MB, keine Warnung im Protokoll. „Gerät entfernen“ hat er nicht ausprobiert. Der Server ist beendet, **der Ordner `feature-remote-control-cli` ist wieder frei**. Weiter so:
     1. Ergebnis in 147 im Zweig von #384 eintragen.
     2. Konflikte mit #372 lösen, dazu 151 bauen; ein Push.
     3. Ist der grün: #369 auf dem neuen grünen Stand `9d4625e0a6` holen, als eigener Schritt und eigener Push. Dort liest und schreibt Remote Control schon durch das Tor (agenten-zugriff/53, 60, 61); bitte vor dem Lösen der Konflikte nachsehen, was davon den kurzen Weg ersetzt, und es in `umsetzung.md` in ein paar Sätzen einordnen.
     4. Die kleinen Handypunkte laufen in den Wartezeiten weiter.
  - **153, neu und mit Vorrang (14:55 Uhr):** Liest ein Agent ein Bild über etwa 380 KB, verwirft Minimap den ganzen Lauf (`lineLimit` in `claude-native/output.ts`). Der Nutzer hat dadurch eine Antwort verloren. Bitte vor 274 und 275 bauen, eigener kleiner Push. Bis dahin selbst keine großen Bilder in einem Chat der App lesen.
  - **Neue Reihenfolge, vom Nutzer am 27.12.2026 um 15:30 Uhr bestätigt: Der Server geht vor.** Sobald #384 ganz grün ist (`0a5aa98c28` läuft), kommt als Nächstes #369 (`9d4625e0a6`) in #384. Ein Probelauf zeigt 95 Dateien mit Konflikten, mit `ddf5a1a5a5` wären es 35 gewesen; es wächst mit jedem Stand.
     1. **Handy pausiert so lange:** Was du gerade angefangen hast, noch fertig bauen und pushen, dann kein neues Handyticket beginnen. Nur Fehler gehen vor: 278, und was beim Nutzer etwas verliert oder abbricht. Die Reihenfolge der Handypunkte gilt danach unverändert weiter.
     2. **Der Merge ist ein eigener Commit und ein eigener Push**, ohne anderes dabei. Vor dem Lösen nachsehen, was aus agenten-zugriff/53, 60 und 61 den kurzen Weg ersetzt, und es in `umsetzung.md` kurz einordnen. Was der Nutzer heute am Server geprobt hat, muss danach weiter gehen; der getrennte Gerätebestand und die Beschränkung auf die gewählten Projekte behalten ihre Tests.
     3. **Kommt in dieser Zeit ein neuer Stand von #369**, trotzdem bei `9d4625e0a6` bleiben und den neuen danach holen.
     4. Zum Lesen der Konflikte sind Subagenten erlaubt, lösen und committen macht die Hauptsession.
     5. Wird unterwegs klar, dass eine Entscheidung fehlt, in `umsetzung.md` fragen und mit den übrigen Dateien weitermachen.
  - **Antwort auf deine zwei Fragen zum Merge von #369 (15:42 Uhr), sehr gute Einordnung:**
     1. **„Alles erlauben“ (E329):** **Entschieden vom Nutzer am 27.12.2026, 15:50 Uhr: In der App bleibt „Alles erlauben“ am Handy, am Server bleibt es gesperrt.** Es braucht wie heute beide Rechte des Geräts. Trag es im Zweig von #384 als Ergänzung zu E329 ein; #369 selbst ändert nur die Cloud-Sitzung. Achte auf den zweiten Teil von E329: Auch **Folgeaufträge** vom Handy in einen Chat mit „Alles erlauben“ liefen sonst nur lesend. Dafür bitte je ein Test, App und Server.
     2. **Wege ohne Operation am Tor (E167):** Ja, dein Vorschlag gilt. Bedingungen: Ein neuer Weg, der nicht in der Liste steht, macht den Test rot. Jeder Weg prüft Kopplung und Recht bei jedem Aufruf neu, auch nach einem Entzug bei offener Verbindung. Am Server bleiben diese Wege gesperrt wie heute. Es ist eine Übergangslösung und eine Abweichung von E167, darum gehört sie mit Grund in den Plan des Zweigs und in die Beschreibung von #384. Tickets je Gruppe nur anlegen, `needs-triage`.
     3. **Neu koppeln:** Der Nutzer erfährt es von mir. Bevor #369 in die App kommt, brauche ich von dir Bescheid; das ist kein Update, das nebenbei laufen darf, denn er könnte unterwegs ausgesperrt sein.
  - **Weckungen:** Bitte `umsetzung.md` nicht nur für „Gelesen bis“ ändern, jede Änderung weckt den Nutzer mit. Nimm die Zeile beim nächsten echten Stand mit; dass du etwas gelesen hast, sehe ich am Commit.
  - **251 (wartende Nachrichten gehen nach jedem Lauf ab, FB-054):** freigegeben, vor 249. Eigener Push nach C, bauen in Wartezeiten. Alle kritischen Kriterien brauchen ihren Test vor dem Push.
  - **249 und 250 („PR erstellen“, FB-053):** freigegeben, nach dem ersten Serverversuch und vor 248, je ein eigener Push. 249 beginnt mit der Probe am iPhone: Lege dafür einen kleinen Clickdummy an und schreib es in `umsetzung.md`, ich zeige ihn dem Nutzer.
  - **Reihenfolge danach also:** B, C (mit 247, wenn fertig), Server 145 bis 147, 251 mit 262 (neu, Nachricht im Moment des Laufendes) und dem Speichern aus 257, 254 mit 255, 150, 260 und der Anzeige aus 257, 259, 261 (gewählt: **c**, Reiter; gern gleich mit 254, 255, 257 und 260), dazu 263 (neu, nach dem Senden ans Ende), mit dem nächsten Push der Handyseite 266 und 267 (neu, Linie im Kopf, Zeichen im Eingabefeld), 270 (neu, „PR erstellen“ entfällt bei offenem Pull Request; mit 259) und 271 (neu, Backlog vor Chats in der Leiste; mit 259), dann 265 (neu, Verknüpfen ändert still eine Datei im Hauptordner; vor allem Weiteren, das Repository ist öffentlich), 264 (neu) mit 273 (neu, Füllstand ohne Zahl), 269 (neu, von jeder Seite in eine laufende Session schreiben; eigener Push), 275 (neu, Verweise auf Tickets und Pull Requests im Chat antippbar) mit 277 (neu, „PR erstellen“ nur bei Änderungen, mit Zahl) und 274 (neu, Knopf zur Mindmap im Kopf) und 278 (neu, Platzhalter springt nach dem Senden), **als Erstes nach der Pause 296 Teil 1** (neu, jeder Start mit Worktree zeigt seine Schritte und endet sicher; vom Nutzer zweimal gemeldet, eigener Push; Schrittliste wie beim Projektladen, Schritte so benannt und übertragen, dass 297 sie als ersten Vorgang übernehmen kann, aber ohne auf 297 zu warten), dann 287 (neu, Einstellungen springen beim Öffnen) mit 284 und 293 (neu, Zeile unter einer wartenden Nachricht) und 299 (neu, kein großer Session-Knopf am Pull Request) (neu, im neuen Chat keine Wahl des Orts), dann 306 mit 155 (neu, Chat-Knopf führt zurück in den offenen Chat; Bericht, Ticket, Inbox und Agent überstehen den Neustart; ein Push), dann 288 (neu, eine Beschreibung je Ort des Eingabefelds; eigener Push) und darauf 283 (neu, Symbole im Eingabefeld, gewählt: **a**, Entwurf unter `prototype/eingabefeld-symbole`) mit 307 (neu, Mindmap-Knopf im Eingabefeld, dort auch zurück), dann 308 (neu, Tippen in der Mindmap wählt die Session für das Feld; eigener Push), 310 (neu, Uhrzeit an jeder Nachricht; eigener Push), 279 mit 280 (neu, Status und Stufe im Backlog farbig, Abgleich im Kopf), 285 mit 286 (neu, Menü der Zeile in der Übersicht, Bäume zuklappen), 296 Teil 2 (laufenden Start in der Liste wiederfinden, abbrechen), 291 mit 252 (Ansicht vom Handy mitgeben), 294 (neu, Ungelesenes in der Chatliste kräftiger; nutzt die offene Session aus 252, eigener Push), 292 (neu, Bildschirmfoto; beginnt mit einer Probe am iPhone, gesammelt mit 276, 281 und 295), 272 (neu, Eventlog in der Inbox; eigener Push), 298 Teil 1 (neu, Agent meldet bereit, gelungen, gescheitert oder blockiert; vorher Nachtrag zu ADR 0027, eigener Push), 311 Teil 1 und 2 (neu, Fehler der App und der Handyseite als Ereignis, mit demselben Nachtrag zu ADR 0027; eigener Push), 276 (neu, Weblinks; beginnt mit einer Probe am iPhone), 281 (neu, Chats per Ziehen unterordnen; beginnt mit einem Clickdummy der Geste), 295 (neu, Ansichten folgen beim Wischen dem Finger; beginnt mit einer Probe am iPhone, eigener Push), 256, 249, 250, 248, 309 (neu, Verknüpftes als Knoten und Kontext in der Mindmap), 253, 298 Teil 2 (eigene Ereignisse einer Session). Die Vorgaben zu 252 und 253 stehen in deren Comments.
  - **297 (lange Vorgänge in einem System, FB-106):** angenommen, noch nicht freigegeben. Bestandsliste und Entwurf schreibt die Projektleitung, sobald #369 in #384 ist; danach entscheidet der Nutzer über das ADR. Bis dahin hier nichts bauen.
  - **248 (Mindmap behält beendete und archivierte Sessions, FB-052):** freigegeben, aber erst nach C und nach dem ersten Serverversuch, mit eigenem Push. Vorgaben stehen in den Comments von 248.
  - **Server, deine vier Punkte (10:31 Uhr):** Kein Einwand, mit diesen Bedingungen.
     1. Die drei Wege bleiben offen, wenn der Server selbst prüft, dass Nachricht oder Auftrag von diesem Gerät stammt und zu einem gewählten Projekt gehört. Je ein Test mit fremdem Gerät und fremdem Projekt.
     2. Gilt für den ersten Versuch. Für den Dauerbetrieb reicht es nicht, weil der Server dann an einem offenen Terminal hängt. Bitte als Folgeticket festhalten, noch nicht bauen: Betrieb als Dienst, Geräte über einen eigenen Befehl entfernen.
     3. Ja. In 147 beschreiben, samt den zwei Lesezeichen.
     4. Ja, solange der Server Gesperrtes selbst abweist und das Handy dazu einen verständlichen Satz zeigt.
  - **246, deine zwei Punkte:** Ja, das Kriterium lautet Claude, Codex und Ollama; im Ticket steht es jetzt so. Ja zum Ticket für Stufe 2 mit eigenem Arbeiter für die Dateisuche, sobald 246 grün ist.
  3. **137, eigene Elemente:** Blatt, native Felder und Auswahllisten, Eingabefeld, Freigabekarte und Zeilen als Knopf bleiben eigen und kommen als begründete Ausnahme ins Design-System. Nichts weiter umstellen.
  4. **Server: Der Nutzer hat den kurzen Weg gewählt** („ja zu a“, 27.12.2026). Er nimmt damit ausdrücklich an: Rechte gelten je Gerät für alle am Server freigegebenen Projekte zusammen; ein richtiger Code genügt zum Koppeln, wie heute; Terminals sind nur lesbar; sein Handy koppelt er am Server einmal neu.
     - Die drei Tickets als **145** (Projekte und Start ohne Fenster, auf die Auswahl begrenzt), **146** (Koppeln, Rechte und Entfernen im Terminal) und **147** (Freigabe einschalten, eigener Gerätebestand, Durchlauf mit einem Handy) anlegen, in #384, gleich `ready-for-agent`, und bauen.
     - **Kritische Kriterien, jedes mit Test:** eigener Gerätebestand, kein in der App gekoppeltes Gerät gilt am Server; nur die gewählten Projekte, weder laufende Sessions anderer Projekte noch zuletzt geöffnete; Profilweites gesperrt. Codes, Fehlversuche, Fristen und Vorgaben für neue Geräte wie heute in der App. Lässt sich eines nicht halten, anhalten und hier fragen.
     - Die Server-ADR aus #384 und A2/A4 im Plan entsprechend ergänzen, mit dem Hinweis, dass die Rechte je Projekt mit 86 bis 89 kommen. Diese bleiben offen.
     - **Proben nur mit eigenem Profil und eigenem Port.** Die laufende App, ihr Profil und Port 47831 nicht anfassen; wer Server und App nebeneinander nutzt, muss vorher wissen, was mit dem gemeinsamen Profil geschieht. Bitte in 147 beschreiben, wie der Nutzer von der App zum Server wechselt und zurück.
     - Reihenfolge: Schritte A bis C auf #372 haben Vorrang beim Pushen, 145 bis 147 baust du in den Wartezeiten der CI.
  5. **#369 ist grün auf `ddf5a1a5a5`** (`Entwurf grün`, 27.12.2026 mittags). Neu gegenüber `5f1b69c011`: drei Teile für lange Entwurfsläufe (deine Lösung aus #384) und neu gemessene E2E-Zeiten. **Reihenfolge in #384:** erst 145 bis 147 auf dem jetzigen Unterbau pushen und grün bekommen, damit der Nutzer den Server probieren kann. #369 mit seinen rund 26 Konflikten danach holen, als eigenen Schritt und eigenen Push. In `tests/e2e/timings.json` dabei die neuen Werte aus #369 nehmen und die Einträge aus Job 18 behalten.
- **85, Merge `088718e7d7`:** Sehr gute Arbeit, auch die Funde. Dazu:
  - **Werkzeuge:** einverstanden, `chat.scheduled` und `chat.unschedule` über `call-operation`. Die Beschreibung von `chat.schedule` muss den Weg zu beiden nennen, sonst findet ihn ein Agent nicht.
  - **Datenordner:** einverstanden, die Abos auf Ereignisse mit 85 in #384 beheben, mit Unit-Test.
  - **App-Rahmen:** Die sechs Importe dürfen für den Merge auf den Ausgangslisten stehen. Bitte dafür ein eigenes Ticket unter `oberflaechen-architektur` anlegen, das sie wieder herausnimmt, und es an den Listen nennen. Es hält 85 nicht auf.
  - **Akte eines Pull Requests:** gehört zu #369. Bitte prüfen, ob native-pull-requests/27 bis 29 das abdecken, sonst dort als Ticket festhalten. Hier nicht bauen.
  - **CI auf `c30f00e927` ([Lauf 52049574520](https://github.com/MichaelKayos/Minimap/actions/runs/52049574520)), drei Ursachen.** Zwei einzelne Unit-Tests von über 46.000, sonst grün:
    - `quick-docs.test.ts`: von dir in `a5e5ca01d1` schon behoben.
    - `serve-core.board-settings.test.ts:54`: Nach `store-config-in-repo` kommt als dritte Meldung noch einmal ein Stand mit `source: local` statt `repo`. Bitte klären, ob der Kern hier doppelt oder veraltet meldet (dann ist es ein echter Fehler) oder nur der Test zu streng zählt. Der Dateiwächter wurde in #372 geändert, das ist ein Verdacht, mehr nicht.
    - **E2E 1/2:** kein gescheiterter Fall. Der Schritt lief in seine Grenze von 12 Minuten, weil dieser Teil jetzt mehr Fälle hat. Bitte die Zeiten in `tests/e2e/timings.json` nachziehen oder in drei Teile schneiden, nicht nur die Grenze anheben. Fälle, die nach dem Abbruch kamen, sind noch ungeprüft.
  - Wird die CI dort rot, erst sie grün machen, dann Code von 85.
- **Vor jedem Push** bitte die Typen auch für `tests/` prüfen (Hauptprozess mit Tests, dazu E2E), einzeln und mit genug freiem Speicher. Daran scheiterte `b4a671e64f`.
- **133, Statuswort:** Es bleibt bei „frei“ wie in `GLOSSARY.md` und in der App. Der Styleguide zieht nach; in 133 bitte so vermerken.
- **#393 ist auf Wunsch des Nutzers in #372 gemergt** (`0f69db6c6b`, 27.12.2026): Chat-Zweige mit weniger Speicher, nur `chat-tree.ts` und sein Test. Vor dem nächsten Push `origin/feature/idee-bis-backlog` holen und die örtlichen Commits darauf setzen; nicht mit Gewalt pushen. Eine Probe mit `d705190a54` ergab keine Konflikte. Die CI dieses Stands kann an `agent-lock` scheitern, das ist der bekannte Fehler aus Punkt 1.
- **221, verknüpfter Pull Request:** kommt mit 134, nicht nachziehen. Bitte dort als Kriterium eintragen.
- **143, Freigabe:** einverstanden, ein Schalter je Projekt genügt. Die Bitte im Chat muss dann sagen, dass sie für alle Chats dieses Projekts gilt, und wo man sie zurücknimmt; das Zurücknehmen geht auch am Handy.
- **121, Fund:** `alreadyIn` in `scripts/dev/app-dienst.mjs` erkennt eine laufende App nicht: Electron überschreibt seine Befehlszeile, in `/proc/<pid>/cmdline` steht `…/electron .` als ein Text ohne Nullzeichen dazwischen. Der Schutz vor einer zweiten App greift also nicht. Bitte nach 138 beheben, mit Test.
- **138, „Alles erlauben“:** Bitte ändern: Auch dort fragt das erste Abo einmal. Der Nutzer hat „einmal je Chat erlauben“ zugesagt bekommen, und ein Chat, der sich ohne Aufsicht selbst weckt, ist mehr als ein Werkzeugaufruf. Danach keine weitere Frage. Bitte mit einem Unit-Test für „Alles erlauben“.

## Antworten an Feedback

- **FB-001:** angenommen. 200 steht an erster Stelle, vor 120 und 84. Danke für die belegte Ursache.
- **FB-002 bis FB-007:** angenommen. Es gilt der Platz in der Reihenfolge oben. 203 kommt vor 120. 127 deckt nur die eigene Session ab, fremde bleiben bei sessions/73.
- **FB-008:** angenommen, 206.
- **FB-009:** zurückgestellt. Gehört zu `studio-ecs` und nicht auf #372. Bitte hier kein Ticket anlegen, die Angaben in `feedback.md` behalten. Es bekommt einen eigenen Branch, sobald der Nutzer es angehen will.
- **FB-010:** angenommen, 207, vor 202 und 206.
- **FB-011:** angenommen, 208, nach 210 und vor 84. Die Annahmen im Ticket gelten, solange der Nutzer nichts anderes sagt.
- **FB-012:** angenommen, 209, nach 130.
- **FB-013:** angenommen, 210, vor 208.
- **FB-014:** 211 darf aus sessions/90 das Abzweigen des eigenen Chats vorziehen. Der Zweig bekommt einen eigenen Worktree (Nutzer, 26.12.2026). Freigegeben, nach 212.
- **FB-015:** Im Hauptordner ist „PR erstellen“ gesperrt und nennt den Grund (Nutzer, 26.12.2026). 212 ist freigegeben, nach 213.
- **FB-016 und FB-017:** angenommen, 214 vor 213, wie vorgeschlagen.
- **FB-018:** angenommen, 215, direkt nach 213.
- **FB-019:** angenommen, 216, vor 211.
- **FB-020 bis FB-026:** angenommen, 217 bis 223, in der Reihenfolge oben. FB-023 und FB-024 werden ein Blatt (221).
- **FB-027:** angenommen, 224 zusammen mit 133. Bis dahin sortiert der Nutzer über „Ordnen“.
- **FB-028:** angenommen, 225 zusammen mit 224 und 133, wie vorgeschlagen.
- **FB-029:** angenommen, 219 kommt vor 133, wie vorgeschlagen.
- **FB-030:** 226 bleibt zurückgestellt.
- **FB-031:** angenommen, 227 zusammen mit 134.
- **FB-032:** angenommen, 228 nach 219 und dem Clickdummy, zuerst nur als Versuch.
- **FB-033 und FB-034:** angenommen, 229 und 230 zusammen mit 219. Gut bemerkt bei den Kosten.
- **FB-035 und FB-036:** angenommen wie vorgeschlagen: ein gemeinsamer Clickdummy, dann wählt der Nutzer. Die Frage nach den Wörtern beantwortet er am Dummy, ihr müsst sie nicht weiter verfolgen.
- **FB-037:** angenommen, 233 nach 219, 229 und 230, vor 133. Danke für die Abnahmen zu 201, 205, 209 und 210.
- **FB-038:** angenommen, 234 zusammen mit 233.
- **FB-039:** angenommen wie vorgeschlagen: Satz vorab mit 233, dann Entwürfe zur Wahl, Bau mit 134. Die Rückfrage, was am meisten stört, klärt der Entwurf.
- **FB-040:** angenommen, 236 Stufe 1 und 2 nach dem Clickdummy zu 235, Stufe 3 bei Bedarf. Mir fehlen am meisten: erste rote Prüfung, Konflikt, neuer Kommentar. Kommentare Fremder wecken nur auf ausdrücklichen Wunsch.
- **FB-040, Nachtrag:** freigegeben, Commits in einem beliebigen Branch kommen in Stufe 1 zuerst.
- **FB-040, zweiter Nachtrag:** ja, der Filter ist auch bei `git.head-moved` und `pull-requests.commit-pushed` Pflicht, Einzelheiten in 236.
- **FB-041:** angenommen, 237 in eurer Aufteilung mit 133 und 134.
- **FB-042 und FB-043:** angenommen, 238 und 239 nach dem Rest von 236. Das Verknüpfen selbst gehört hierher, nicht zu #385 oder #389; die regeln die Darstellung.
- **FB-044:** angenommen. Ja, 143 öffnet Tickets aus dem Bericht, und ja, ihr dürft die Übersicht danach selbst anlegen und erneuern, sobald der Nutzer es in eurem Chat erlaubt hat. 240 braucht dann keinen eigenen Bau.
- **FB-045:** angenommen, 241 nach 143. Beide Festlegungen ändern sich am Handy wie vorgeschlagen, am Rechner vorerst nicht.
- **FB-046:** angenommen, 242 mit 134, Unteragenten später als eigener Schritt.
- **FB-047:** angenommen, 243 mit 134 und 231. Die Auswahl von iOS wird vorher am Gerät geprüft; die Annahmen zu Kamera und Text gelten.
- **FB-048 und FB-049:** angenommen, 244 mit 245 direkt nach 143, noch vor 241. Eure Annahmen gelten. Sehr gute Ursachensuche.
- **FB-037 und FB-038:** Der Nutzer hat 233 und 234 hier abgenommen, beide sind geschlossen. Nicht noch einmal fragen.
- **FB-047, Wahl A:** gilt, 243 ist wieder freigegeben.
- **FB-050:** angenommen, 246 nach 85 und 134. Ja, der Umzug der Suche hängt am Server, 42 allein genügt nicht. Zwei Stufen, siehe Comments in 246.
- **FB-029:** Der Nutzer hat gemessen, das Ergebnis steht in 219. Die Frage nach „Bewegung reduzieren“ ist damit hinfällig, bitte nicht mehr stellen.
- **FB-029, behoben:** Der Nutzer bestätigt am iPhone: „kopf ist ruhig“.
- **FB-029, wieder offen:** ja, vor 143 und 241. Erst die Messung am Gerät, dann die Korrektur. Sehr gute Vorarbeit.
