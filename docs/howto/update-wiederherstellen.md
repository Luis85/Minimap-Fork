# Minimap nach einem abgebrochenen Update wieder starten

[English](update-recovery.md)

Warte, bis das Installationsfenster geschlossen ist. Öffne Minimap einmal und prüfe unter **Über Minimap** die Version. Stimmen Version und Arbeitsumgebung, ist keine Neuinstallation nötig. Erscheint **Update nicht installiert**, läuft noch die bisherige Fassung. Der Hinweis erscheint nur einmal. Auch wenn er ausbleibt, kann die Installation unvollständig sein.

## Vor der Neuinstallation

Speichere deine Arbeit und beende laufende Agenten, die Programme aus der Installation verwenden. Wähle **Minimap beenden** im Menü oder am Minimap-Symbol im Infobereich. Wenn du nur das Fenster schließt, kann Minimap weiterlaufen. Prüfe unter Windows im **Task-Manager** (Strg+Umschalt+Esc) unter **Details**, dass kein `Minimap.exe` oder `minimap.exe` mehr läuft. Unter Linux suche in der Systemüberwachung nach Minimap. Läuft noch ein Prozess, beende ihn über die zugehörige Anwendung. Reagiert Minimap selbst nicht mehr, beende zuerst alle Agenten und sichere offene Arbeit, soweit das noch möglich ist. Starte dann den Rechner neu oder wähle unter Windows im Task-Manager für Minimap **Task beenden**. Ungespeicherte Änderungen können dabei verloren gehen.

**Lösche weder den Profilordner noch den Sandbox-Ordner.** Die Sandbox-Projekte und ihre Git-Worktrees können Änderungen enthalten, die du noch nicht ins Hauptprojekt übernommen hast. Kopiere beide Ordner, soweit vorhanden, vollständig an einen privaten Ort. Lass die Originale an ihrem Platz.

| System  | Profil              | Sandbox-Projekte                   |
| ------- | ------------------- | ---------------------------------- |
| Windows | `%APPDATA%\Minimap` | `%LOCALAPPDATA%\Minimap\Sandboxes` |
| Linux   | `~/.config/Minimap` | `~/.local/share/minimap/sandboxes` |

Unter Linux gilt bei gesetztem `XDG_CONFIG_HOME` stattdessen `$XDG_CONFIG_HOME/Minimap`, bei gesetztem `XDG_DATA_HOME` für die Sandboxes `$XDG_DATA_HOME/minimap/sandboxes`. Verwendest du einen eigenen Profilpfad, sichere den vollständigen Profilordner einschließlich seines Unterordners `Sandboxes`.

Lade das passende Paket der gewünschten Version von der [Release-Seite](https://github.com/MichaelKayos/Minimap/releases) herunter. Wähle dieselbe oder eine neuere Fassung. Prüfe Dateiname, SHA256-Prüfsumme und Herkunft anhand der Hinweise beim Release.

## Windows

Starte `Minimap-Setup-…-x64.exe` mit demselben Windows-Konto wie zuvor. Installiere über die vorhandene Installation, ohne vorher zu deinstallieren. Windows kann beim unsignierten Installer warnen. Bei unklarer Herkunft brich ab. Lösche den Profilordner auch dann nicht, wenn sich Minimap vorher gar nicht öffnen ließ.

## Linux

Speichere `Minimap-…-x86_64.AppImage` in einem Ordner, in den du schreiben darfst. Erlaube in den Dateieigenschaften das Ausführen als Programm. Starte die neue Datei direkt mit demselben Benutzerkonto und gegebenenfalls denselben Profiloptionen. Zeigt ein alter Starter noch auf die bisherige Datei, passe den Pfad nach der Prüfung an.

## Ergebnis prüfen

Öffne **Über Minimap**, vergleiche die Versionsnummer und öffne eine bekannte Arbeitsumgebung. Prüfe deine Einstellungen. Fehlen Daten, beende die App wieder und prüfe zuerst Konto und Profilpfad. Behalte Original und Sicherung getrennt. Überschreibe kein Profil mit einer älteren Kopie, solange die Ursache ungeklärt ist.
