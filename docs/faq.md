# Häufige Fragen

Antworten auf das, was Nutzer von Minimap fragen. Der Skill `support-users` pflegt sie: Jede Antwort nennt, wann sie zuletzt geprüft wurde und worauf sie beruht. `npm run support` meldet Einträge, deren Prüfung älter als 60 Tage ist oder deren Beleg fehlt.

## Loslegen

### Auf welchen Systemen läuft Minimap?

Auf macOS mit Apple-Chip und auf Windows x64, unter Linux x64 versuchsweise. Du brauchst mindestens ein installiertes Agentenprogramm, etwa Claude Code oder Codex.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md#what-minimap-is-meant-to-do)_

### Warum fragt eine neue Session zuerst in einem Terminal nach?

Claude Code will wissen, ob du dem Ordner vertraust. Minimap entscheidet das nicht für dich: Beantworte die Frage im Terminal, danach startet die Session von selbst.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md#trusting-the-folder)_

### Wie stelle ich die Sprache um?

Im Menü unter „Darstellung › Sprache“ (Windows: „View › Language“, solange die App Englisch spricht). Ein Neustart ist nicht nötig.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md)_

## Sessions

### Was passiert mit laufenden Sessions, wenn ich das Fenster schließe?

Angehängte Hintergrund-Sessions laufen weiter. Du findest sie wieder, wenn du die Umgebung das nächste Mal öffnest.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md#principles)_

### Warum beendet Strg+C im Terminal unter Windows manchmal nichts?

Ist Text markiert, kopiert Strg+C ihn. Ohne Markierung geht die Taste an das Programm und unterbricht es.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md#keys-in-the-terminal-on-windows)_

## Daten und Kosten

### Ändert Minimap die Einstellungen meiner Agentenprogramme?

Nein, mit einer Ausnahme: Seinen eigenen Eintrag für MCP schreibt Minimap in eine Projektdatei wie `.mcp.json`, nur auf deinen Klick und nachdem du die Änderung gesehen hast. Du kannst ihn wieder entfernen.

_Geprüft: 2026-12-26 · Beleg: [ADR 0028](adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md)_

### Muss ich den Betrag auf der Kostenseite bezahlen?

Nein, er ist eine Schätzung zu den Listenpreisen der API. Mit einem Abo bezahlst du diesen Betrag nicht.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md#costs-and-usage)_

## Hilfe

### Wie melde ich einen Fehler?

Lege ein [Issue auf GitHub](https://github.com/MichaelKayos/Minimap/issues) an. Am meisten helfen: was du getan hast, was du erwartet hast, was stattdessen geschah, dein System und die Version. Issues sind öffentlich, lass Zugangsdaten und Inhalte deiner Projekte weg.

_Geprüft: 2026-12-26 · Beleg: [README](../README.md)_
