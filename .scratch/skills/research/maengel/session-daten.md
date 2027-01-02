# Was Session-Daten über einen Skill verraten

Stand 25. Dezember 2026, zu [Ticket 03](../../issues/03-maengel-aus-sessions-erkennen.md).

## Ergebnis

| Anbieter | Vom Nutzer aufgerufen | Vom Agenten gewählt | Aufwand | Geprüft an |
|---|---|---|---|---|
| Claude Code | zählbar | zählbar, auch in Subagenten | nur Teilwert | echte Session und zwei Versuchsläufe mit 2.1.358 |
| Codex | zählbar | nur als gewöhnlicher Lesebefehl | keine Zuordnung gefunden | zwei Versuchsläufe mit 0.180.0 |
| Gemini (Antigravity CLI) | unbekannt | unbekannt | unbekannt | nur Dokumentation und Code von Minimap |
| Ollama | entfällt | entfällt | entfällt | Code von Minimap: Skills sind `unsupported` |

**Empfehlung für die erste Version:** Zahlen nur für Claude Code. Bei Codex fehlten die selbst gewählten Skills; eine halbe Zahl sähe wie eine ganze aus und verfälschte den Vergleich aus D15. Bei den anderen Anbietern steht „keine Daten“, nie eine Null.

Die Versuchsläufe liefen mit den echten Programmen in eigenen Ordnern gegen einen lokalen Ersatzserver mit festen Antworten. Sie zeigen, was protokolliert wird, nicht, wie sich ein Modell verhält.

## Claude Code

- **Vom Agenten gewählt:** steht als Werkzeug `Skill` mit dem Namen im Transkript. Minimap zählt das schon (`src/shared/claude-data/usage-metrics-parts.ts`).
- **Vom Nutzer getippt:** `/name` steht als `<command-name>/name</command-name>` in der Nachricht des Nutzers, ohne Werkzeug `Skill`. Minimap zählt es deshalb heute **nicht** als Skill. Eingebaute Befehle wie `/clear` stehen gleich da; zählen darf nur, was ein bekannter Skill ist.
- **In Subagenten:** steht als Werkzeug `Skill` in der Datei des Subagenten unter `<session>/subagents/`. Die Kennzahlen von Minimap fassen diese Dateien mit der Session zusammen.
- **Aufwand:** Antworten tragen `attributionSkill` samt Verbrauch. In der echten Session endete die Zuordnung bei zwei Skills nach einer und nach zwei Runden, obwohl beide die Arbeit länger bestimmten. Im Versuchslauf mit Subagent fehlte sie ganz. Der Wert ist also immer eine Untergrenze.

Eine Zusage von Anthropic für `attributionSkill` ist nicht gesucht worden.

## Codex

- **Vom Nutzer genannt** (`$name`): Im Protokoll unter `sessions/` folgt eine eigene Nachricht mit `<skill><name>…</name><path>…</path>` und der ganzen Anleitung. Name und Fundort sind eindeutig.
- **Vom Agenten gewählt:** Codex nennt dem Modell nur Name und Pfad der Skills, das Modell liest `SKILL.md` selbst. Im Protokoll steht dann ein gewöhnlicher Befehl wie `cat …/SKILL.md`. Er zeigt nicht, ob der Skill befolgt oder nur angesehen wurde.
- **Zugang:** Minimap fragt Codex heute über dessen Schnittstelle (`thread/read`) ab, statt die Protokolle zu lesen. Ob der `<skill>`-Block dort ankommt, ist nicht geprüft.

## Gemini

Minimap bindet die Antigravity CLI (`agy`) an, nicht die Gemini CLI. Deren Werkzeug `activate_skill` (im Paket 0.74.1 gefunden) gilt hier also nicht.

- Laut [Dokumentation](https://antigravity.google/docs/skills/) liest der Agent bei passender Aufgabe die ganze `SKILL.md`; der Nutzer ruft einen Skill mit `/name` auf.
- Das Transkript enthält Werkzeugaufrufe mit Namen und Argumenten (`src/main/adapters/gemini-provider/transcript.ts`). Ein Lesezugriff auf `SKILL.md` könnte dort sichtbar sein. Das ist eine Vermutung: Ohne Anmeldung bei Google ließ sich kein Lauf prüfen.

## Die drei Mängel

| Mangel | Claude Code | Codex | Gemini | Ollama |
|---|---|---|---|---|
| Auslösen | Aufrufe zählbar; ein ausgebliebener oder falscher Aufruf braucht ein Urteil | nur genannte Skills sicher zählbar | ungeprüft | keine Skills |
| Ausführen | nur Anzeichen: fehlgeschlagene Werkzeuge | nur Anzeichen: fehlgeschlagene Befehle | ungeprüft | keine Skills |
| Aufwand | Untergrenze über `attributionSkill` | nicht zuzuordnen | ungeprüft | keine Skills |

Ein falsches Auslösen oder Ausführen erkennt Minimap damit bei keinem Anbieter sicher. Das stützt D12: Zahlen plus eigene Notizen.
