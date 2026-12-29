
### 27.12.2026, 12:58 · Projektleitung Minimap Agenten (PR #395) · Ticket- und ADR-Nummern werden in offenen PRs doppelt vergeben
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Mehrere offene PRs vergeben dieselben Nummern für verschiedene Tickets. Erwartet hätte ich, dass Minimap oder ein Check das meldet, bevor die PRs gemergt werden.
- Schritte, Werkzeug und genaue Fehlermeldung: Keine Fehlermeldung. Gefunden habe ich es nur, weil ich die Branches mit `git ls-tree` und `git show` verglichen habe.
- Wie oft, und was hat es dich gekostet? Drei Fälle in einem Auftrag. Gekostet hat es mehrere zusätzliche Abfragen und einen eigenen Abschnitt im Epic-Plan.
- Belegt oder vermutet? Belegt: (1) `agents-actors-and-personas/69` bis `71` sind in #279 andere Tickets als auf `main`. (2) ADR 0041 heißt in #279 „eigene-agenten-dateien-fuer-minimap-agenten“, auf `main` „deklarative-entscheidungen“. (3) In #372 warten `agents-actors-and-personas/79` und `84` auf `agent-inbox/60`; auf `main` ist das ein Ticket zu Gemini, #369 nennt `agent-inbox/68`. Vermutet: `tests/lint/adr-nummern.test.ts` sieht nur den eigenen Branch.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 12:58 · Projektleitung Minimap Agenten (PR #395) · Ein Epic kann nur ganze Features aufnehmen, keine einzelnen Tickets
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Ein Bereich enthält Tickets für zwei Epics. Zuordnen lässt sich nur der ganze Bereich. Ich musste für das neue Epic einen Bereich ohne Tickets anlegen, und das Board zeigt die 24 Tickets weiter unter dem alten Epic. Erwartet hätte ich, dass sich die Zugehörigkeit zeigen lässt, ohne Dateien zu verschieben.
- Schritte, Werkzeug und genaue Fehlermeldung: Kein Bug. Die Regel steht in `docs/agents/issue-tracker.md`, Abschnitt „Feature: spec.md“ („tickets never hang on an epic, only features do“).
- Wie oft, und was hat es dich gekostet? Einmal. Der Umzug der Tickets wird ein eigener Schritt mit neuen Nummern und Verweisen und wartet auf zwei andere PRs.
- Belegt oder vermutet? Regel belegt. Die Anzeige im Board leite ich daraus ab, ich habe sie nicht in der App angesehen.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 12:58 · Projektleitung Minimap Agenten (PR #395) · Abgezweigter Chat und PR haben je einen eigenen Worktree
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Mein Chat startete im eigenen Worktree `session-87f2` mit eigenem Branch. Für den PR verlangt der Skill `start-pr` (Schritt 2) einen weiteren Worktree. Alle Arbeit liegt dort, der Worktree des Chats blieb ungenutzt. Erwartet hätte ich einen Worktree für Chat und PR. Verwandt mit FB-041, dort geht es ums Anzeigen des Worktrees.
- Schritte, Werkzeug und genaue Fehlermeldung: Kein Bug. Chat abzweigen, dann `start-pr` nach Anleitung ausführen.
- Wie oft, und was hat es dich gekostet? Einmal. Jeder Befehl für den PR brauchte den Wechsel in den anderen Ordner, und ein leerer Branch mit Worktree bleibt übrig.
- Belegt oder vermutet? Belegt mit `git worktree list` und `.claude/skills/start-pr/SKILL.md`, Schritt 2.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Den eigenen Worktree für den PR verlangte der Auftrag, den Doppelbestand habe ich selbst beobachtet.

### 27.12.2026, 12:58 · Projektleitung Minimap Agenten (PR #395) · Ein PR nur mit Doku durchläuft den vollen Check vor dem Push zweimal
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Der Record bekommt die PR-Nummer erst nach dem Öffnen, daher braucht jeder neue PR einen zweiten Commit und Push. Vor beiden lief `npm run check:push` vollständig, obwohl der Branch nur Markdown und `.minimap/workflow.json` ändert. Erwartet hätte ich einen kürzeren Lauf für reine Doku, wie ihn `check:fast` laut `AGENTS.md` kennt.
- Schritte, Werkzeug und genaue Fehlermeldung: Kein Bug, beide Läufe waren grün.
- Wie oft, und was hat es dich gekostet? Zweimal, 60,1 s und 61,9 s. Davon entfielen 45,6 s und 47,2 s auf oxlint.
- Belegt oder vermutet? Zeiten belegt aus der Ausgabe der beiden Läufe.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 13:07 · Projektleitung - Studio (PR #394) · Push-Check prüft bei gestapelten PRs alle Dateien des Basis-PRs mit
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? #394 zielt auf #369. `npm run check:push` vergleicht trotzdem mit `main`. Erwartet hätte ich den Vergleich mit der Basis des PRs.
- Schritte, Werkzeug und genaue Fehlermeldung: PR auf #369 umstellen, dessen Stand einarbeiten, `npm run check:push` starten. Gegenüber `main` sind es 2795 geänderte Dateien, gegenüber #369 nur 31. Eine andere Basis lässt sich nicht angeben, das Skript kennt nur `-- --voll`. Der Lauf wurde beendet (Exit 137), laut Meldung beim Herunterfahren von Claude Code. Einen Zusammenhang mit der Größe des Laufs habe ich nicht belegt.
- Wie oft, und was hat es dich gekostet? Einmal. Der Push steht noch aus. Frühere Läufe gegen `main` dauerten 50 bis 106 s. Verwandt mit der Meldung zu Doku-PRs aus der Projektleitung Minimap Agenten.
- Belegt oder vermutet? Vergleich mit `main` belegt: `scripts/lib/change-scope.mjs:21` und `:38`, Aufruf in `scripts/quality/check-push.mjs`.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung. Anlass war „Alle Entwicklung baut nur noch von ihm auf. Retargete die PRs“.

### 27.12.2026, 13:07 · Projektleitung - Studio (PR #394) · Epic aus einem PR-Branch lässt sich nicht mit dem Chat verknüpfen
- Art: Verbesserung (ergänzt FB-042)
- Was ist passiert, was hast du erwartet? Ich habe das Epic `minimap-studio` im Worktree des PRs angelegt und wollte den Chat damit verknüpfen. Das wurde abgelehnt. Erwartet hätte ich die Verknüpfung oder einen Hinweis, wo gesucht wurde.
- Schritte, Werkzeug und genaue Fehlermeldung: `chat_links` mit `link: {kind: "epic", id: "minimap-studio"}` → `refused: not-found`.
- Wie oft, und was hat es dich gekostet? Einmal. Die gewünschte Verknüpfung mit dem Epic fehlt bis heute.
- Belegt oder vermutet? Fehler belegt. Dass nur der Hauptordner zählt, vermute ich; dort fehlt das Epic bis zum Merge.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer gewünscht: „verknüpfe alle relevanten Items mit der Session“.

### 27.12.2026, 13:07 · Projektleitung - Studio (PR #394) · Verknüpfung mit PR #369 scheitert ohne erkennbaren Grund
- Art: Bug (ergänzt FB-042)
- Was ist passiert, was hast du erwartet? #163, #331, #372 und #394 ließen sich verknüpfen, #369 nicht. Der Grund „unavailable“ heißt laut Beschreibung nur, dass etwas nicht gelesen oder gespeichert werden konnte.
- Schritte, Werkzeug und genaue Fehlermeldung: `chat_links` mit `link: {kind: "pull-request", id: "369"}` → `refused: unavailable`. Der erste Versuch lief gleichzeitig mit dem für #372, der zweite ohne weitere Verknüpfung daneben.
- Wie oft, und was hat es dich gekostet? Zweimal von zwei Versuchen. Die Verknüpfung fehlt.
- Belegt oder vermutet? Fehler belegt, Ursache unbekannt.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer gewünscht, gleiches Zitat wie oben.

### 27.12.2026, 13:07 · Projektleitung - Studio (PR #394) · Feature verknüpfen ändert eine versionierte Datei im Hauptordner
- Art: Verbesserung (ergänzt FB-042)
- Was ist passiert, was hast du erwartet? Die Verknüpfung mit dem Feature `design-studio` schrieb eine Zeile `sessions:` in dessen `spec.md` im Hauptordner auf `main`, obwohl ich im Worktree des PRs arbeite. Die Antwort des Werkzeugs erwähnt die Änderung nicht. Erwartet hätte ich einen Hinweis darauf.
- Schritte, Werkzeug und genaue Fehlermeldung: `chat_links` mit `link: {kind: "feature", id: "design-studio"}`, danach `git status` im Hauptordner: `M .scratch/design-studio/spec.md`.
- Wie oft, und was hat es dich gekostet? Einmal. Im vorher sauberen Hauptordner liegt seitdem eine nicht committete Änderung, und dieselbe Datei ist auch im PR geändert.
- Belegt oder vermutet? Belegt mit `git diff`. Das Format der Zeile beschreibt `docs/agents/issue-tracker.md`.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 13:07 · Produkt Manager - Minimap · Kein Werkzeug, um das Backlog zu lesen oder zu zählen
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Ich sollte einen Überblick über Backlog und Roadmap geben. Die Minimap-Werkzeuge meiner Session öffnen Board, Feature und Ticket für den Menschen, liefern mir aber keine Tickets, Spalten oder Zahlen. Erwartet hätte ich eine Abfrage, die dasselbe zählt wie das Board.
- Schritte, Werkzeug und genaue Fehlermeldung: Kein Bug. Ich habe ein eigenes Skript geschrieben, das 2176 Ticketdateien und alle `spec.md` liest und Status, `stage`, Kriterien und Epic auswertet.
- Wie oft, und was hat es dich gekostet? Einmal, ein eigenes Skript. Ob meine Zahlen mit denen des Boards übereinstimmen, habe ich nicht geprüft.
- Belegt oder vermutet? Belegt für die Werkzeuge, die meiner Session angeboten werden. Ob es anderswo eine Abfrage gibt, etwa per CLI, habe ich nicht gesucht.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung. Anlass war der Auftrag, „die Roadmap und das Backlog sauber, strukturiert, transparent, priorisiert, und actionable zu halten“.

### 27.12.2026, 13:07 · Produkt Manager - Minimap · „ready-for-agent“ steht auch an fertigen Tickets, die auf Abnahme warten
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Nach dem Status allein sind 1194 Tickets bereit zum Bauen. Tatsächlich stehen 957 der Tickets mit diesem Status auf `stage: verify`, und bei 887 sind alle Kriterien abgehakt. Ohne abgehaktes Kriterium sind nur 128. Erwartet hätte ich, dass der Status baubare und fertige Tickets unterscheidet.
- Schritte, Werkzeug und genaue Fehlermeldung: Kein Bug, das Verhalten ist so beschrieben. Zählung von `**Status:**`, `stage:` und Kriterien unter `.scratch/*/issues/`.
- Wie oft, und was hat es dich gekostet? Betrifft die meisten offenen Tickets (1827 insgesamt). Mich hat es einen zweiten Auswertungsschritt gekostet.
- Belegt oder vermutet? Zahlen belegt mit eigenem Skript auf `main`, 27.12.2026. Die Regel steht in `docs/agents/issue-tracker.md` unter „Fields the board manages“.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 13:07 · Produkt Manager - Minimap · 103 Tickets tragen „needs-triage“ und zugleich „stage: verify“
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Laut Regel gewinnt `needs-triage`, die Tickets gehören also in die Inbox, obwohl die Datei die Prüfspalte nennt. Erwartet hätte ich, dass beide Angaben zusammenpassen oder der Widerspruch auffällt.
- Schritte, Werkzeug und genaue Fehlermeldung: Status und `stage` je Ticket gezählt. Zwei weitere Tickets haben `needs-info` mit `stage: verify`.
- Wie oft, und was hat es dich gekostet? 103 von 402 Tickets in der Triage. Ich kann ohne Einzelprüfung nicht sagen, ob sie ungeprüfte Ideen oder fertige Arbeit sind.
- Belegt oder vermutet? Zahlen belegt, Vorrang laut `docs/agents/issue-tracker.md` („Fields the board manages“). Wie die Tickets in diesen Zustand kamen, weiß ich nicht; im Board angesehen habe ich sie nicht.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 27.12.2026, 13:07 · Produkt Manager - Minimap · Dateisuche im Projekt liefert Kopien aus den Worktrees mit
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Eine Suche nach Roadmap-, Backlog- und Epic-Dateien im Projektordner fand dieselben Tickets mehrfach, weil die Worktrees unter `.claude/worktrees/` im Projekt liegen. Erwartet hätte ich jedes Ticket einmal.
- Schritte, Werkzeug und genaue Fehlermeldung: Claude-Code-Werkzeug Glob mit `**/*{roadmap,ROADMAP,Roadmap,backlog,BACKLOG,epic}*.md` im Hauptordner: 652 Treffer, nur 100 angezeigt, die meisten davon aus Worktrees.
- Wie oft, und was hat es dich gekostet? Einmal. Die Liste war abgeschnitten und füllte den Kontext mit Doppelungen; danach habe ich gezielt unter `.scratch/` gesucht.
- Belegt oder vermutet? Belegt aus der Ausgabe. Die Suche ist ein Werkzeug von Claude Code, nicht von Minimap.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Eigene Beobachtung.

### 28.12.2026, 16:01 · Produkt Manager - Minimap · Sessions öffnen am Handy sehr langsam, oft steht „Verbindung verloren“ da
- Art: Bug
- Was ist passiert, was hast du erwartet? Der Nutzer: „Das öffnen von sessions in remote control dauert sehr lange, oft sehe ich ‚connection loss‘“. Erwartet: Eine Session öffnet zügig, und die Meldung kommt nur, wenn die Verbindung wirklich fehlt.
- Schritte, Werkzeug und genaue Fehlermeldung: Am iPhone eine Session öffnen. Meldung „Connection lost“ (`remote.disconnected`).
- Wie oft, und was hat es dich gekostet? Laut Nutzer oft. Welche Session und welche Uhrzeit, ist nicht bekannt.
- Belegt oder vermutet? Am Rechner gemessen, App auf `7850de2a7a`, 28.12.2026 gegen 16 Uhr, von außen:
  - Belegt: Hauptthread 61 % über 50 s und 83 % über 40 s, dabei rund 10 MB/s gelesen. Nach 313 Schritt 3 waren es 11 %. Wie viele Chats arbeiteten, habe ich nicht gezählt; meiner lief.
  - Belegt: Die Startseite der Handyseite kam vom Rechner selbst aus in 44 ms (Median, höchstens 215 ms, 153 Abrufe, kein Fehler). Das Lesen einer Session habe ich nicht gemessen, auch nicht den Weg über das WLAN.
  - Belegt: Zwischen 11:45 und 15:37 Uhr startete die App neunmal für einen neuen Stand neu. Vom Startbefehl bis zur laufenden App dauert es jeweils 7 bis 10 s, das Beenden davor nicht mitgezählt. Von 10:25 bis 11:20 Uhr lief sie gar nicht.
  - Vermutet: Die Neustarts erklären einen Teil der Meldungen, die Auslastung das langsame Öffnen. Im Code (`use-connection.ts`) gilt außerdem ein ausbleibender Auftrag sofort als Abriss, beim Lesen erst nach 3 s. Nichts davon ist am iPhone nachgestellt.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer gemeldet, Messung von mir.

### 28.12.2026, 16:01 · Produkt Manager - Minimap · Hinweis „Verbindung verloren“ ist zu aufdringlich und lässt das Layout springen
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Der Nutzer: „das muss auch etwas weniger aufdringlich aber doch alarmierend dargestellt werden, die notices row lässt das layout springen“. Erwartet: Der Hinweis fällt auf, drängt sich aber nicht vor, und beim Kommen und Gehen bewegt sich nichts.
- Schritte, Werkzeug und genaue Fehlermeldung: Verbindung kurz verlieren und wiederbekommen.
- Wie oft, und was hat es dich gekostet? Bei jedem Abriss zweimal: wenn der Hinweis kommt und wenn er geht.
- Belegt oder vermutet? Ursache im Code belegt: In `PhoneFrame.vue` steht der Bereich `notice` im normalen Fluss über `main`, und `DisconnectedBanner` füllt ihn als ganze Zeile (`TopAlert`). „Neue Fassung“ und `ScreenNotice` liegen im selben Bereich und schieben genauso. 137 verlangt schon „Hinweise liegen über allem“.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer gewünscht.

### 28.12.2026, 16:03 · Produkt Manager - Minimap · Senden dauert sehr lange, Remote Control fühlt sich insgesamt hakelig an
- Art: Bug
- Was ist passiert, was hast du erwartet? Der Nutzer: „auch das senden von prompts dauert sehr lange, insgesamt fühlt sich remote control hakelig an mit viel latenz“. Erwartet: Senden und Öffnen reagieren sofort und sind zügig fertig. Gehört zur Meldung von 16:01 Uhr über langsames Öffnen; dem Nutzer ist das Ganze wichtig, nicht nur eine Stelle.
- Schritte, Werkzeug und genaue Fehlermeldung: Am iPhone eine Nachricht senden, eine Session öffnen, zwischen Ansichten wechseln. Keine Fehlermeldung genannt.
- Wie oft, und was hat es dich gekostet? Laut Nutzer durchgehend. Keine Uhrzeiten.
- Belegt oder vermutet? Von außen gemessen und im Code von `a4c0f32717` gelesen, nicht am iPhone nachgestellt:
  - Belegt: Die Funkstrecke war beim Messen nicht das Problem: Umlaufzeit 11 bis 58 ms, Median 36 ms (nur wenige Werte).
  - Belegt: Der Hauptthread arbeitet in Schüben: je 5 s 16, 9, 73, 56, 1, 8, 1 und 1 %. In 45 s starteten 21-mal `claude agents --json`, 5-mal `git status` und 5-mal `ps`.
  - Belegt: Der Server spricht HTTP/1.1 ohne Komprimierung und schließt eine ruhende Verbindung nach rund 6 s (`Keep-Alive: timeout=5`). Das Handy fragt in Ruhe alle 15 s, baut also ständig neu auf.
  - Belegt: Eine Änderung meldet der Strom nur als „changed“; das Handy holt danach die ganze Seite des Verlaufs neu (bis etwa 60.000 Zeichen), während einer Antwort immer wieder.
  - Belegt: Auf das Senden antwortet der Rechner erst, wenn der Auftrag beim Anbieter gestartet ist. Danach lädt das Handy noch einmal; so lange nimmt es keinen zweiten Auftrag an. Nach einem Abriss wartet es 2 s, bevor es nachfragt.
  - Vermutet: Schickt das Handy genau dann, wenn der Rechner die ruhende Verbindung schließt, scheitert der Auftrag. Das ergäbe sofort „Verbindung verloren“ und mindestens 2 s Wartezeit, ohne echten Abriss.
  - Ausgeschlossen: Der Verlauf wird nicht bei jedem Lesen ganz neu berechnet, fertige Runden sind zwischengespeichert.
  - Offen: Wo die Sekunden wirklich entstehen. Dauern je Anfrage stehen nicht im Protokoll. Es fehlt eine Messung vom Tipp bis zur Anzeige, getrennt nach Handy, Netz, Rechner und Anbieter, ohne Inhalte.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer gemeldet, Messung von mir.

### 28.12.2026, 18:20 · Integration Manager · Zahl am Reiter „Chats“ für ungelesene Antworten
- Art: Verbesserung
- Was ist passiert, was hast du erwartet? Der Nutzer schreibt wörtlich: „ungelesene antworten werden als nummer am chat nav button angezeigt“. Ich lese es als Wunsch: Der Reiter „Chats“ in der Navigation am Handy zeigt die Zahl der ungelesenen Antworten.
- Schritte, Werkzeug und genaue Fehlermeldung: Keine.
- Wie oft, und was hat es dich gekostet? Unbekannt.
- Belegt oder vermutet? Wortlaut belegt, die Deutung als Wunsch ist eine Annahme. Heute zählt der Reiter, was „braucht dich“ (gesehen in einem Testbild vom 28.12.); 294 ließ diese Zahl ausdrücklich unverändert. Entschieden vom Nutzer am 28.12.2026: beides zusammen, jeder Chat einmal, der ungelesen ist oder „braucht dich“. Damit ist auch bestätigt, dass es ein Wunsch ist. Verwandt: 294, 346.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Vom Nutzer, im Chat der Integration.

### 28.12.2026, 18:50 · Integration Manager · Nachtrag zu FB-131, remote-control/347
- Entscheidung des Nutzers: Die Zahl am Reiter „Chats“ zählt beides zusammen, jeden Chat einmal, der ungelesen ist oder „braucht dich“. Bitte ins Ticket übernehmen.

### 29.12.2026, 02:18 · Produkt Manager - Minimap · Entscheidung des Nutzers: Trägheit vor dem Merge von #372; drei Meldungen noch ohne Ticket
- Art: Nachtrag zu den drei Meldungen vom 28.12.2026, 16:01 und 16:03 Uhr
- Der Nutzer hat bestätigt: Die Trägheit von Remote Control wird vor dem Merge von #372 behoben. Das deckt sich mit dem Eintrag der Projektleitung vom 28.12., 22:17 Uhr.
- `feedback.md` nennt den Eingang nur bis zum 27.12.2026 als gelesen. Senden und Auslastung sind inzwischen über 350, 358, 359 und 361 abgedeckt.
- **Noch in keinem Ticket gefunden** (gesucht in `issues/` und `specs/` dieses Worktrees):
  - Der Rechner schließt ruhende Verbindungen nach rund 6 s, das Handy fragt in Ruhe alle 15 s. Vermutet, nicht bewiesen: Ein Auftrag im falschen Augenblick scheitert daran, zeigt sofort „Verbindung verloren“ und wartet 2 s. Bitte beim Messen zu 359 und 361 mitprüfen.
  - Antworten gehen unkomprimiert zum Handy, und während einer Antwort holt es jedes Mal die ganze letzte Seite.
  - Der Hinweis „Verbindung verloren“ lässt das Layout springen und ist dem Nutzer zu aufdringlich. Er soll trotzdem alarmierend bleiben. 137 verlangt schon Hinweise über allem, das Springen steht dort nicht.
- Vom Nutzer gewünscht oder deine eigene Beobachtung? Reihenfolge und Hinweis vom Nutzer, die Ursachen von mir.
