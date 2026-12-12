# Abnahme und Kompatibilität

Planstand 12. Dezember 2026, Basis 92ec2dfb. Die Tabelle erfasst Implementierung und offene Nachweise. Eine bestandene Probe in der Entwicklung ist keine Paketfreigabe.

| Weg | Vorhanden | Nächster Nachweis |
| --- | --- | --- |
| Claude Code · Terminal | Hintergrundstart, Attach, Verlauf und Erkennung | Regression pro Plattform einschließlich Übernahme, /clear und /bg |
| Codex · Chat | App Server, eigene Anmeldung, Chat und Wiederherstellung auf der Basis | [Paketabnahme 13](../../native-agent-sessions/issues/13-codex-paketabnahme.md), Windows x64 und macOS arm64 getrennt, Linux vor Aktivierung |
| Codex · Terminal | Entwurf | Start, exakte Thread-ID, Ende, Erkennung und Besitz getrennt prüfen |
| Codex · Wechsel | Offen | Gleiches Gespräch und exklusive Freigabe in beiden Richtungen |
| Claude Code · Chat | Offen | native-agent-sessions/15 |
| Weitere Laufzeit mit ACP | Offen | native-agent-sessions/14 und gemeinsame Suite |

## Freigabe

**Q129 · Stufen** — Experimentell, unterstützt, voll integriert, aus der Community oder abgekündigt. Stufe und tatsächliche Fähigkeiten zusammen zeigen. Ein reiner Terminalanbieter kann unterstützt sein.

**Q130 · Mindestnachweis** — Installation, Version, Arbeitsordner, Authentifizierung, Start, Identität, ein Schreiber, Unterbrechung, Beenden, Reload, Neustart, Fähigkeiten, Fehlerisolation, Geheimnisschutz, Konformität, gepackte App, Grenzen und DE/EN prüfen. Zusätzliche Funktionen brauchen eigene Fälle.

**Q131 · Matrix** — Pro Anbieter, Version, Plattform, Architektur, Art, Kontotyp und Fähigkeit Prüfdatum, Paketversion, Beleg, Einschränkung und Ergebnis versionieren. Laufzeitprüfungen dürfen einschränken. Ungeklärte Kombinationen bleiben gesperrt.


## Abnahmeablauf

Mit berechtigtem Testprofil im Zielpaket eine Datei und einen Worktree öffnen. Auftrag, Rückfrage, Ablehnung, neuen Versuch, Abbruch und Wiederanbindung prüfen. Während einer Freigabe neu laden und in einem zweiten Fenster öffnen. Kein zweiter Schreiber und keine doppelte Entscheidung. Anbieter trennen, andere Session weiterbedienen, Neustart bei unsicherer Ausführung und falschem Konto prüfen. Bei direktem Terminal Start und Exit ohne Chat-Voraussetzung prüfen. Jede nicht anwendbare Prüfung begründen. Belege ohne Konto-ID, private Pfade, Inhalte oder Tokens ablegen. Keine automatische Ausweichabrechnung.
