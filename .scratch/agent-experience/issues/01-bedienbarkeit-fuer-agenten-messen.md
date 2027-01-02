# 01: Messen, wie gut und sparsam Agenten mit Minimap arbeiten

**What to build:** Eine wiederholbare Messung zeigt, ob ein Agent, der nur die Werkzeuge von Minimap hat, sich zurechtfindet, seine Aufgabe schafft und was das an Tokens kostet. Daraus entstehen feste Obergrenzen, die jede Änderung einhalten muss.

**Type:** task

**Status:** needs-triage

Meldung: FB-164 · Früher: remote-control/457 · Verwandt: 02 (Werkzeuge verbessern), remote-control/361 bis 363 (Leistung messen), agentenrechte/01 (Test: nur mit Werkzeugen von Minimap), agentenrechte/05 bis 07 (Dateiwerkzeuge, Rechte, bash), agenten-zugriff/14 und 16 (Katalog, MCP, CLI), harness-evaluation/01 (Prüfstand)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte ausserdem die AX verbessern, also die UX für Agents. Gerade unser MCP und Server müssen so agentenfreundlich, bedienbar, wirtschaftlich, verständlich sein für AI-Agents wie nur irgend möglich. Der Composer ist das Haupt UI für Menschen, für Agents ist es die CLI und MCP. Mein Ziel ist, Agents prinzipiell alle Rechte in einem Projekt zu entziehen und alle Tools nur über minimap bereitzustellen. Die Agents müssen sich ohne weiteres und ohne großen token verbrauch in diesem Szenario wiederfinden und arbeiten können.“

**Nutzen:** Ob etwas für Agenten einfacher geworden ist, zeigt eine Zahl statt eines Gefühls. Und bevor Agenten ihre eigenen Werkzeuge verlieren, steht fest, dass die von Minimap genügen.

## Befund

**Belegt** (nur gelesen):

- Der Teil „alle Rechte entziehen, Werkzeuge nur über Minimap“ ist schon entschieden und in `.scratch/agentenrechte/spec.md` geschnitten (R1 bis R5, 29.12.2026). Es fehlt dort ein Maß dafür, wie verständlich und sparsam die Werkzeuge sind.
- agentenrechte/01 vergleicht einmalig eigene Werkzeuge mit denen von Minimap: Ergebnis, Dauer, Tokens, Aufrufe. Darauf lässt sich aufbauen.
- MCP-Werkzeuge und CLI entstehen aus einem gemeinsamen Katalog. Als eigene Werkzeuge erscheinen höchstens 40 Operationen, der Rest geht über `search-catalog` und `call-operation`.

**Gemessen** am 30.12.2026 in den Verläufen von Claude Code zu diesem Projekt aus 14 Tagen (45 Dateien, nur Zählungen; abgezweigte Verläufe können doppelt zählen):

- 1.108 Aufrufe von Minimap stehen 34.453 Aufrufen anderer Werkzeuge gegenüber, davon 31.686 Bash. Das zeigt, wie heute gearbeitet wird, nicht, dass Minimaps Werkzeuge schlechter sind: Die Agenten hatten ihre eigenen.
- Eine Antwort von `search-catalog` hat im Mittel rund 15.300 Zeichen, `autopilots_events` 9.600, `interactions_docs` 3.700. Die meisten übrigen Antworten liegen unter 500.
- `call-operation` endete in 20 von 118 Aufrufen mit Fehler oder Ablehnung.

## Abnahmekriterien

- [ ] Zuerst kommt, was ohne Modell messbar ist: die Größe von Werkzeugliste, Beschreibungen und Antworten.
  - Prüfung: critical · Bericht
- [ ] Ein fester Satz von Aufgaben deckt den Alltag ab: sich im Projekt orientieren, ein Ticket finden und seinen Stand ändern, Code suchen und ändern, Tests ausführen, einen anderen Chat ansprechen, dem Nutzer etwas zeigen.
  - Prüfung: review · Liste der Aufgaben · Nutzer
- [ ] Je Aufgabe werden Erfolg, Tokens, Zahl der Aufrufe, Fehlgriffe und Dauer gemessen, für MCP und CLI und für mindestens zwei Anbieter.
  - Prüfung: critical · Bericht mit Rohzahlen
- [ ] Eigens gemessen ist der Einstieg: wie viele Tokens die Werkzeugliste kostet, bevor der Agent etwas tut, und wie viele Aufrufe bis zum ersten richtigen Schritt vergehen.
  - Prüfung: critical · Bericht
- [ ] Der Agent startet dabei ohne Vorwissen und ohne eigene Werkzeuge. Vergleich ist derselbe Agent mit seinen eigenen.
  - Prüfung: critical · Protokoll der gemeldeten Werkzeuge
- [ ] Aus dem Ergebnis entstehen Obergrenzen für Werkzeugliste, Beschreibungen und Antworten. Was sich ohne Modell prüfen lässt, prüft die CI; eine Überschreitung nennt das Werkzeug und die Zahl.
  - Prüfung: critical · Test in der CI
- [ ] Läufe mit einem Modell starten nur auf Verlangen. Zahl, Modell und geschätzter Verbrauch stehen vorher da, und der Nutzer sagt Ja.
  - Prüfung: critical · Test des Starts · Nutzer
- [ ] Der Bericht trennt Gemessenes von Vermutetem und nennt die Schwankung zwischen gleichen Läufen.
  - Prüfung: review · Durchsicht

## Comments

- 30.12.2026, Feedback: Angelegt. Der Bereich passt nur aus dem Grund hierher, dass Feedback seine Tickets in `remote-control` schreibt; inhaltlich gehört es zu `agentenrechte` und `agenten-zugriff`. Die Projektleitung darf es umziehen. Vorschlag: mit agentenrechte/01 zusammen planen, damit die Läufe nur einmal Kontingent kosten.
- 30.12.2026, Feedback: Laut Projektleitung zusammen mit agentenrechte/01 nach 0.1.0 geplant. Der Umzug in einen anderen Bereich kommt nach dem Merge von #372; seit 459 ist auch „Agent Experience“ ein Ziel dafür.
- 01.01.2027, Product Manager: Umgezogen aus `remote-control/457`, Inhalt unverändert. Zahlen in älteren Kommentaren meinen die alten Nummern.
