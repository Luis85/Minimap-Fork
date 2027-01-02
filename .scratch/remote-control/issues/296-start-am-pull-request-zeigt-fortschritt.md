---
stage: verify
---

# 296: Ein Start mit Arbeitsordner zeigt, was gerade geschieht

**What to build:** Beginnt am Handy eine Session, für die der Rechner erst einen Worktree anlegt, ob als neuer Chat oder an einem Pull Request, zeigt die Ansicht sofort die eigene Nachricht und danach jeden Schritt. Der Start lässt sich verlassen und abbrechen und endet immer mit Chat oder Grund.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-104, FB-105, FB-106 · Verwandt: 10, 13, 41 (Branch holen), 54 (Ausgang eines Auftrags), 284, 288

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer: „wenn ich aus dem backlog über einen pr der noch nicht bei uns liegt eine neue session starte dauert es sehr lang und es steht nur ein satz da, session startet, und nichts weiter passiert. bad ux.“

Derselbe Nutzer kurz darauf, für jeden Start mit Worktree: „das anlegen von sessions mit worktree dauert eine weile. währenddessen wirkt die app wie eingefroren, der nutzer bekommt kein feedback“

## Was passieren sollte

Die Nachricht steht sofort im Verlauf, darunter der laufende Schritt. Man sieht, dass es vorangeht, kann weggehen und findet den Start wieder.

## Schritte zum Nachstellen

1. Im Backlog einen Pull Request öffnen, dessen Branch in keinem Worktree auf dem Rechner liegt (kein Fork).
2. Unten eine Nachricht schreiben und senden.
3. Bis der Chat aufgeht, steht nur ein Satz da.
4. Ebenso: in den Einstellungen „Neuer Worktree“ als Arbeitsordner wählen und aus der Liste der Chats einen neuen Chat beginnen.

## Ursache

**Belegt** (nur gelesen):

- Vor dem Chat laufen nacheinander: Stand des Autopiloten bei GitHub fragen (`heldByAutopilot`), Branch holen (`branches.start` in `handed-pulls.ts`), Worktree anlegen und vorbereiten (`worktrees.create`), Chat öffnen und Auftrag senden. Schon das Holen darf bis zu 180 Sekunden dauern (`SLOW_MS` in `publish-access.ts`).
- Das Handy erfährt davon nichts. Der Rechner antwortet mit 202, „läuft noch“, ohne Schritt; `settled` in `outcome.ts` fragt ohne Obergrenze weiter.
- Schritte kennt der Rechner schon: `StartPhase` in `src/shared/session-progress.ts`. Der Start vom Handy reicht sie nicht weiter (`src/main/remote-control/worktrees.ts`).
- Am Pull Request zeigt `SessionStart.vue` nur den Satz. `NewSession.vue` zeigt beim Warten immerhin die eigene Nachricht.
- Abbrechen geht nicht: Das Abbruchsignal in `worktrees.ts` löst niemand aus.
- Solange ein Start läuft, ist das Eingabefeld des Formulars gesperrt (`StartDock.vue`), und ein zweiter Start wird ohne Hinweis verworfen (`start` in `use-new-session.ts`). Das passt zum Eindruck „eingefroren“.
- Dass ein Start läuft, steht nur im Speicher der Seite (`use-new-session.ts`).

**Vermutet:** Die meiste Zeit kosten Holen und Vorbereiten. Gemessen ist nichts. Offen ist auch, ob der gemeldete Start am Ende noch gelang oder hängen blieb.

## Abnahmekriterien

- [ ] Zuerst gemessen: Dauer je Schritt an einem Pull Request, dessen Branch fehlt, und bei einem neuen Chat mit Worktree. Das Ergebnis steht hier in den Comments; ein vermeidbar langsamer Schritt wird behoben oder bekommt ein eigenes Ticket.
  - Prüfung: standard · manual
- [ ] Nach dem Senden stehen die eigene Nachricht samt Anhängen und der erste Schritt sofort da, ohne auf den Rechner zu warten.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Der laufende Schritt steht in Alltagsworten da, etwa „Branch wird geholt“, „Arbeitsordner wird vorbereitet“, „Agent startet“. Erledigte Schritte sind erkennbar; ein Schritt, der nicht nötig ist, fehlt. Eine erfundene Prozentzahl gibt es nicht.
  - Prüfung: critical · Test am Hauptprozess und Komponententest · Nutzer
- [x] Dauert ein Schritt auffällig lange, sagt die Zeile das und dass man die Ansicht verlassen kann.
  - Prüfung: standard · Komponententest mit gestellter Uhr
- [x] Wer weggeht oder die App neu öffnet, findet den laufenden Start in der Liste der Chats wieder. Er beginnt dadurch nicht doppelt.
  - Prüfung: critical · Test mit derselben Kennung nach dem Neuladen
- [x] Der Start lässt sich abbrechen, solange der Auftrag noch nicht beim Agenten ist. Der Text steht danach wieder im Eingabefeld, und ein halb fertiger Arbeitsordner wird beim nächsten Versuch weiter benutzt.
  - Prüfung: critical · Test am Hauptprozess
- [x] Jeder Start endet mit dem Chat oder mit einem Grund am betroffenen Schritt samt „Erneut versuchen“. Antwortet ein Schritt nicht, endet er nach einer festen Zeit.
  - Prüfung: critical · Test mit einem Git, das nie antwortet
- [ ] Dieselbe Anzeige gilt für jeden Start vom Handy, der einen Arbeitsordner anlegt: neuer Chat, Idee und Pull Request.
  - Prüfung: critical · Komponententest je Weg · Nutzer
- [ ] Während des Starts bleibt die übrige App bedienbar: andere Chats öffnen, lesen und schreiben. Ist ein zweiter Start noch nicht möglich, sagt die App das, und der Text bleibt stehen.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Der Vertrag nennt dem Handy nur feste Wörter für die Schritte, keine Pfade und keine Ausgaben von Git.
  - Prüfung: critical · Vertragstest

## Comments

- 27.12.2026, Feedback: Annahme: „noch nicht bei uns liegt“ heißt, der Branch hat keinen Worktree auf dem Rechner. Bei Forks beginnt heute bewusst keine Session am Pull Request; das bleibt.
- 27.12.2026, Feedback: Falls es zu groß ist, zuerst eigene Nachricht, Schritte und sicheres Ende; danach Wiederfinden in der Liste und Abbrechen.
- 27.12.2026, Feedback: Um FB-105 erweitert, gleiche Ursache: Das Ticket gilt jetzt für jeden Start mit Worktree, nicht nur am Pull Request.
- 27.12.2026, Projektleitung: Freigegeben in zwei Teilen, je mit eigenem Push. **Teil 1**, nach der Pause gleich nach 287, 284 und 293: messen, eigene Nachricht sofort, Schritte, Hinweis bei langer Dauer, sicheres Ende mit Grund. **Teil 2**, nach 285 und 286: in der Liste wiederfinden und abbrechen. Ein Fehler, aber keiner, der Arbeit verhindert; darum unterbricht er den Merge von #369 nicht.
- 27.12.2026, Projektleitung: Spur am Rechner, vermutlich der gemeldete Start (#60): Der Worktree entstand um 17:00:05 Uhr, der erste Eintrag des Chats folgte um 17:00:23 Uhr. Dieser Start gelang also, und allein nach dem Anlegen vergingen 18 Sekunden. Wie lange GitHub-Abfrage und Holen davor dauerten, steht in keinem Protokoll; auch das bitte messen.
- 27.12.2026, Projektleitung: Nach der zweiten Meldung vorgezogen: **Teil 1 kommt als Erstes nach der Pause**, vor 287, 284 und 293. Auch der zweite Start gelang vermutlich: Worktree um 17:03:37 Uhr, erster Eintrag des Chats um 17:04:11 Uhr, also 34 Sekunden ohne Rückmeldung. Dort musste kein Branch geholt werden; das Vorbereiten und der Start des Agenten gehören deshalb mit in die Messung.
- 27.12.2026, Feedback: Der Nutzer bestätigt: Alle Starts gelangen, „es ist nur zäh“. Kein Hänger. Als Vorbild für die Anzeige nennt er die Schrittliste beim Projektladen am Rechner (`StartupChecklist.vue` mit `loadPlan`): alle Schritte untereinander, der laufende hervorgehoben, erledigte abgehakt. Das gilt für Teil 1. Das gemeinsame System dahinter ist 297.
- 27.12.2026, Umsetzung: Teil 1 gebaut (`006fb7866b`, `f6618b0232`, örtlich, noch nicht gepusht). Messung mit einem Klon dieses Repos, eigenem Profil und Ersatzagent, zwei Läufe: Prüfen unter 0,1 s, Arbeitsordner anlegen 1,9 bis 3,2 s, **vorbereiten 33,5 und 38,6 s**. Die Vorbereitung ist `npm ci`, das der Nutzer für dieses Projekt freigegeben hat. Wie lange ein echter Agent zum Starten braucht, ist nicht gemessen. Bilder: `../bilder/296-start-laeuft.png`, `../bilder/296-start-gescheitert.png`.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 4, 7, 10 belegt. Teil 1 ist auf #372 (`81b2c7b844`). 1: Holen des Branches und Start eines echten Agenten sind nicht gemessen. 5, 6: Teil 2, in der Liste wiederfinden und abbrechen. 2, 3, 8, 9: gebaut mit Komponententests, der Nutzer prüft.
- 28.12.2026, Umsetzung: Teil 2 gebaut, örtlich, noch nicht gepusht. **Wiederfinden:** Das Handy merkt sich Kennung, Formular und Text des laufenden Starts auch über das Beenden der App hinweg. Es fragt danach nur nach dem Ausgang und beginnt nichts zweimal. Wer die Ansicht verlässt, sieht den Start oben in der Liste der Chats mit seinem Schritt. Bilder und Dateien gehen beim Beenden der App verloren, wie bisher. **Abbrechen:** in der Ansicht und in der Liste. Der Text steht danach wieder im Eingabefeld. Ein halb oder ganz fertiger Arbeitsordner bleibt für den nächsten Versuch vorgemerkt. Ist der Auftrag schon beim Agenten, geht der Chat trotzdem auf. Kein neuer Weg am Server: Die vorhandene Frage nach dem Ausgang eines eigenen Auftrags trägt jetzt auch den Wunsch, ihn abzubrechen. Reißt die Verbindung ab, fragt ein Start dreimal nach, bevor er „ungewiss“ sagt. Bild: `../bilder/296-start-in-der-liste.png`.
- 28.12.2026, Umsetzung: Teil 2 ist auf #372 (`97f5488e54`), CI grün, läuft in der App. Belegt sind auch 5 und 6 (`StartProgress.test.ts`, `start-steps.test.ts`, `worktrees.test.ts`). 1 bleibt offen: Holen des Branches und Start eines echten Agenten sind nicht gemessen. 2, 3, 8, 9 prüft der Nutzer.
