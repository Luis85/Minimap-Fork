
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
