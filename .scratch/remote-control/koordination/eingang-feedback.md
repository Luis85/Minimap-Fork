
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
