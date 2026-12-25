# Was Session-Daten über einen Skill verraten

Stand 25. Dezember 2026, Zwischenstand zu [Ticket 03](../../issues/03-maengel-aus-sessions-erkennen.md). Geprüft an einer einzigen Session von Claude Code 2.1.358 und am Code von Minimap. Codex, Gemini und Ollama sind noch nicht an echten Daten geprüft.

## Claude Code

- **Aufruf:** Ein Aufruf durch den Agenten steht als Werkzeug `Skill` mit dem Namen im Transkript. Minimap zählt ihn schon (`src/shared/claude-data/usage-metrics-parts.ts`). Ob ein vom Nutzer getipptes `/name` gleich gezählt wird, ist ungeprüft; der Code zählt nur das Werkzeug.
- **Herkunft:** Die geladene Anleitung trägt `invokedSkill` mit Name und Fundort (`projectSettings:idea`).
- **Zuordnung:** Antworten tragen `attributionSkill` mit dem Namen des Skills, zusammen mit ihrem Verbrauch. Minimap wertet das Feld heute nicht aus.
- **Grenze der Zuordnung:** In der geprüften Session trugen 20 von 21 Antwortzeilen der ersten Runde das Feld, danach keine einzige mehr, obwohl der Skill die Arbeit über 27 weitere Runden bestimmte. Bei Skills mit Rückfragen fehlt damit der größte Teil des Aufwands.

`attributionSkill` und `invokedSkill` sind aus dem Transkript abgelesen. Eine Zusage von Anthropic für diese Felder ist nicht gesucht worden.

## Die drei Mängel

| Mangel | Erkennbar | Woran |
|---|---|---|
| Auslösen | teilweise | Aufrufe sind zählbar. Ein ausgebliebener oder falscher Aufruf hinterlässt keine eigene Spur und braucht ein Urteil. |
| Ausführen | nur Anzeichen | Fehlgeschlagene Werkzeuge sind sichtbar. Ein ausgelassener Schritt nicht. |
| Aufwand | teilweise | Verbrauch der ersten Runde über `attributionSkill`; bei Skills mit Rückfragen zu niedrig. |

## Noch zu prüfen

- Welche Spuren Codex, Gemini und Ollama hinterlassen
- Aufrufe mit `/name` und Aufrufe in Subagenten bei Claude Code
- Ob die Zuordnung in weiteren Sessions ebenso nach der ersten Runde endet
