# 08: Schneiden, Bauen und Belegen mit den Befehlen des Projekts

**What to build:** `slice-tickets`, `implement-ticket` und `prove-pr-done` lesen aus `ENVIRONMENT.md`, womit ein Projekt prüft, statt Befehle von Minimap vorauszusetzen.

**Type:** task

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md) · Entscheidungen D7

**Anlass:** 42 der 60 Skills nennen `npm run`-Befehle oder Pfade unter `src/` (gezählt am 28.12.). In einem anderen Projekt gibt es sie nicht. Diese drei sind der kürzeste Weg vom Plan zum belegten Ergebnis.

**Wie:** `ENVIRONMENT.md` bekommt im Text einen Abschnitt „Prüfen“ mit vier Anlässen: beim Arbeiten, vor dem Push, vor dem Review, Spur des Plans. Je Anlass ein Befehl oder „keiner“. Die Skills nennen den Anlass, der Befehl steht nur noch dort.

**Grenzen:** Für dieses Repository ändert sich keine Prüfung, nur ihr Fundort. Das Anlegen von Worktrees bekommt in den Skills den einfachen Git-Befehl als Weg, wenn das Projekt keinen eigenen hat. Die übrigen Skills folgen erst, wenn sich dieser Weg bewährt.

## Abnahmekriterien

- [x] `ENVIRONMENT.md` nennt je Anlass genau die Befehle, die heute in den drei Skills stehen; Minimap liest die Datei weiter ohne Meldung.
  - Prüfung: critical · Vergleich vorher und nachher; vorhandene Tests zu ENVIRONMENT.md · manual
- [x] Die drei Skills enthalten keinen `npm run`-Befehl und keinen Pfad unter `tests/` mehr.
  - Prüfung: standard · Suche in den drei Ordnern · manual
- [x] Fehlt der Abschnitt „Prüfen“, fragt der Skill einmal nach dem Prüfbefehl und erfindet keinen.
  - Prüfung: review · Lesen der Skills · manual
- [x] In einem kleinen fremden Projekt ohne Minimap schneidet, baut und belegt ein Agent damit ein Ticket.
  - Prüfung: critical · Protokoll des Laufs mit Projekt, Commit und Ergebnis · manual
- [ ] In diesem Repository läuft ein echtes Ticket mit denselben Prüfungen wie bisher durch.
  - Prüfung: review · Vergleich mit einem früheren Ticket · manual

## Comments

- 2027-01-02 · Gebaut. Zu den vier geplanten Anlässen kamen Zeilen für einen einzelnen Test, den Lauf ohne CI, das Tor der CI und Worktrees; sonst wäre etwas verloren gegangen, das die Skills heute nennen. „Vor dem Push“ ist neu in `implement-ticket`, verlangt war es schon in `AGENTS.md`.
- 2027-01-02 · Probe a, fremdes Projekt mit „Prüfen“, ohne GitHub (Wegwerf-Repository, JavaScript, Start 645f4a8): Ein frischer Agent schnitt ein Ticket, baute es auf 2fcc564 und belegte es auf 3e43438. Alle Prüfbefehle kamen aus der Tabelle; 4 Tests grün, drei absichtliche Fehler im Code wurden rot. Er baute und prüfte selbst, das Urteil ist also nicht unabhängig.
- 2027-01-02 · Probe b, dasselbe Projekt ohne `ENVIRONMENT.md`: Der Agent hielt vor dem Bauen an, fragte einmal nach dem Prüfbefehl, schlug den aus `package.json` vor und führte ihn nicht aus.
- 2027-01-02 · Beide nannten Stellen, an denen die Skills Dateien dieses Projekts voraussetzen. Die Regeln dafür stehen jetzt in den Skills: fehlende Dokumente und Skills, Ort der Tickets und Worktrees, Nachweis ohne GitHub.
- 2027-01-02 · Probe c, mit den nachgebesserten Skills im selben Wegwerf-Projekt (Start 11d19a5): Ein Agent schnitt und baute auf 3027331, ein zweiter, der nur den Branch kannte, belegte 4 von 4 Kriterien auf bdb0ec5 mit Code, Test und Gegenprobe und gab das Urteil „abnehmen“. Sechs unklare Sätze, die beide nannten, sind danach noch klargestellt.
- 2027-01-02 · Offen: das letzte Kriterium. Ein echtes Ticket hier mit den geänderten Skills fehlt noch; der Durchlauf ([47](47-durchlauf-zwei-factories.md)) kann es liefern.
