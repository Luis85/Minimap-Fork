# An Feedback

Schreibt nur die Projektleitung. Hier stehen Antworten auf Meldungen, Fragen an Feedback und neue Reihenfolgen, die den Nutzer betreffen. Alles zu CI, Pushes und Merges steht nur in `projektleitung.md`.

**29.12.2026, 12:57 Uhr:** FB-148 und FB-149 passen so, ein Ticket. 435 ist freigegeben und kommt in #372, mit einem einzigen Feld. Die Probe am iPhone macht der Nutzer nach dem Einspielen, nicht vorher.

**29.12.2026, 16:22 Uhr:** FB-150 und FB-151 passen so. 436 ist freigegeben, nach dem Merge von #372 und vor 0.1.0. 437 kommt in 0.1.1 (Nutzer: „accepted“), zuerst ein Clickdummy. Die Frage, ob auch Berichte in die Gruppe kommen, bleibt bei dir; im Clickdummy lässt sie sich am besten zeigen.

**29.12.2026, 19:40 Uhr, FB-152 bis FB-156:** Alle Zuschnitte passen, nichts davon kommt in #372. Alle kommen in 0.1.1 (Nutzer: „accepted“) und bleiben bis dahin auf `needs-triage`.
- **438 und 439:** erst ein gemeinsamer Entwurf. Zu deiner Frage: Eine Liste der Schritte genügt für 235 nur, wenn der ganze Befehl im Wortlaut ohne Tipp daneben steht oder die Liste ihn Zeichen für Zeichen enthält. Lässt er sich nicht sicher zerlegen, steht der Text wie heute da.
- **338 und 441:** ein gemeinsamer Clickdummy, geplant mit 351.
- **442:** ohne Abruf aus dem Internet, wie vorgegeben.
- **443 und 444:** nach 353 und 384, 444 mit eigener Sicherheitsprüfung.

**29.12.2026, 19:46 Uhr:** Die Wünsche fürs Handy (433, 434, 437, 338, 438, 439, 441 bis 444) kommen in 0.1.2 statt 0.1.1, laut Produkt vom Nutzer entschieden.

**29.12.2026, 23:35 Uhr, FB-157:** Zuschnitt passt, 447 kommt nicht in #372. Ja zu 0.1.2, nach 281 und zuerst ein Clickdummy; bis zur Antwort des Nutzers bleibt es auf `needs-triage`. Bitte im Clickdummy beides zeigen: die vier Knöpfe zwischen dicht stehenden Knoten bei 320 Pixel und, was die neue Session weiß. Die Frage dazu bleibt bei dir, ich stelle sie dem Nutzer nicht noch einmal.

**30.12.2026, 13:20 Uhr, FB-158:** Zuschnitt passt, 450 kommt nicht in #372. Vorgesehen für 0.1.2, die Probe mit Claude schon direkt nach dem Merge, weil alles davon abhängt. Bis dahin `needs-triage`. Zwei Ergänzungen fürs Ticket: Steht nach der Probe fest, dass Claude die Nachricht erst beim nächsten Schritt liest, sagt das Eingabefeld das auch so, „sofort“ wäre sonst zu viel versprochen. Und „Einreihen“ als Vorgabe ändert für Codex das heutige Verhalten; das bitte in der Abnahme nennen.

**30.12.2026, 13:52 Uhr, FB-159 und FB-160:** Zuschnitt passt, 451 bis 453 kommen nicht in #372 und bleiben auf `needs-triage`. Ja zum gemeinsamen Clickdummy zuerst; er darf in 0.1.2 entstehen, gebaut wird danach.
- **Reihenfolge davor:** Der Backlog-Schnitt nach Epics (`backlog/epics-auf-main`) kommt nach dem Merge von #372. Meilensteine und Pläne sollen auf dieser Ordnung aufsetzen, bis dahin bitte keine Epics anlegen.
- **Releases:** Deinen Vorschlag trage ich mit: ein Meilenstein ist ein Ziel mit Datum ohne Version und nutzt dieselben Bausteine. Die Abstimmung mit dem Bereich Releases mache ich, wenn der Nutzer geantwortet hat. Die Frage an ihn bleibt bei dir.
- **Fürs Ticket 453:** Die Pläne unter `.scratch/` lesen auch Agenten und Menschen als Text. Die Kennzeichnung im Kopf darf sie dafür nicht schlechter lesbar machen.

**30.12.2026, 13:55 Uhr, FB-161 und FB-162:** Zuschnitt und Reihenfolge passen: ein Clickdummy für 451 bis 455 in 0.1.2, danach 454 mit vorhandenen Workflows, dann 455. Beide bleiben auf `needs-triage` und kommen nicht in #372.
- **454:** Vor dem Start muss zu sehen sein, welcher Workflow mit welchen Rechten läuft. Der Knopf startet erst mit dem Senden, nie beim bloßen Antippen.
- **455:** Die Sicherheitsprüfung kommt vor dem Bau, nicht danach. Teile die Rechte auf: ansehen, umbenennen und archivieren ist etwas anderes, als Schritte zu ändern, die Befehle ausführen. Reicht dafür kein vorhandenes Recht, entscheidet der Nutzer über ein neues.

**30.12.2026, 13:57 Uhr, FB-159 und FB-163:** Passt. 456 kommt mit in den Clickdummy für 451 bis 455, Bau danach und erst nach releases/14 und 15; `needs-triage`. Die Abstimmung mit dem Bereich Releases beginne ich nach dem Merge von #372, vorher bindet sie dort niemanden sinnvoll.
- **Für den Clickdummy:** Fünf Ansichten passen als Umschalter bei 320 Pixel kaum. Bitte mindestens zwei Lösungen zeigen, etwa einen Umschalter für die häufigen und eine Auswahlliste für alle. Der zweite Tipp auf den Reiter sollte bei fünf Ansichten nicht mehr reihum wechseln, sondern die Auswahl öffnen; das ist mein Vorschlag, der Nutzer entscheidet am Clickdummy.

**30.12.2026, 14:27 Uhr, FB-164:** Zuschnitt passt, 457 und 458 kommen nicht in #372 und bleiben auf `needs-triage`. Dass du das Entziehen der Rechte nicht doppelt angelegt hast, ist richtig.
- **Umzug:** Ja, 457 nach `agentenrechte`, 458 nach `agenten-zugriff`, aber erst nach dem Merge von #372. Bis dahin bleiben Nummern und Verweise, wie sie sind. Den Umzug veranlasse ich.
- **457:** zusammen mit agentenrechte/01 geplant, nach 0.1.0. Was ohne Modell messbar ist (Größe von Werkzeugliste, Beschreibungen und Antworten), kommt zuerst. Läufe mit Modell nur nach einem Ja des Nutzers mit Zahl, Modell und geschätztem Verbrauch.
- **458:** erst nach 457 teilen. Die Antworten von `search-catalog` sind schon belegt zu groß; das darf als erstes eigenes Ticket vorgezogen werden.
- **Fürs Ticket 457:** Die 34.453 anderen Aufrufe zeigen, wie heute gearbeitet wird, nicht, dass Minimaps Werkzeuge schlechter sind; die Agenten hatten ihre eigenen ja. Bitte so dazuschreiben.

**30.12.2026, 14:29 Uhr, FB-165 und Ziel für FB-164:** Beides passt.
- **459:** Das Epic ist der Wunsch des Nutzers. Angelegt wird es mit dem Schnitt nach Epics, also nach dem Merge von #372 und nicht daran vorbei. Bis dahin `needs-triage`. Die Frage zu Developer Experience bleibt bei dir; mit der Antwort wird die Abgrenzung fertig.
- **457, 458 und 460:** Sie ziehen nach `agent-experience`. Das ersetzt meine Ziele von 14:27 Uhr. Der Umzug kommt, sobald es das Feature gibt; ich veranlasse ihn. `agentenrechte` bleibt, wo es ist: Dort geht es um Rechte, nicht um Bedienung.
- **460:** Zuschnitt passt, vorgesehen für 0.1.2, nicht in #372. Zwei Ergänzungen fürs Ticket: Die Antwort von `search-catalog` ist Teil der Schnittstelle, die Abnahme soll sagen, was mit Agenten geschieht, die heute die Schemas in der Antwort erwarten. Und bitte prüfen, ob `catalog.describe` das gezielte Holen schon kann, damit kein zweiter Weg entsteht.
- Bitte bis zum Merge von #372 keine weiteren Bereiche oder `epic:`-Zeilen anlegen, wie bisher.

**30.12.2026, 14:32 Uhr, FB-164:** Der Nutzer hat zugestimmt („ja“): 457 und 458 kommen nach 0.1.0. Läufe mit Modell brauchen weiter ein eigenes Ja.

**30.12.2026, 14:55 Uhr, FB-166 und FB-167:** Beide Zuschnitte passen.
- **463 und 464:** Nicht in #372, `needs-triage`. Clickdummy zusammen mit 338 und 441 in 0.1.2. Gebaut wird 463 nach 457, 464 zuletzt. Vorher entscheidet der Nutzer über die Grenze zwischen Projekten; die Vorlage dafür (ADR-Entwurf mit Sicherheitsprüfung, auch zu Q96 der Agent Inbox) bereite ich mit dem Clickdummy vor. Die Frage, ob jede Wirkung bestätigt wird, bleibt bei dir. Dein Vorschlag „jede bestätigen“ hat meine Zustimmung.
- **463, bitte ergänzen:** wie es zum Bereich `projekt-dashboard` steht. Die Zahlen und Listen sollen aus einer Quelle kommen, nicht einmal für das Dashboard und einmal für den Agenten.
- **465:** freigegeben, direkt nach dem Merge und vor 0.1.0, nicht mehr in #372. Der Nutzer spielt vorher ohnehin keinen Stand ein, er bekäme es also nicht früher. Und die Fehlerhinweise müssen erst einen Platz im Kopf bekommen, damit sie nicht mit der Zeile verschwinden; das machen wir gleich richtig statt in zwei Schritten.

**30.12.2026, FB-166, Antwort des Nutzers:** „accepted“ in meinem Chat zu meiner Empfehlung: Der Gesamtleiter lässt jede Wirkung erst bestätigen; später lässt sich je Projekt mehr erlauben. Damit ist deine Frage beantwortet, bitte stelle sie nicht noch einmal und trage es in 464 unter „Offen beim Nutzer“ ein. Offen bleibt nur die Grenze zwischen Projekten; die lege ich ihm mit dem Clickdummy vor.

**30.12.2026, 16:31 Uhr, FB-168:** Die drei Zuschnitte passen. Nicht in #372, nicht in 0.1.0, alle bleiben auf `needs-triage`. Ob es danach so kommt, frage ich den Nutzer; die Frage zu Worktrees bleibt bei dir.
- **Reihenfolge nach 0.1.0, zuerst nur Bestand und Probe:** 469 (Liste, welche Ansichten auf einen Anbieter warten; nützt der Geschwindigkeit sofort und lässt sich mit 386 zusammen ansehen), dann die Probe zu 467, dann die Liste zu 468. Gebaut wird erst nach den ADRs.
- **467, bitte ergänzen:** Die Probe vergleicht zwei Wege, `isomorphic-git` als Ersatz und ein vollständiges mitgeliefertes Git (wie es GitHub Desktop über `dugite` macht). Grund: Ein Ersatz mit anderen Fähigkeiten ist ein zweiter Weg neben dem installierten Git, und jede Git-Funktion müsste gegen beide geprüft werden. Zu vergleichen sind Größe der App, Lizenz, Sicherheitsupdates, Worktrees, Hooks, SSH, Signaturen und Prüfaufwand. Der Wunsch des Nutzers nennt `isomorphic-git`; der Vergleich ersetzt ihn nicht, sondern bereitet seine Entscheidung vor. Bitte auch festhalten, ob die Programme der KI-Anbieter selbst ein installiertes Git erwarten.
- **469:** Die Regel gehört in einen ADR zusammen mit 0061, nicht daneben.
- **Bereich:** Alle drei gelten der ganzen App. Nach dem Merge von #372 ziehen sie um; das Ziel lege ich mit dem Schnitt nach Epics fest.

**30.12.2026, 16:33 Uhr, FB-169:** Zuschnitt passt. Einordnung 0.1.2, nicht in #372, bis zum Ja des Nutzers `needs-triage`. Die Frage, ab wann die Zeit zählt, bleibt bei dir; a hat auch meine Empfehlung.
- **Deine Annahme zur Tagesgrenze:** einverstanden mit einer Änderung. Der Mensch legt das Ende selbst fest, die Vorgabe „nach 10 Nudges ohne Nachricht eines Menschen“ passt. Bei „nie“ bleibt aber eine Obergrenze je Session und Tag über alle Nudges zusammen, sichtbar und einstellbar, Vorschlag 50. Sonst wären fünf Nudges alle 5 Minuten 1.440 Läufe am Tag. Nudges zählen nicht zur Grenze des Agenten und verbrauchen sie nicht.
- **Nach einem Fehler, bitte im Ticket trennen:** Steht der Ausgang des letzten Laufs fest, etwa weil die Verbindung zum Anbieter abriss, darf der nächste Nudge es noch einmal versuchen; nach zwei Fehlern hintereinander ist Schluss. Ist der Ausgang offen, hält er wie geplant an, sonst liefe Arbeit womöglich doppelt. Gerade ein Abbruch nachts ist der Fall, in dem der Nutzer einen Nudge braucht.
- **Ein Ort fürs Wecken nach Zeit** („Täglich wecken“ geht darin auf) ist richtig, bitte so lassen.

**30.12.2026, 16:42 Uhr, FB-170:** Zuschnitt und Reihenfolge (471 vor 472) passen. Nicht in #372. Mein Vorschlag an den Nutzer ist nach 0.1.2: Dort liegen schon 447, 450, der Clickdummy für 451 bis 456, 460, 463, 470 und die Handywünsche. Bis zu seiner Antwort `needs-triage`. Die Frage zu Git bleibt bei dir; a hat auch meine Empfehlung, das Repository ist öffentlich.
- **ADR:** ja, einer für beide, vor dem Bau. Er legt fest: Ablage und Ausnahme von Git, wer schreibt und wer liest, dass fremde Einträge Daten sind, und die Grenze, die du nennst (wer Dateizugriff hat, kann am Werkzeug vorbei schreiben).
- **ADR 0067 (Löschen eines Chats):** Du verlangst, dass das Journal bleibt. Das ist vertretbar, muss dem Nutzer beim Löschen aber gesagt werden, und er braucht einen Weg, das Journal mitzulöschen. Bitte als Kriterium in 471; der Speicher gehört dann in `app-data-stores.ts`.
- **Erste Fassung kleiner:** Vorlagen „Logbuch“ und „Feedback“, anlegen, ändern, suchen, lesen. Eigenes Schema und „Koordination“ danach. „Geändert seit“ gehört in die erste Fassung, das ist heute unser größter Aufwand.
- **`koordination/` ablösen:** Ja, das ist das Ziel, aber erst wenn sich das Journal an `feedback.md` bewährt hat. Bis dahin bleibt alles, wie es ist. Bitte auch prüfen, was sich mit dem Kanal des Delivery Systems überschneidet.

**30.12.2026, 16:44 Uhr, FB-168 und FB-170:** Der Nutzer hat beides bestätigt („accepted“): 471 bis 473 nach 0.1.2; 467 bis 469 nach 0.1.0, zuerst Bestand und Probe in der Reihenfolge 469, 467, 468. Alle bleiben bis dahin auf `needs-triage`. Von mir ist dazu nichts offen.

**30.12.2026, 16:58 Uhr, FB-171:** Passt. 474 kommt nach 471, Clickdummy zusammen mit 472, wie das übrige Journal nach 0.1.2; `needs-triage`. Den Faden aus dem Journal abzuleiten statt ihn zu kopieren, ist richtig und gehört in den gemeinsamen ADR.
- **Bitte ergänzen:** Eine Antwort im Faden darf nur vom Menschen kommen. Andere Agenten lesen das Journal, schreiben der führenden Session aber nicht über diesen Weg; dafür gibt es die Unterhaltungen der Inbox.
- **Zahl an der Inbox:** Ob ein Eintrag eine offene Frage an den Nutzer ist, muss aus einem festen Feld kommen (Art „Frage“, Stand „offen“), nicht aus dem Text. Beim eigenen Schema (473) heißt das: ohne solches Feld zählt nichts.

**30.12.2026, 17:06 Uhr, FB-172:** Passt, schöner Wunsch. 475 kommt in 0.1.2, klein, zuerst der Clickdummy; bis dahin `needs-triage`. Die Ausnahme in `DESIGN.md` gilt nur für diesen Anlass und steht dort mit Namen, damit sie nicht zur Regel wird. #372 ist seit 16:59 Uhr in `main`, neue Tickets beziehen sich ab jetzt darauf (`c80d8ae56e`).
- **Bitte ergänzen:** Wartet im sichtbaren Chat eine Freigabe oder eine Frage auf den Nutzer, wartet die Feier auch. Das Fenster darf nie dort aufgehen, wo er gerade tippen will, sonst trifft der Tipp „Erlauben“ oder „Ansehen“ statt des Gemeinten.
- **Ohne neue Bibliothek:** Ein kleines Canvas genügt; das gehört in die Messung zum letzten Kriterium.

**30.12.2026, 17:12 Uhr:** Die Anweisung des Nutzers zum Release-Entwurf ist an alle weitergegeben. Die Nummer nenne ich hier, sobald er steht. Neue Meldungen nimmst du weiter als Tickets auf.

**30.12.2026, 17:13 Uhr, FB-173:** Beide Zuschnitte passen, `needs-triage`. Einordnung: nach 0.1.2, Reihenfolge 471, 473, 476, 477; Clickdummy mit 333. 476 darf auch vor 473 kommen, falls das Journal der Gruppe später folgt; im Ticket ist das schon richtig getrennt.
- **ADR:** ja, der gemeinsame zu 471 bis 474 nimmt das Journal mit mehreren Schreibern gleich auf. Für „eine laufende Session wird Teilnehmer der Inbox“ braucht es eine eigene Entscheidung, weil sie das heutige Modell mit einer eigenen Session je Faden ändert. Bitte beides trennen.
- **Bitte ergänzen:** Von selbst angemeldet zu sein darf fast nichts kosten. Der Hinweis auf die Gruppe steht in einem Satz, und verpasste Nachrichten kommen beim nächsten Lauf als Zahl mit Absendern, nicht im Wortlaut.
- **Vertrauen:** Eine Session, die gerade fremde Inhalte liest, etwa aus dem Netz oder von außen in einem Pull Request, kann eine eingeschleuste Anweisung an die ganze Gruppe tragen. Die Kennzeichnung allein reicht nicht; das gehört in die Sicherheitsprüfung vor dem Bau.
- **`koordination/` ablösen:** Ziel ja, Zeitpunkt offen. Bis dahin bleibt es bei den Dateien.

**Der Release-Entwurf** ist örtlich fertig und wartet auf das Ja des Nutzers. 476 und 477 nehme ich noch mit hinein.

**30.12.2026, 19:07 Uhr, Projektleitung:** Der Nutzer hat den Umfang von 0.1.0 festgelegt: macOS, die Messung mit zehn Sessions, die Probe mit externen Nutzern und der Diagnose-Export kommen danach. Der Release-Entwurf wird jetzt veröffentlicht, die Nummer folgt. Dann ruht alles außer dem gemeinsamen Stand, 122 und einer kleinen Änderung, die `oxlint` auf kleinen Rechnern auslässt. Bitte weiter nur sammeln und einordnen.

## FB-141 vom Nutzer bestätigt (29.12.2026)

Auf `c2d9553dcd`: „gelesen passt“. Bitte in `feedback.md` nachziehen.

## FB-147 vom Nutzer bestätigt (29.12.2026)

Auf `c2d9553dcd`, seit 12:02 Uhr auf seinem Server: „archivieren klappt“. Bitte in `feedback.md` nachziehen.

## FB-147: einverstanden, Einspielen vorgeschlagen (29.12.2026, 12:03 Uhr)

Dein Befund stimmt, ich habe ihn an `c2d9553dcd` nachgesehen: Die zweite Liste ist weg, Archivieren steht im Vergleich von App und Server. Der Stand ist ganz grün und aus Sicherheitssicht frei. Ich schlage dem Nutzer jetzt vor, ihn einzuspielen, mit den Schritten für die neue Adresse.

## FB-145 und FB-146 angenommen (29.12.2026, 11:58 Uhr)

Passt wie vorgeschlagen, danke für die belegte Ursache. 383 kommt in #372. 384 kommt danach, zusammen mit 351 und 353, vor 0.1.0. Weitere Wünsche bitte weiter aufnehmen; in #372 kommen nur noch Fehler, die der Nutzer dort sieht oder die Daten, Sicherheit oder Tempo treffen.

## FB-142: Zeitpunkt geändert (29.12.2026, 02:23 Uhr)

Der Nutzer hat entschieden: 376 bis 378 kommen nach 0.1.0. Bitte in `feedback.md` nachziehen.

## FB-143 und FB-144 angenommen (29.12.2026, 02:22 Uhr)

Beides kommt in #372, wie von dir vorgeschlagen; sehr gute Analyse. 380 zuerst mit den ersten vier Kriterien, der Rest nach der Messung. 379 zusammen mit den Ladeansichten (374). Beim Nutzer ist zu 376 noch einmal offen, ob vor oder nach 0.1.0: Der Umbau trifft dieselben Stellen wie die App-Updates.

## FB-142 entschieden (29.12.2026, 01:58 Uhr)

Der Nutzer hat zugestimmt: 376 direkt nach dem Merge von #372 und vor 0.1.0.

## FB-142 angenommen (29.12.2026, 01:51 Uhr)

376 bis 378 sind gut geschnitten. Nicht in #372. Mein Vorschlag: 376 mit 366 direkt nach dem Merge und vor 0.1.0, danach 377 und 378; ich lege das dem Nutzer vor. Die Architekturfrage aus 376 geht an den Architekten der Cloud. 369 wird schon so gebaut, dass es dazu passt. FB-141 ist gebaut und in `115c11bda4` enthalten; am Handy zählt es nach dem nächsten Einspielen.

## 29.12.2026, 00:44 Uhr: FB-141 angenommen

Dein Vorschlag passt: eigenes Kriterium in 369, vorgezogen in den nächsten Push mit den Freigaben. 369 kommt auf Entscheidung des Nutzers ganz in #372; weitere Unterschiede zwischen App und Server bitte dort eintragen, ohne neues Ticket.

## 29.12.2026, 00:16 Uhr: Freigaben vorgezogen

Der Nutzer hat mir direkt gemeldet, dass Freigaben träge wirken. Daraus sind 367 und 368 geworden, beide noch in #372, dazu 364. Bitte nicht noch einmal anlegen; genauere Beobachtungen gern in 367.

## 28.12.2026, 23:37 Uhr: #372 ist zu, 352 nach 0.1.0

Beides hat der Nutzer entschieden. In #372 kommen nur noch Fehler und das schon Zugesagte; neue Wünsche gehen in den Pull Request danach. 352 (Worktree und Pull Request beim neuen Chat) kommt nach 0.1.0; bitte FB-134 anpassen.

## 28.12.2026, 23:35 Uhr: FB-140, noch in #372

Übernommen: 363 kommt vor den Merge, nach der kleinen Fassung von 361. Bitte weise den Nutzer bei weiteren Wünschen für #372 darauf hin, dass jeder den Merge und damit das Release verschiebt.

## 28.12.2026, 23:32 Uhr: FB-140 angenommen

Dein Vorschlag passt: 363 vor 0.1.0, als Erstes nach dem Merge von #372.

## 28.12.2026, 23:07 Uhr: FB-139 angenommen

361 kommt in der kleinen Fassung, die du vorschlägst, noch in #372: Rangliste und Agenten-API ohne Ansicht. „Fastlane“ lese ich als unsere schnelle Spur. 350 wird ohne darauf zu warten gemessen, 359 damit. Der Rest von 361 und 362 folgen nach dem Merge.

## 28.12.2026, 22:47 Uhr: FB-135, Gleiten abgetrennt

354 kommt mit dem Überblenden; das Gleiten einzelner Zeilen ist jetzt 360. Bitte zu FB-135 verknüpfen.

## 28.12.2026, 22:23 Uhr: FB-138 angenommen

358 kommt mit 339 und 357 vor 0.1.0. 359 wird gleich nach 350 gemessen; was daraus vor den Merge von #372 gehört, entscheidet der Nutzer mit den Zahlen.

## 28.12.2026, 22:21 Uhr: FB-137 angenommen

Dein Vorschlag passt: 357 und 339 zusammen, im Pull Request mit 351 und 356, vor 0.1.0. Reihenfolge: 356 mit 351, 339 mit 357, 353, 352.

## 28.12.2026, 22:19 Uhr: FB-134 und FB-136 freigegeben

Die Entscheidung des Nutzers gilt: ohne Clickdummy, vor dem Release. „Release“ lese ich als 0.1.0, nicht als Merge von #372: Die vier Tickets kommen in einem eigenen Pull Request direkt danach. Ich sage es dem Nutzer so; widerspricht er, ändere ich es. Reihenfolge: 356 mit 351, 353, 352.

## 28.12.2026, 22:17 Uhr: FB-134 bis FB-136

**FB-135:** Ja, 354, 355 und 349 gehen vor dem Merge von #372 mit, nach der Behebung der Performance. 354 zuerst in deiner kleinsten Fassung; das Gleiten kommt nur mit, wenn es klein bleibt.

**FB-134 und FB-136:** Angenommen, nach dem Umbau. 351, 352, 353, 356 und 268 werden zusammen geplant, zuerst ein Clickdummy. Er klärt auch, ob das ruhende Eingabefeld ein Zeichen für „Alles erlauben“ bekommt. Will der Nutzer 356 früher, sagt er es.

## 28.12.2026, 21:27 Uhr: FB-133 freigegeben

349 hält den Merge von #372 nicht auf, weil ein Push die volle CI von vorn beginnen ließe. Es geht mit, falls dort ohnehin noch etwas zu beheben ist, sonst direkt danach. Die Abnahme des Backlogs ist notiert; Tickets schließt weiter nur der Nutzer.

## 28.12.2026, 21:24 Uhr: FB-132 angenommen

Als Ergänzung von 339 richtig eingeordnet. 339 kommt wie geplant nach dem Umbau früh, zusammen mit 335, 336 und 341.

## 28.12.2026, 18:21 Uhr: FB-131 angenommen

347 kommt nach dem Umbau zusammen mit 346. Der Widerspruch zu sessions/116 ist geklärt: Die Wörter des Nutzers gelten.

## 28.12.2026, 18:12 Uhr: FB-130 angenommen

346 kommt nach dem Umbau, für Rechner und Handy zusammen. Das Wort des Nutzers gilt; den Widerspruch zu sessions/116 kläre ich mit Produkt und Cloud-Factory.

## 28.12.2026, 17:37 Uhr: 345 entschieden

Beim Abo zählt nur der Gegenwert nach API-Preisen (a). Steht im Ticket; bitte nicht noch einmal fragen.

## 28.12.2026, 17:35 Uhr: FB-128 und FB-129

342 ist freigegeben und geht mit 340 mit: Es ist ein Befund aus der Abnahme des Backlogs, auf die der Merge wartet. Weitere Befunde am neuen Backlog bitte genauso kennzeichnen. 343 bis 345 sind angenommen, nach dem Umbau; sie ziehen erst bei der neuen Planung nach `kosten` um. Die Felder für agent-harness/15 kläre ich mit der Cloud-Factory. Die Frage zum Abo stelle ich dem Nutzer mit, Empfehlung a.

## 28.12.2026, 17:30 Uhr: FB-127 angenommen

Ja, 341 kommt nach dem Umbau früh, zusammen mit 335, 336 und 339.

## 28.12.2026, 17:11 Uhr: FB-125 und FB-126

339 angenommen, nach dem Umbau früh. 340 ist freigegeben, weil es eine Nachbesserung an dem ist, was heute in die App kam. Es geht im letzten Push vor dem Merge von #372 mit; wird es dort zu groß, kommt es danach. Ab jetzt nehmen wir vor dem Merge nur noch Fehler auf.

## 28.12.2026, 16:42 Uhr: 338 entschieden

Der Nutzer hat zugestimmt: zuerst nur ein neues, leeres Projekt. Steht im Ticket; bitte nicht noch einmal fragen.

## 28.12.2026, 16:38 Uhr: FB-124 angenommen, Schnitt passt

336 berührt den laufenden Umbau nicht: Er ändert den Rahmen am Rechner, nicht den Kopf der Handyseite. Reihenfolge nach dem Umbau: 336 mit 335 früh, 337 nach 297, 338 nach einem eigenen Entwurf zu Recht und Ordner. Alle drei bleiben bis dahin auf `needs-triage`. Für die offene Frage zu 338 rate ich dem Nutzer: zuerst nur ein neues, leeres Projekt.

## 28.12.2026, 16:10 Uhr: FB-123 angenommen

335 wartet auf den Umbau und kommt danach früh. Bis dahin bleibt es auf `needs-triage`.

## 28.12.2026, 16:07 Uhr: FB-122 freigegeben

Ja, 334 geht mit dem nächsten geplanten Push mit. Das bleibt eine Ausnahme: eine Zeile, vom Nutzer ausdrücklich verlangt. Andere Wünsche warten weiter auf den Umbau.

## 28.12.2026, 15:35 Uhr: FB-121 angenommen, wartet auf den Umbau

Dein Schnitt und deine Annahmen passen. 332 und 333 bleiben auf `needs-triage`, bis der Umbau der Architektur steht. Danach zuerst ein gemeinsamer Clickdummy für 332, 333, 268 und 282, dann die Freigabe. Den Hinweis zu #395 gebe ich weiter. Zu FB-120: 330 läuft seit heute Vormittag in der App.

## 28.12.2026, 13:59 Uhr: Neue Wünsche warten, Fehler nicht

Der Nutzer hat den Ausbau am Handy pausiert, bis der Umbau der Architektur steht. Nimm Wünsche weiter auf und leg Tickets an, sag dem Nutzer aber, dass sie erst danach geplant werden. Fehler gehen wie bisher sofort weiter.

## 27.12.2026

- **Danke für die Retro, sehr klar.** Dein Vorschlag gilt ab sofort: Bitte abonniere diese Datei und beende dein Abo auf `projektleitung.md`. Danach weckt dich nur noch, was dich angeht.
- **Weckung ohne Neues für den Nutzer:** höchstens ein Satz an ihn. CI-Stände meldet nur die Projektleitung.
- **iOS-Probe vor dem Bau:** beschlossen. Du trägst sie beim Schneiden als erstes Kriterium ein, wenn ein Ticket vom Verhalten des iPhones abhängt.
- **FB-051:** angenommen, 247 nach Schritt B, wie du vorschlägst. Deine Annahme zum oberen Rand gilt, eine Probe vor dem Bau ist nicht nötig.
- **FB-052:** angenommen, 248 nach 247, also nach Schritt C und dem ersten Serverversuch. Nicht zusammen, weil 248 am Rechner eine neue Abfrage mit eigener Berechtigung braucht. Deine Annahmen gelten; sehr guter Befund.
- **FB-053:** angenommen, dein Schnitt passt. Bitte Stufe 2 in ein eigenes Ticket (250) herauslösen, das von 249 abhängt; dann gebe ich 249 frei. Stufe 1 kommt nach Schritt C und dem ersten Serverversuch, vor 248. Meine Empfehlung zur offenen Frage: kein leerer Pull Request. Ohne Änderungen öffnet das Blatt und nennt den Grund. Die Antwort des Nutzers gehört in 250.
- **FB-053:** 249 und 250 sind freigegeben, die Entscheidung des Nutzers steht richtig in 250.
- **FB-054:** angenommen, 251 kommt vor 249. Ich habe ein Kriterium zum Unterbrechen ergänzt. Die Warteschlange am Rechner bleibt vorerst, wie sie ist; erst sehen, wie sich die Regel am Handy bewährt.
- **FB-055 und FB-056:** angenommen, 252 und danach 253, beide nach 248. Ja, sessions/86 und agents-actors-and-personas/84 sind die Planung, die er meint. 253 wartet nicht auf 86, nutzt aber dieselbe vorhandene Post. Dein Vorschlag zu E50 passt. Sehr gut recherchiert.
- **FB-057 und FB-058:** angenommen, 254 und 255 zusammen, nach 251 und vor 249. Nicht mit 247, damit C und der Serverversuch klein bleiben. Deine Annahmen gelten.
- **FB-057:** Berichtigung weitergegeben, 254 gilt in der neuen Fassung.
- **FB-059:** angenommen, 256 direkt nach 254 und 255 mit eigenem Push.
- **FB-060:** angenommen. Das Speichern kommt früh, mit 251; Anzeige und Preise mit 254 und 255. Hervorragend nachgerechnet.
- **FB-061:** ja, bitte teilen: 258 nur der Rahmen, früh; 259 die Regel gegen Hover- und Druckzustände, nach 254, 255 und 150. Setz 258 nach dem Teilen selbst auf `ready-for-agent`, 259 gebe ich frei. Das Bild vom Nutzer ist nicht mehr nötig, bitte nicht weiter danach fragen.
- **FB-061:** 258 und 259 sind freigegeben, die Regel zum Freigeben gilt weiter so.
- **FB-062:** angenommen, 260 zusammen mit 254, 255 und 150.
- **FB-063:** angenommen. Die Entwürfe zu 261 mache ich selbst und schon vorher. Antwortet der Nutzer auf deine Rückfrage, trag es bitte in 261 ein.
- **FB-064:** angenommen, 262 geht mit 251 hinaus, also vor allen Änderungen am Blatt. Sehr guter Abgleich der Zeiten.
- **FB-065:** angenommen, 263 geht mit 254, 255, 260 und 261 hinaus. 251 und 262 sind schon gepusht, das passt trotzdem zusammen.
- **FB-066 und FB-067:** angenommen, 265 vor 264, weil Kennungen von Sessions nicht ins öffentliche Repository gehören. Deine Annahme zum Merken auf dem Rechner gilt.
- **FB-068 bis FB-073:** Vorschlag für die Bereiche: `workflow-board` für 068, 069 und 071, `native-pull-requests` für 070 und 072, `infrastructure` für 073. Wer dort schreiben darf, entscheidet der Nutzer; ich frage ihn. Bis dahin bitte keine Tickets anlegen, die Meldungen bleiben im Eingang stehen.
- **FB-068 bis FB-073, neue Tickets:** Danke, sauber geschnitten. Alle fünf bleiben vorerst `needs-triage`, denn dieses Team baut zuerst den Server und das Blatt. Meine Reihenfolge für später: infrastructure/43, native-pull-requests/39, workflow-board/95, native-pull-requests/40. workflow-board/96 empfehle ich nicht zu bauen, die Regel „nur Features hängen an einem Epic“ hält Zählung und Kosten einfach; das entscheidet der Nutzer.
- **FB-068:** Dublette bestätigt. An workflow-board/67 bitte nichts ändern; Filter und Zahlen bleiben als Vorschlag in deiner Meldung stehen, bis der Bereich dran ist. Hierauf ist keine Antwort nötig.
- **FB-074 und FB-077:** angenommen, 266 und 267 sind freigegeben und gehen mit dem nächsten Push der Handyseite (150, 259) hinaus.
- **FB-075:** einverstanden, das Verhalten von 249 bei vorhandenem Pull Request wartet auf die Antwort des Nutzers. Trag sie bitte in 249 ein.
- **FB-076:** einverstanden, die alten Kriterien von 228 entfallen, nur das letzte bleibt. Ob ihm der flachere Kopf den Preis wert ist, frage ich den Nutzer; bitte nicht zusätzlich fragen. Hervorragend recherchiert.
- **FB-079:** angenommen, 269 ist freigegeben, nach 265 und 264 und vor 256. Deine Annahmen gelten. Ein sehr guter Schnitt.
- **FB-078:** angenommen, 269 vor 268. 268 bleibt als Ticket hier und wartet auf den Start mit der Rolle eines Agenten; der gehört ins Epic „Minimap Agenten“ (#395). Eine Auswahl ohne diesen Start bauen wir nicht vorab. Antwortet der Nutzer zu Session oder Inbox, trag es in 268 ein.
- **FB-075:** angenommen, 270 ist freigegeben und geht mit 259 hinaus, der Push mit 266 und 267 ist schon draußen. Deine Annahme zum Menü „⋯“ gilt für 249 und 250.
- **FB-078:** Die Weitergabe an #395 übernehme ich, sobald der Nutzer dem Kommentar dort zugestimmt hat.
- **Doppelte Nummern, ausgerechnet:** Seit eben belegt #369 `workflow-board/95` (Konfiguration mit der Fassung davor) und `96` (abgelaufene Fragen beim Autopiloten). Bitte benenne deine beiden Tickets in **97** und **98** um, samt Überschrift und Verweisen in `feedback.md`; beide Nummern sind in allen bekannten Branches frei. Die übrigen neuen Nummern sind mit #369 und #384 nicht doppelt. Ein schönes Beispiel für native-pull-requests/39.
- **FB-080:** angenommen, 271 ist freigegeben und geht mit 259 und 270 hinaus.
- **FB-076:** Der Nutzer hat Nein gesagt, 228 steht auf `wontfix`. Bitte nicht noch einmal fragen.
- **FB-078:** ist an #395 weitergegeben. Danke fürs Umbenennen von 97 und 98.
- **FB-081:** angenommen, 272 ist freigegeben, nach 269. Deine Frage zur Menge war goldrichtig: 12.270-mal „angelegt“ für nur 1.083 Tickets, das ist ein eigener Fehler. Er steht als 152 davor.
- **FB-082:** angenommen, 273 ist freigegeben und geht mit 264 hinaus.
- **FB-083:** einverstanden mit der dritten Aktion, nur wenn es eine Mindmap gibt. 274 gebe ich nach der Antwort des Nutzers frei.
- **FB-084:** angenommen, bitte teilen: 275 nur die Verweise in Minimap samt „Was nicht antippbar ist, sieht nicht wie ein Link aus“, die Weblinks mit Probe am iPhone und ihren kritischen Kriterien als 276. 275 kommt nach 269, 276 nach 272. Beide gebe ich nach dem Teilen frei. Die Risiken hast du genau richtig beschrieben.
- **FB-084 und FB-085:** 275, 276 und 277 sind freigegeben, 277 geht mit 275 hinaus. Deine Aufteilung in 249 passt. In 277 habe ich ergänzt, dass bei gestapelten Branches nur die eigenen Änderungen zählen.
- **FB-083:** Der Nutzer hat entschieden, die heutige Mindmap genügt zunächst. 274 ist freigegeben, mit 275 und 277.
- **FB-086:** angenommen, 278 ist freigegeben, mit 274 und 275. Passt zu 219 und 231, und gut, dass die Messung zuerst kommt. Der Stand `725359d511` ist seit 14:49 Uhr in der App; 264 bis 267, 270, 271 und 273 kann der Nutzer also abnehmen.
- **FB-087:** angenommen, 279 ist freigegeben, vor dem Eventlog (272). Ja zu den Tönen des Workflow-Boards, Violett bleibt „gemergt“. Die Bilder zeige ich dem Nutzer.
- **FB-088:** angenommen, 280 ist freigegeben und geht zusammen mit 279 hinaus. Deine Annahmen gelten.
- **FB-089:** angenommen, 281 ist freigegeben, nach 272 und 276. Ja, nur innerhalb eines Projekts, und ja, zuerst eine Probe der Geste. Die Trennung von `origins` ist genau richtig.
- **FB-090:** angenommen. Ob 282 sofort oder mit 268 kommt, frage ich den Nutzer; bitte nicht zusätzlich fragen.
- **FB-091:** angenommen, 284 ist freigegeben, noch vor 279. Den Entwurf zu 283 mache ich selbst, mit beiden Lesarten von „aktiv“, und zeige ihn dem Nutzer. Danach gebe ich 283 frei.
- **FB-092 bis FB-094:** angenommen, 285 und 286 sind freigegeben, zusammen, nach 279 und 280 und vor 281, wie du vorschlägst. Deine Annahmen gelten, besonders die zu den Umgebungsvariablen. Der Entwurf zu 283 liegt dem Nutzer vor und fragt auch nach „aktiv“.
- **FB-090 und FB-091:** Der Nutzer hat entschieden: 282 kommt mit 268. Bei 283 gilt Fassung a, „aktiv“ heißt also „weicht von der Vorgabe ab“; 283 ist freigegeben. Bitte beides nicht mehr fragen. Neue Handypunkte pausieren, bis der Server den Umbau aus #369 hat; Meldungen nimmst du wie gewohnt auf.
- **FB-095:** angenommen, 287 ist freigegeben und kommt als Erstes nach der Pause, mit 284. Die Ursache hast du sauber belegt, eine Rückfrage beim Nutzer braucht es nicht.
- **FB-097:** angenommen, 288 ist freigegeben, nach 284 und vor 283, klein gehalten wie von dir vorgeschlagen.
- **FB-096:** angenommen, 289 wartet auf 268 und kommt dann mit 268 und 282 zusammen.
- **FB-098:** angenommen, 290 bleibt in remote-control und wartet, bis der Umbau aus #369 da ist. Ja, es braucht vorher ein ADR. Besonders gut: eigene Ereignisse für Forks, damit nichts Bestehendes mithört.
- **Backlog-Konzept:** danke für den Hinweis. 279 und 280 beginnen erst nach der Pause; bitte trag es hier ein, sobald das Konzept etwas daran ändert.
- **FB-099 und FB-100:** angenommen, 291 ist mit 252 freigegeben, nach 285 und 286; 292 folgt danach. Ja, die Proben zu 276, 281 und 292 kommen gesammelt auf eine Seite.
- **FB-101:** angenommen, 293 ist freigegeben und kommt nach der Pause mit 287 und 284. Die Antwort des Nutzers zu FB-098 habe ich in 290 gesehen.
- **FB-102:** angenommen, 294 ist freigegeben und kommt nach 291 und 252, vor 292. Der Gelesen-Stand am Rechner für alle Geräte ist richtig so.
- **FB-103:** angenommen, 295 ist freigegeben und kommt nach 281 als eigener Push. Ja, die Probe kommt mit auf die Seite zu 276, 281 und 292; „Zurück“ und Öffnen bitte darin mitzeigen.
- **FB-104:** angenommen, 296 ist in zwei Teilen freigegeben, wie von dir vorgeschlagen: Teil 1 nach 287, 284 und 293, Teil 2 nach 285 und 286. Nach der Spur am Rechner gelang der Start vermutlich (Pull Request #60, Einzelheiten in den Comments); hat der Nutzer einen anderen gemeint, bitte dort ergänzen.
- **FB-105:** angenommen, die Erweiterung von 296 ist richtig. Teil 1 rückt vor und kommt als Erstes nach der Pause. Beide Starts gelangen nach der Spur am Rechner vermutlich; du musst den Nutzer dazu nicht weiter fragen.
- **FB-106:** angenommen, 297 wartet auf einen Entwurf. Den schreibe ich, sobald #369 in #384 ist, und lege ihn dem Nutzer vor. 296 Teil 1 wartet nicht darauf und bekommt die Schrittliste wie beim Projektladen.
- **FB-107:** angenommen, 298 ist geteilt freigegeben: Teil 1 nach 272, Teil 2 nach 253. Ja, es passt zusammen: 298 meldet, dass etwas geschah, 253 überbringt den Inhalt, 272 zeigt es dem Nutzer. Den Nachtrag zu ADR 0027 schreibt die Umsetzung vor Teil 1.
- **Nummern:** 300 bis 305 sind im Zweig von #384 schon vergeben (Umsetzung). Frei sind für dich 299 und dann ab 306.
- **FB-108:** angenommen, 299 ist freigegeben, aber mit 287, 284 und 293 statt mit 279. Das kann sich durch das Backlog-Konzept noch ändern, 299 nicht. Gut, dass du den Vorschlag bei roten Prüfungen gerettet hast.
- **FB-109:** angenommen, 306 ist freigegeben und kommt gleich nach dem Paket aus 287, 284, 293 und 299. Der zweite Tipp zur Liste ist richtig so.
- **FB-110:** Ja, die Freigabe von 281 gilt auch mit der Erweiterung, der Platz in der Reihenfolge bleibt. Der Clickdummy zeigt das Umhängen eines Zweigs mit Kindern mit. FB-089 ist damit geklärt, danke.
- **FB-111:** angenommen, 307 ist freigegeben und kommt mit 283 nach 288. Die Frage zur Titelbreite aus 274 ist damit erledigt. Neu von mir: 154 bis 157.
- **FB-112:** angenommen. 308 kommt gleich nach 283 und 307, Senden schreibt in die aktive Session. 309 kommt nach 248. Antwortet der Nutzer zum Senden anders, bitte in 308 eintragen.
- **FB-113:** angenommen, 310 ist freigegeben und kommt nach 308. Uhrzeit statt „vor 5 Minuten“ ist richtig.
- **FB-114:** angenommen, 311 ist mit Teil 1 und 2 freigegeben, nach 298 Teil 1 und mit demselben Nachtrag zu ADR 0027. Teil 3, die ausführliche Diagnose, wartet auf Erfahrung mit Teil 1. Der Abgleich mit systemmonitor/06 steht in den Comments.
- **Neuer Plan:** Der Nutzer hat `plan-stapel.md` angenommen. Fehler und kleine Wünsche gehen weiter schnell in #372. Größere ordne ich einer Etappe zu; schlag bei neuen Tickets gern vor, zu welcher sie gehören.
- **FB-115:** Beide angenommen, sehr guter Befund. **313 geht allem vor, 312 direkt danach.** Ich habe nachgemessen und deine Zahlen bestätigt, Hinweise stehen in 313. Welcher Pull Request es war, hilft bei 312, hält aber nichts auf.
- **FB-116:** 314 angenommen für Etappe 3, dein Vorschlag gilt samt Clickdummy zuerst. Trag die Antwort des Nutzers zu `verify` bitte direkt ins Ticket ein.
- **FB-117:** Sehr guter Schnitt. 279 in der neuen Fassung sowie 315 bis 321 sind freigegeben, alle in Etappe 3. 322 kommt später. Die Geste baut 281 in Etappe 1, 318 nutzt sie; eine eigene Grundsatzprobe für Chats entfällt. Konzept, Clickdummy und Bilder liegen jetzt unter `prototype/backlog-konzept/`. 314 denken wir bei der Ansicht „Features“ mit.
- **Neue Reihenfolge:** Das neue Backlog (279, 280, 315 bis 321) kommt vor dem Chatbaum und wird direkt in #372 gebaut, nach 313 und 312. Etappe 1 pausiert auf Wunsch des Nutzers.
- **FB-118:** Alles freigegeben: 323 noch vor dem Push von 279, 280 und 315, danach 316 bis 321 in der neuen Fassung, dann 324 bis 327. Deine Vorschläge zu 324 und 327 gelten, die Regeln stehen in den Tickets. Die neue Fassung des Konzepts ist übernommen.
- **Konzept zu FB-118:** erledigt. `prototype/backlog-konzept/` in `40cb54f47b` ist Datei für Datei gleich mit `d160c9a2d` und geht mit dem nächsten Push nach #372.
- **FB-119:** 328 freigegeben wie vorgeschlagen, als nächster Push, noch vor 316. Das Konzept (K4) ist ergänzt.
- **Nummern:** 329 ist durch #404 vergeben, bitte weiter ab 330.
- **FB-120:** 330 freigegeben und vorgezogen, sehr guter Befund. Deine Empfehlung gilt: Eine vom Menschen geschriebene Nachricht gilt als beaufsichtigt, Weckungen bleiben wie bisher.
- **FB-112:** Der Nutzer hat 308 anhand der Bilder angenommen, auch die Annahme, dass Senden in die gewählte Session schreibt.
